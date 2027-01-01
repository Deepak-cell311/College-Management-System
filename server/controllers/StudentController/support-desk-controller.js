const mongoose=require("mongoose");
const Desk=require("../../models/StudentModel/supportDeskSchema");
const Student=require("../../models/StudentModel/studentSchema");
const {validId}=require("../../lib/member-auth");
const CATEGORIES=["Academics","Attendance","Fees","Campus services","Other"];
const LIMIT=50, PAGE_SIZE=20, MAX_PAGE=1000;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const exact=(input,keys)=>input&&typeof input==="object"&&!Array.isArray(input)&&Object.keys(input).sort().join(",")===keys;
const text=(value,min,max,multiline=false)=>{
    if(typeof value!=="string")return null;
    const v=value.trim();
    if(v.length<min||v.length>max||(multiline?/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/:/[\x00-\x1f\x7f]/).test(v))return null;
    return v;
};
const validation=(body)=>{
    if(!exact(body,"category,detail,id,subject")||typeof body.id!=="string"||!uuid.test(body.id)||!CATEGORIES.includes(body.category))return null;
    const subject=text(body.subject,3,100),detail=text(body.detail,10,1000,true);
    return subject&&detail?{id:body.id,category:body.category,subject,detail}:null;
};
const resolveInput=body=>{
    if(!exact(body,"resolution,revision")||!Number.isSafeInteger(body.revision)||body.revision<1)return null;
    const resolution=text(body.resolution,5,1000,true);
    return resolution?{revision:body.revision,resolution}:null;
};
const present=({id,category,subject,detail,status,revision,createdAt,resolution,resolvedAt})=>({
    id,category,subject,detail,status,revision,createdAt,resolution:resolution||"",resolvedAt:resolvedAt||null
});
const requestsOf=desk=>desk?.requests||[];
const getError=(res,message)=>res.status(503).json({message});
function noQuery(req,res){if(Object.keys(req.query).length){res.status(400).json({message:"Unexpected query parameters"});return false;}return true;}
async function studentList(req,res){
    if(!noQuery(req,res))return;
    try {
        const desk=await Desk.findById(req.member.id).lean();
        return res.json({requests:requestsOf(desk).slice().reverse().map(present),limit:LIMIT});
    } catch {return getError(res,"Unable to load support requests");}
}
async function studentCreate(req,res){
    if(!noQuery(req,res))return;
    if(!req.is("application/json"))return res.status(400).json({message:"Expected request JSON"});
    const data=validation(req.body);
    if(!data)return res.status(400).json({message:"Enter a valid category, subject and request description"});
    try{
        // One bounded document per student. Concurrent first creation uses the
        // MongoDB _id constraint; capacity and idempotency checks are one atomic push.
        try {await Desk.updateOne({_id:req.member.id},{$setOnInsert:{requests:[]}},{upsert:true});}
        catch(e){if(e?.code!==11000)throw e;}
        const entry={...data,status:"Open",revision:1,createdAt:new Date(),resolution:"",resolvedAt:null,resolvedBy:null};
        const w=await Desk.updateOne({_id:req.member.id,"requests.id":{$ne:data.id},
            $expr:{$lt:[{$size:{$ifNull:["$requests",[]]}},LIMIT]}},{$push:{requests:entry}},{runValidators:true});
        if(w.modifiedCount===1)return res.status(201).json(present(entry));
        const desk=await Desk.findById(req.member.id).lean();
        const existing=requestsOf(desk).find(r=>r.id===data.id);
        if(existing){
            if(["category","subject","detail"].some(k=>existing[k]!==data[k]))return res.status(409).json({message:"Request reference already used. Refresh your requests."});
            return res.json(present(existing));
        }
        return res.status(409).json({message:"Support request limit reached. Contact the college office."});
    }catch{return getError(res,"Request save not confirmed. Refresh before retrying.");}
}
async function adminList(req,res){
    const keys=Object.keys(req.query);
    if(keys.some(k=>!["status","page"].includes(k)))return res.status(400).json({message:"Unexpected query parameters"});
    const status=req.query.status??"Open";
    const rawPage=req.query.page??"1";
    if(!["Open","Resolved","All"].includes(status)||typeof rawPage!=="string"||!/^\d{1,4}$/.test(rawPage)||Number(rawPage)<1||Number(rawPage)>MAX_PAGE)
        return res.status(400).json({message:"Invalid request filter"});
    const page=Number(rawPage);
    try{
        const match=status==="All"?[]:[{$match:{"requests.status":status}}];
        const [result]=await Desk.aggregate([
            {$unwind:"$requests"},...match,
            {$facet:{
                items:[{$sort:{"requests.createdAt":-1,_id:1,"requests.id":1}},{$skip:(page-1)*PAGE_SIZE},{$limit:PAGE_SIZE},
                       {$project:{_id:1,request:"$requests"}}],
                count:[{$count:"value"}]
            }}
        ]).option({maxTimeMS:5000});
        const items=result?.items??[];
        const people=await Student.find({_id:{$in:[...new Set(items.map(x=>String(x._id)))]}}).select("_id name rollNum").lean();
        const students=new Map(people.map(s=>[String(s._id),s]));
        return res.json({items:items.map(x=>{
            const student=students.get(String(x._id));
            return {...present(x.request),studentId:String(x._id),studentName:student?.name||"Student account unavailable",rollNum:student?.rollNum??null};
        }),page,pageSize:PAGE_SIZE,total:result?.count?.[0]?.value??0,maxPage:MAX_PAGE});
    }catch{return getError(res,"Unable to load support queue");}
}
async function adminResolve(req,res){
    if(!noQuery(req,res))return;
    const {studentId,id}=req.params;
    if(!validId(studentId)||!uuid.test(id)||!req.is("application/json"))return res.status(400).json({message:"Invalid request reference"});
    const input=resolveInput(req.body);
    if(!input)return res.status(400).json({message:"Enter a resolution and current revision"});
    try{
        const desk=await Desk.findOneAndUpdate({_id:studentId,requests:{$elemMatch:{id,status:"Open",revision:input.revision}}},
            {$set:{"requests.$.status":"Resolved","requests.$.resolution":input.resolution,
                "requests.$.resolvedAt":new Date(),"requests.$.resolvedBy":new mongoose.Types.ObjectId(req.member.id)},
             $inc:{"requests.$.revision":1}},{returnDocument:"after",runValidators:true}).lean();
        if(desk)return res.json(present(desk.requests.find(r=>r.id===id)));
        const current=await Desk.findById(studentId).lean();
        const request=requestsOf(current).find(r=>r.id===id);
        if(!request)return res.status(404).json({message:"Support request not found"});
        if(request.status==="Resolved"&&request.revision===input.revision+1&&request.resolution===input.resolution)
            return res.json(present(request));
        return res.status(409).json({message:"Request changed. Refresh the queue before acting."});
    }catch{return getError(res,"Resolution not confirmed. Refresh the queue.");}
}
module.exports={studentList,studentCreate,adminList,adminResolve,validation,resolveInput};
