const {createHash}=require("node:crypto");
const Fee=require("../../models/StudentModel/feesSchema");
const Class=require("../../models/StudentModel/sclassSchema");
const Receipt=require("../../models/StudentModel/demoFeeReceiptSchema");
const {validId}=require("../../lib/member-auth");
const hash=values=>createHash("sha256").update(JSON.stringify(values)).digest("hex");
const MAX_MINOR=100000000;
const fail=(res,status,message)=>res.status(status).json({message});
const safeReceipt=r=>({reference:r._id,semester:r.semester,amountMinor:r.amountMinor,currency:r.currency,recordedAt:r.recordedAt,simulation:true});
const key=(member,semester)=>hash(["demo-fee-v1",member.id,member.classId,semester]);
function minor(value) {
    if (typeof value!=="number" || !Number.isFinite(value) || value<0 || value>MAX_MINOR/100) return null;
    const rounded=Math.round(value*100);
    return Math.abs(value*100-rounded)<=0.000001 ? rounded : null;
}
function quoteFor(rows,member,semester) {
    const names=new Set(); let total=0; const snapshot=[];
    if (!rows.length || rows.length>50) return null;
    for(const row of rows) {
        const name=typeof row.heads==="string" ? row.heads.trim().toLowerCase() : "";
        const value=minor(row["semester"+semester]);
        if(!name || name.length>120 || names.has(name) || value===null || total+value>MAX_MINOR) return null;
        names.add(name);total+=value;snapshot.push([String(row._id),name,value]);
    }
    return {semester,amountMinor:total,currency:"INR",quote:hash(["demo-quote-v1",member.id,member.classId,semester,snapshot])};
}
async function rowsFor(member) {
    if(!validId(member.classId) || !await Class.exists({_id:member.classId})) return null;
    return Fee.find({courseName:member.classId}).select("heads semester1 semester2 semester3 semester4 semester5 semester6").sort({_id:1}).limit(51).lean();
}
async function getDemoFees(req,res) {
    if(Object.keys(req.query).length) return fail(res,400,"No account or class parameters allowed");
    try {
        const rows=await rowsFor(req.member);
        if(!rows) return fail(res,409,"No active course is assigned");
        const ids=[1,2,3,4,5,6].map(n=>key(req.member,n));
        const existing=await Receipt.find({_id:{$in:ids},studentId:req.member.id,classId:req.member.classId}).lean();
        return res.json({simulation:true,semesters:[1,2,3,4,5,6].map(n=>({
            semester:n,quote:quoteFor(rows,req.member,n),receipt:existing.find(r=>r.semester===n)?safeReceipt(existing.find(r=>r.semester===n)):null
        }))});
    } catch {return fail(res,503,"Demo fee records unavailable; refresh to check status");}
}
async function recordDemoFee(req,res) {
    const body=req.body;
    if(!req.is("application/json") || Object.keys(req.query).length || !body || Array.isArray(body) ||
       Object.keys(body).sort().join(",")!=="quote,semester" || !Number.isInteger(body.semester) || body.semester<1 || body.semester>6 ||
       typeof body.quote!=="string" || !/^[a-f0-9]{64}$/.test(body.quote)) return fail(res,400,"A semester and current demo quote are required");
    try {
        const rows=await rowsFor(req.member);
        if(!rows) return fail(res,409,"No active course is assigned");
        const _id=key(req.member,body.semester);
        const scope={_id,studentId:req.member.id,classId:req.member.classId};
        // A previously recorded result is authoritative, including after the schedule changes.
        const existing=await Receipt.findOne(scope).lean();
        if(existing) return res.json({receipt:safeReceipt(existing)});
        const current=quoteFor(rows,req.member,body.semester);
        if(!current || current.quote!==body.quote) return fail(res,409,"Fee schedule changed or is unavailable; refresh before recording");
        try {
            const record=await Receipt.create({_id,studentId:req.member.id,classId:req.member.classId,
                semester:body.semester,amountMinor:current.amountMinor,currency:current.currency,quote:current.quote,recordedAt:new Date()});
            return res.status(201).json({receipt:safeReceipt(record)});
        } catch(error) {
            if(error.code!==11000) throw error;
            const recorded=await Receipt.findOne(scope).lean();
            if(recorded) return res.json({receipt:safeReceipt(recorded)});
            throw error;
        }
    } catch {return fail(res,503,"Recording outcome unavailable; refresh before trying again");}
}
module.exports={getDemoFees,recordDemoFee,quoteFor};
