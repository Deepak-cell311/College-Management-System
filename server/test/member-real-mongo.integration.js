// Only run against an explicitly enabled disposable loopback database.
const {test,before,after}=require("node:test");
const assert=require("node:assert/strict");
const mongoose=require("mongoose");
const bcrypt=require("bcryptjs");
const jwt=require("jsonwebtoken");
const crypto=require("node:crypto");
const Admin=require("../models/AdminModel/adminSchema");
const Student=require("../models/StudentModel/studentSchema");
const Teacher=require("../models/TeacherModel/teacherSchema");
const Class=require("../models/StudentModel/sclassSchema");
const Subject=require("../models/TeacherModel/subjectSchema");
const uri=process.env.COLLEGE_QA_MONGO;
if (process.env.COLLEGE_DISPOSABLE_TEST!=="yes" || !/^mongodb:\/\/127\.0\.0\.1:\d+\/college_qa_[a-f0-9]+$/.test(uri||"")) throw new Error("Disposable loopback QA database required");
const secret=crypto.randomBytes(40).toString("hex");
process.env.JWT_SECRET=secret;
const pass="fictional-qa-pass";
let server,base,cl1,cl2,sub1,sub2,student1,student2,student3,teacher,adminToken,studentToken,teacherToken;
const {createApp}=require("../index");
const app=createApp({origins:new Set(["https://qa.example.invalid"])});
const id=x=>String(x._id);
async function call(path,method="GET",body,token) {
    const res=await fetch(base+path,{method,headers:{...(body!==undefined?{"Content-Type":"application/json"}:{}),...(token?{Authorization:"Bearer "+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
    const raw=await res.text(); let result; try {result=JSON.parse(raw);} catch {throw new Error(method+" "+path+" returned non-JSON status "+res.status);}
    return {status:res.status,body:result,cache:res.headers.get("cache-control")};
}
before(async()=>{
    await mongoose.connect(uri,{autoCreate:false,autoIndex:false});
    assert.equal((await mongoose.connection.db.listCollections().toArray()).length,0);
    const hash=await bcrypt.hash(pass,4);
    await Admin.create({name:"Fictional Admin",email:"admin@example.invalid",password:hash});
    cl1=await Class.create({sclassName:"QA Computing",sclassCode:"QA1"});
    cl2=await Class.create({sclassName:"QA Science",sclassCode:"QA2"});
    sub1=await Subject.create({subName:"QA Logic",subCode:"QL",sclassName:cl1._id,sessions:"20"});
    sub2=await Subject.create({subName:"QA Physics",subCode:"QP",sclassName:cl2._id,sessions:"20"});
    student1=await Student.create({name:"Fictional One",rollNum:101,sclassName:cl1._id,password:hash});
    student2=await Student.create({name:"Fictional Two",rollNum:102,sclassName:cl1._id,password:hash});
    student3=await Student.create({name:"Fictional Three",rollNum:103,sclassName:cl2._id,password:hash});
    teacher=await Teacher.create({name:"Fictional Teacher",email:"teacher@example.invalid",password:hash,teachSubject:sub1._id,teachSclass:cl1._id});
    await Subject.updateOne({_id:sub1._id},{$set:{teacher:teacher._id}});
    await new Promise(resolve=>server=app.listen(0,"127.0.0.1",resolve));
    base="http://127.0.0.1:"+server.address().port;
});
after(async()=>{if(server) await new Promise(resolve=>server.close(resolve)); await mongoose.disconnect();});
test("public previously unprotected routes deny before record access or mutation",async()=>{
    for(const [path,method] of [
      ["/Student/Students","GET"],["/Student/Student/"+id(student1),"GET"],["/Student/ClassStudents/"+id(cl1),"GET"],["/Sclass/Sclass/Students/"+id(cl1),"GET"],["/Teacher/Teachers","GET"],["/Teacher/Teacher/"+id(teacher),"GET"],["/Complain/ComplainList","GET"],
      ["/Student/StudentReg","POST"],["/Teacher/TeacherReg","POST"],["/Student/Student/"+id(student1),"PUT"],["/Student/UpdateExamResult/"+id(student1),"PUT"],["/Student/StudentAttendance/"+id(student1),"PUT"],["/Student/StudentAttendances","PUT"],["/Teacher/TeacherSubject","PUT"],["/Notice/NoticeCreate","POST"],["/Sclass/SclassCreate","POST"],["/Fees/Fee","POST"],["/Subject/SubjectCreate/"+id(cl1),"POST"]
    ]) assert.equal((await call(path,method,method==="GET"?undefined:{})).status,401,path);
});
test("real role sign-ins return safe data, signed stable identity and no-store",async()=>{
    const a=await call("/Admin/AdminLogin","POST",{email:"admin@example.invalid",password:pass});
    assert.equal(a.status,200); adminToken=a.body.token;
    const s=await call("/Student/StudentLogin","POST",{name:student1.name,rollNum:101,password:pass});
    const t=await call("/Teacher/TeacherLogin","POST",{email:teacher.email,password:pass});
    for(const [result,role,record] of [[s,"student",student1],[t,"teacher",teacher]]) {
        assert.equal(result.status,200); assert.equal(result.cache,"no-store"); assert.equal(result.body[role].password,undefined);
        const claims=jwt.verify(result.body.token,secret,{algorithms:["HS256"]});
        assert.equal(claims.sub,id(record));assert.equal(claims.role,role);assert.equal(claims.exp-claims.iat,3600);
    }
    studentToken=s.body.token;teacherToken=t.body.token;
});
test("invalid and forged login fields and old tokens are denied",async()=>{
    assert.equal((await call("/Student/StudentLogin","POST",{name:{$ne:""},rollNum:101,password:pass})).status,400);
    assert.equal((await call("/Teacher/TeacherLogin","POST",{email:{$ne:""},password:pass})).status,400);
    assert.equal((await call("/Student/StudentLogin","POST",{name:student1.name,rollNum:101,password:"wrong"})).status,401);
    const old=jwt.sign({role:"student",name:student1.name},secret,{expiresIn:"1h"});
    assert.equal((await call("/Student/Student/"+id(student1),"GET",undefined,old)).status,401);
});
test("student sees self, class count and own subjects only; no peer or teacher records",async()=>{
    const own=await call("/Student/Student/"+id(student1),"GET",undefined,studentToken);
    assert.equal(own.status,200);assert.equal(own.body.password,undefined);
    assert.deepEqual((await call("/Student/ClassCount/"+id(cl1),"GET",undefined,studentToken)).body,{count:2});
    assert.equal((await call("/Subject/ClassSubjects/"+id(cl1),"GET",undefined,studentToken)).status,200);
    for(const path of ["/Student/Student/"+id(student2),"/Student/Students","/Student/ClassStudents/"+id(cl1),"/Student/ClassCount/"+id(cl2),"/Subject/ClassSubjects/"+id(cl2),"/Teacher/Teacher/"+id(teacher),"/Complain/ComplainList"]) assert.equal((await call(path,"GET",undefined,studentToken)).status,403,path);
    assert.equal((await call("/Student/StudentProfile","POST",{studentId:id(student2)},studentToken)).status,403);
    assert.equal((await call("/Student/UpdateExamResult/"+id(student1),"PUT",{subName:"QA Logic",marksObtained:100},studentToken)).status,403);
});
test("teacher sees own profile, minimal assigned roster, cannot read other class",async()=>{
    assert.equal((await call("/Teacher/Teacher/"+id(teacher),"GET",undefined,teacherToken)).status,200);
    const r=await call("/Student/ClassStudents/"+id(cl1),"GET",undefined,teacherToken);
    assert.equal(r.status,200);assert.equal(r.body.length,2);
    for(const item of r.body) assert.deepEqual(Object.keys(item).sort(),["_id","attendance","name","rollNum"]);
    assert.equal((await call("/Student/ClassStudents/"+id(cl2),"GET",undefined,teacherToken)).status,403);
    assert.equal((await call("/Student/Student/"+id(student1),"GET",undefined,teacherToken)).status,403);
    assert.equal((await call("/Teacher/TeacherSubject","PUT",{},teacherToken)).status,403);
});
test("mixed class and subject batches fail before any attendance write; assigned teacher can save",async()=>{
    const date="2026-11-30T10:00:00Z";
    const entry=(s,status="Present")=>({studentId:id(s),status,date});
    const path="/Student/StudentAttendances";
    for(const body of [{subjectId:id(sub1),attendanceData:[entry(student1),entry(student3)]},{subjectId:id(sub2),attendanceData:[entry(student3)]}]) {
      assert.equal((await call(path,"PUT",body,teacherToken)).status,403);
      assert.equal((await Student.findById(student1._id)).attendance.length,0);
    }
    assert.equal((await call(path,"PUT",{subjectId:id(sub1),attendanceData:[entry(student1),entry(student1)]},teacherToken)).status,400);
    assert.equal((await call(path,"PUT",{subjectId:id(sub1),attendanceData:[entry(student1),entry(student2,"Absent")]},studentToken)).status,403);
    assert.deepEqual((await call(path,"PUT",{subjectId:id(sub1),attendanceData:[entry(student1),entry(student2,"Absent")]},teacherToken)).body,{success:true,marked:2});
    assert.equal((await call(path,"PUT",{subjectId:id(sub1),attendanceData:[entry(student1,"Absent")]},teacherToken)).status,200);
    const stored=await Student.findById(student1._id);assert.equal(stored.attendance.length,1);assert.equal(stored.attendance[0].status,"Absent");
    assert.equal((await Student.findById(student3._id)).attendance.length,0);
    await Teacher.updateOne({_id:teacher._id},{$set:{teachSclass:cl2._id}});
    assert.equal((await call(path,"PUT",{subjectId:id(sub1),attendanceData:[entry(student1)]},teacherToken)).status,403);
    await Teacher.updateOne({_id:teacher._id},{$set:{teachSclass:cl1._id}});
});
test("admin can enroll students without leaking passwords or accepting injected role/results",async()=>{
    const payload={name:"Fictional Four",rollNum:104,password:pass,course:cl1.sclassName,role:"Admin",examResult:[{subName:"QA Logic",marksObtained:100}]};
    assert.equal((await call("/Student/StudentReg","POST",payload,studentToken)).status,403);
    const r=await call("/Student/StudentReg","POST",payload,adminToken);
    assert.equal(r.status,200); assert.equal(r.body.password,undefined);assert.equal(r.body.role,"Student");assert.equal(r.body.examResult.length,0);
    assert.equal(await bcrypt.compare(pass,(await Student.findById(r.body._id)).password),true);
    assert.equal((await call("/Student/StudentReg","POST",payload,adminToken)).status,409);
    const list=await call("/Student/ClassStudents/"+id(cl1),"GET",undefined,adminToken);
    assert.equal(list.status,200); assert.equal(list.body.length,3);assert.ok(list.body.every(item=>!item.password));
});
test("admin enrolls teacher only in matching unassigned class subject",async()=>{
    const payload={name:"Fictional Second Teacher",email:"second@example.invalid",password:pass,teacherSubject:sub2.subName,teacherSclass:cl2.sclassName,role:"Admin"};
    assert.equal((await call("/Teacher/TeacherReg","POST",payload,teacherToken)).status,403);
    assert.equal((await call("/Teacher/TeacherReg","POST",{...payload,teacherSclass:cl1.sclassName},adminToken)).status,400);
    const registered=await call("/Teacher/TeacherReg","POST",payload,adminToken);
    assert.equal(registered.status,200);assert.equal(registered.body.password,undefined);assert.equal(registered.body.role,"Teacher");
    const stored=await Teacher.findById(registered.body._id);
    assert.equal(await bcrypt.compare(pass,stored.password),true);
    assert.equal(String((await Subject.findById(sub2._id)).teacher),String(stored._id));
    const login=await call("/Teacher/TeacherLogin","POST",{email:payload.email,password:pass});
    assert.equal(login.status,200);
    assert.equal((await call("/Student/ClassStudents/"+id(cl2),"GET",undefined,login.body.token)).status,200);
});
test("study support is own-account, role-limited, read-only and uses current class records",async()=>{
    const path="/Student/StudySupport";
    assert.equal((await call(path)).status,401);
    assert.equal((await call(path,"GET",undefined,teacherToken)).status,403);
    assert.equal((await call(path,"GET",undefined,adminToken)).status,403);
    assert.equal((await call(path+"?studentId="+id(student3),"GET",undefined,studentToken)).status,400);
    const samples=[
      {subName:sub1.subName,date:new Date("2026-10-01"),status:"Present"},
      {subName:sub1.subName,date:new Date("2026-10-02"),status:"Present"},
      {subName:sub1.subName,date:new Date("2026-10-03"),status:"Present"},
      {subName:sub1.subName,date:new Date("2026-10-04"),status:"Present"},
      {subName:sub2.subName,date:new Date("2026-10-05"),status:"Absent"}
    ];
    await Student.updateOne({_id:student1._id},{$set:{attendance:samples}});
    const before=JSON.stringify((await Student.findById(student1._id)).toObject());
    const r=await call(path,"GET",undefined,studentToken);
    assert.equal(r.status,200);assert.equal(r.cache,"no-store");
    assert.equal(r.body.model,"fictional-centroid-v1");assert.equal(r.body.subjects.length,1);
    assert.equal(r.body.subjects[0].name,sub1.subName);assert.equal(r.body.subjects[0].recordedSessions,4);assert.equal(r.body.subjects[0].action,"maintain");
    // No raw credential, other identity, foreign records or gender/grade inference.
    assert.ok(!JSON.stringify(r.body).includes(id(student3)));assert.ok(!JSON.stringify(r.body).includes("password"));
    assert.equal(JSON.stringify((await Student.findById(student1._id)).toObject()),before);
    await Student.updateOne({_id:student1._id},{$push:{attendance:[
      {subName:sub1.subName,date:new Date("2026-10-06"),status:"Absent"},
      {subName:sub1.subName,date:new Date("2026-10-07"),status:"Absent"},
      {subName:sub1.subName,date:new Date("2026-10-08"),status:"Absent"}]}});
    const latest=await call(path,"GET",undefined,studentToken);
    assert.equal(latest.body.subjects[0].absent,3);assert.equal(latest.body.subjects[0].action,"rebuild_routine");
    const second=await call("/Student/StudentLogin","POST",{name:student2.name,rollNum:102,password:pass});
    const own=await call(path,"GET",undefined,second.body.token);
    assert.equal(own.body.subjects[0].recordedSessions,1);
    assert.equal(own.body.subjects[0].action,"insufficient");
    // Model receives only a bounded stored suffix; it abstains when evidence is incomplete.
    await Student.updateOne({_id:student2._id},{$set:{attendance:Array.from({length:1001},(_,i)=>({subName:sub1.subName,date:new Date("2026-09-01"),status:i===0?"Absent":"Present"}))}});
    const bounded=await call(path,"GET",undefined,second.body.token);
    assert.equal(bounded.body.truncatedHistory,true);
    assert.equal(bounded.body.subjects[0].recordedSessions,1);
    assert.equal(bounded.body.subjects[0].absent,0);

});

test("demo fee ledger uses server-owned quotes, unique atomic receipt, and own current class only",async()=>{
    const Fee=require("../models/StudentModel/feesSchema");
    const Receipt=require("../models/StudentModel/demoFeeReceiptSchema");
    const route="/Fees/demo";
    const row=await Fee.create({courseName:cl1._id,heads:"QA Tuition",semester1:123.45,semester2:0,semester3:100,semester4:100,semester5:100,semester6:100});
    await Fee.create({courseName:cl1._id,heads:"QA Library",semester1:1.23,semester2:0,semester3:10,semester4:10,semester5:10,semester6:10});
    await Fee.create({courseName:cl2._id,heads:"QA Other Tuition",semester1:999,semester2:999,semester3:999,semester4:999,semester5:999,semester6:999});
    assert.equal((await call(route)).status,401);
    for(const t of [teacherToken,adminToken]){
        assert.equal((await call(route,"GET",undefined,t)).status,403);
        assert.equal((await call(route,"POST",{},t)).status,403);
    }
    const initial=await call(route,"GET",undefined,studentToken);
    assert.equal(initial.status,200);assert.equal(initial.cache,"no-store");assert.equal(initial.body.simulation,true);
    assert.equal(initial.body.semesters[0].quote.amountMinor,12468);
    assert.equal(initial.body.semesters[1].quote.amountMinor,0);
    assert.equal(initial.body.semesters[0].receipt,null);
    const first={semester:1,quote:initial.body.semesters[0].quote.quote};
    assert.equal((await call(route+"?studentId="+id(student2),"GET",undefined,studentToken)).status,400);
    for(const body of [{...first,amountMinor:1},{...first,currency:"USD"},{...first,studentId:id(student2)},{...first,semester:"1"},{...first,quote:"a".repeat(64)}]){
        assert.ok([400,409].includes((await call(route,"POST",body,studentToken)).status));
    }
    assert.equal(await Receipt.countDocuments(),0);
    const attempts=await Promise.all(Array.from({length:12},()=>call(route,"POST",first,studentToken)));
    assert.equal(attempts.filter(r=>r.status===201).length,1);
    assert.equal(attempts.filter(r=>r.status===200).length,11);
    const receipt=attempts[0].body.receipt;
    for(const result of attempts){assert.deepEqual(result.body.receipt,receipt);assert.equal(result.cache,"no-store");}
    assert.equal(receipt.amountMinor,12468);assert.equal(receipt.currency,"INR");assert.equal(receipt.simulation,true);
    assert.equal(await Receipt.countDocuments(),1);
    const second=await call("/Student/StudentLogin","POST",{name:student2.name,rollNum:102,password:pass});
    const secondRead=await call(route,"GET",undefined,second.body.token);
    assert.equal(secondRead.body.semesters[0].receipt,null);
    assert.equal((await call(route,"POST",first,second.body.token)).status,409);
    const third=await call("/Student/StudentLogin","POST",{name:student3.name,rollNum:103,password:pass});
    assert.equal((await call(route,"GET",undefined,third.body.token)).body.semesters[0].quote.amountMinor,99900);
    await Fee.updateOne({_id:row._id},{$set:{semester1:400,semester2:25}});
    const changed=await call(route,"GET",undefined,studentToken);
    assert.equal(changed.body.semesters[0].quote.amountMinor,40123);
    assert.deepEqual(changed.body.semesters[0].receipt,receipt);
    assert.deepEqual((await call(route,"POST",first,studentToken)).body.receipt,receipt);
    assert.equal((await call(route,"POST",{semester:2,quote:initial.body.semesters[1].quote.quote},studentToken)).status,409);
    assert.equal(await Receipt.countDocuments(),1);
    // duplicate fee heads and ambiguous amounts must not be silently totalled.
    const duplicate=await Fee.create({courseName:cl1._id,heads:" qa tuition ",semester1:5,semester2:5,semester3:5,semester4:5,semester5:5});
    assert.equal((await call(route,"GET",undefined,studentToken)).body.semesters[1].quote,null);
    await Fee.deleteOne({_id:duplicate._id});
    await Fee.updateOne({_id:row._id},{$set:{semester2:0.001}});
    assert.equal((await call(route,"GET",undefined,studentToken)).body.semesters[1].quote,null);
    await Student.updateOne({_id:student1._id},{$set:{sclassName:cl2._id}});
    const moved=await call(route,"GET",undefined,studentToken);
    assert.equal(moved.body.semesters[0].receipt,null);
    assert.equal(moved.body.semesters[0].quote.amountMinor,99900);
    assert.equal((await call(route,"POST",first,studentToken)).status,409);
    await Student.updateOne({_id:student1._id},{$set:{sclassName:cl1._id}});
    assert.deepEqual((await call(route,"GET",undefined,studentToken)).body.semesters[0].receipt,receipt);
});

test("real app readiness, CORS and bounded bodies are enforced",async()=>{
    for(const path of ["/","/livez","/healthz"]){
        const r=await fetch(base+path);
        assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");
    }
    const accepted=await fetch(base+"/Fees/demo",{method:"OPTIONS",headers:{Origin:"https://qa.example.invalid","Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"authorization,content-type"}});
    assert.equal(accepted.status,204);assert.equal(accepted.headers.get("access-control-allow-origin"),"https://qa.example.invalid");
    const denied=await fetch(base+"/Admin/AdminLogin",{method:"POST",headers:{Origin:"https://qa.example.invalid.attacker.test","Content-Type":"application/json"},body:"{}"});
    assert.equal(denied.status,403);assert.equal(denied.headers.get("access-control-allow-origin"),null);
    assert.equal((await call("/Admin/AdminLogin","POST",{email:"x".repeat(140000)})).status,413);
    const malformed=await fetch(base+"/Admin/AdminLogin",{method:"POST",headers:{"Content-Type":"application/json"},body:"{"});
    assert.equal(malformed.status,400);
    assert.equal((await call("/not-a-route")).status,404);
});
test("authenticated bounded image flow uses fake provider only and returns no password",async()=>{
    const {Writable}=require("node:stream");
    const cloudinary=require("cloudinary").v2;
    const prior=cloudinary.uploader.upload_stream;
    let calls=0;
    const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZlkAAAAASUVORK5CYII=","base64");
    cloudinary.uploader.upload_stream=(options,callback)=>{
        calls++; assert.equal(options.resource_type,"image");
        let buffers=[];
        return new Writable({write(chunk,_encoding,done){buffers.push(chunk);done();},final(done){assert.deepEqual(Buffer.concat(buffers),png);callback(null,{public_id:"qa/fictional",secure_url:"https://example.invalid/qa.png"});done();}});
    };
    async function upload(path,key,account,token,bytes=png,type="image/png"){
        const data=new FormData();data.set(key,account);data.set("image",new Blob([bytes],{type}),"qa.png");
        return fetch(base+path,{method:"POST",headers:token?{Authorization:"Bearer "+token}:{},body:data});
    }
    try{
        const path="/Student/StudentProfile";
        assert.equal((await upload(path,"studentId",id(student1),null)).status,401);
        assert.equal((await upload(path,"studentId",id(student2),studentToken)).status,403);
        assert.equal((await upload(path,"studentId",id(student1),studentToken,Buffer.alloc(20))).status,400);
        assert.equal((await upload(path,"studentId",id(student1),studentToken,Buffer.alloc(5*1024*1024+1))).status,413);
        assert.equal(calls,0);
        const adminId=jwt.verify(adminToken,secret).sub;
        for(const [route,key,account,token,role,Model] of [
            [path,"studentId",id(student1),studentToken,"student",Student],
            ["/Teacher/TeacherProfile","teacherId",id(teacher),teacherToken,"teacher",Teacher],
            ["/Admin/Admin/profileImage","adminId",adminId,adminToken,"admin",Admin]
        ]){
            const r=await upload(route,key,account,token);
            assert.equal(r.status,200,route);
            const obj=await r.json();assert.equal(obj[role].password,undefined);
            assert.equal((await Model.findById(account)).images.at(-1).url,"https://example.invalid/qa.png");
        }
        assert.equal(calls,3);
    } finally {cloudinary.uploader.upload_stream=prior;}
});
test("deleted identities invalidate an existing signed token",async()=>{
    await Student.deleteOne({_id:student1._id});
    assert.equal((await call("/Student/Student/"+id(student1),"GET",undefined,studentToken)).status,401);
});

test("unverified real payments fail closed, even for signed-in member",async()=>{for(const route of ["create-order","verify-payment"]) assert.equal((await call("/payment/"+route,"POST",{amount:100},teacherToken)).status,503);});

test("real bcrypt rejects oversized UTF-8 input and enrollment without storing a truncated password",async()=>{
    const exact="é".repeat(36),oversize=exact+"x";
    const a=await Admin.create({name:"Fictional boundary",email:"boundary@example.invalid",password:await bcrypt.hash(exact,4)});
    assert.equal((await call("/Admin/AdminLogin","POST",{email:a.email,password:oversize})).status,400);
    const ok=await call("/Admin/AdminLogin","POST",{email:a.email,password:exact});
    assert.equal(ok.status,200);
    assert.equal((await call("/Admin/Admin/"+id(a),"GET",undefined,ok.body.token)).status,200);
    assert.equal(ok.body.admin.password,undefined);
    assert.equal((await call("/Student/StudentLogin","POST",{name:student3.name,rollNum:student3.rollNum,password:oversize})).status,400);
    assert.equal((await call("/Teacher/TeacherLogin","POST",{email:teacher.email,password:oversize})).status,400);
    const n=await Student.countDocuments();
    for(const password of [oversize,"too-short"]){
        assert.equal((await call("/Student/StudentReg","POST",{name:"Fictional invalid",rollNum:199,password,course:cl1.sclassName},adminToken)).status,400);
        assert.equal((await call("/Teacher/TeacherReg","POST",{name:"Fictional invalid",email:"invalid@example.invalid",password,teacherSubject:sub1.subName,teacherSclass:cl1.sclassName},adminToken)).status,400);
    }
    assert.equal(await Student.countDocuments(),n);
    assert.equal(await Teacher.countDocuments({email:"invalid@example.invalid"}),0);
});

test("student password reset rejects uncontrolled fields, revokes old tokens and keeps role data",async()=>{
    const login=await call("/Student/StudentLogin","POST",{name:student3.name,rollNum:student3.rollNum,password:pass});
    assert.equal(login.status,200);
    const route="/Student/Student/"+id(student3);
    const original=(await Student.findById(student3._id)).toObject();
    for(const body of [{password:"é".repeat(36)+"x"},{password:"short"},{password:{"$ne":""}},{role:"Admin"},{sclassName:cl1._id},{attendance:[{}]},{name:""}]){
        assert.equal((await call(route,"PUT",body,adminToken)).status,400);
    }
    assert.deepEqual((await Student.findById(student3._id)).toObject(),original);
    assert.equal((await call(route,"PUT",{name:"Fictional Three updated"},adminToken)).status,200);
    assert.equal((await call(route,"GET",undefined,login.body.token)).status,200);
    const valid="fictional-new-password-32";
    const changed=await call(route,"PUT",{password:valid},adminToken);
    assert.equal(changed.status,200);assert.equal(changed.body.password,undefined);
    assert.equal((await call(route,"GET",undefined,login.body.token)).status,401);
    const oldSigned=jwt.sign({sub:id(student3),role:"student"},secret,{algorithm:"HS256",expiresIn:"1h"});
    assert.equal((await call(route,"GET",undefined,oldSigned)).status,401);
    const newName="Fictional Three updated";
    assert.equal((await call("/Student/StudentLogin","POST",{name:newName,rollNum:student3.rollNum,password:pass})).status,401);
    const fresh=await call("/Student/StudentLogin","POST",{name:newName,rollNum:student3.rollNum,password:valid});
    assert.equal(fresh.status,200);
    assert.equal((await call(route,"GET",undefined,fresh.body.token)).status,200);
    const stored=await Student.findById(student3._id);
    assert.equal(await bcrypt.compare(valid,stored.password),true);
    assert.equal(String(stored.sclassName),String(original.sclassName));
    assert.equal(stored.rollNum,original.rollNum);
    assert.equal(stored.role,original.role);
});

test("personal teacher timetable persists, rejects stale revisions and stays owner-scoped",async()=>{
    const path="/Teacher/Timetable";
    const original=await call(path,"GET",undefined,teacherToken);
    assert.deepEqual(original.body,{revision:0,sessions:[]});
    assert.equal(original.cache,"no-store");
    assert.equal((await call(path,"GET",undefined,studentToken)).status,403);
    assert.equal((await call(path,"GET",undefined,adminToken)).status,403);
    const login=await call("/Teacher/TeacherLogin","POST",{email:"second@example.invalid",password:pass});
    assert.equal(login.status,200);
    const other=login.body.token;
    const first={id:crypto.randomUUID(),course:"QA Planning",day:"Monday",time:"09:00"};
    const payload={revision:0,sessions:[first]};
    const saved=await call(path,"PUT",payload,teacherToken);
    assert.deepEqual(saved.body,{revision:1,sessions:[first]});
    assert.deepEqual((await call(path,"GET",undefined,teacherToken)).body,saved.body);
    assert.deepEqual((await call(path,"GET",undefined,other)).body,{revision:0,sessions:[]});
    assert.equal((await call(path,"PUT",payload,teacherToken)).status,409);
    const edited={...first,course:"QA Revised"};
    const commits=await Promise.all([call(path,"PUT",{revision:1,sessions:[edited]},teacherToken),call(path,"PUT",{revision:1,sessions:[]},teacherToken)]);
    assert.deepEqual(commits.map(x=>x.status).sort(),[200,409]);
    const latest=await call(path,"GET",undefined,teacherToken);
    assert.equal(latest.body.revision,2);
    assert.deepEqual(latest.body,commits.find(x=>x.status===200).body);
    assert.equal((await call(path,"PUT",{revision:2,sessions:[{...first,time:"25:99"}]},teacherToken)).status,400);
    assert.equal((await call(path,"PUT",{revision:2,sessions:[first,{...first,id:crypto.randomUUID()}]},teacherToken)).status,400);
    assert.equal((await call(path,"PUT",{revision:2,sessions:[],teacherId:id(teacher)},other)).status,400);
    assert.equal((await call(path,"PUT",{revision:2,sessions:[]},teacherToken)).status,200);
    assert.deepEqual((await call(path,"GET",undefined,teacherToken)).body,{revision:3,sessions:[]});
    assert.equal((await call("/Teacher/Teacher/"+id(teacher),"GET",undefined,teacherToken)).body.personalTimetable,undefined);
});

test("student support desk persists own requests and resolves through an administrator",async()=>{
    const Desk=require("../models/StudentModel/supportDeskSchema");
    const login=await call("/Student/StudentLogin","POST",{name:student2.name,rollNum:student2.rollNum,password:pass});
    assert.equal(login.status,200);const own=login.body.token;
    const newer=await Student.create({name:"Fictional Support Peer",rollNum:909,sclassName:cl1._id,password:await bcrypt.hash(pass,4)});
    const second=await call("/Student/StudentLogin","POST",{name:newer.name,rollNum:newer.rollNum,password:pass});
    assert.equal(second.status,200);const peer=second.body.token;
    const path="/SupportDesk/mine",adminPath="/SupportDesk/admin";
    assert.equal((await call(path)).status,401);
    assert.equal((await call(path,"GET",undefined,teacherToken)).status,403);
    assert.equal((await call(path,"GET",undefined,adminToken)).status,403);
    assert.equal((await call(adminPath,"GET",undefined,own)).status,403);
    assert.equal((await call(path+"?studentId="+id(newer),"GET",undefined,own)).status,400);
    const payload={id:crypto.randomUUID(),category:"Academics",subject:"Fictional schedule question",detail:"Please explain the fictional timetable for this week."};
    assert.equal((await call(path,"POST",{...payload,user:id(newer)},own)).status,400);
    const two=await Promise.all([call(path,"POST",payload,own),call(path,"POST",payload,own)]);
    assert.deepEqual(two.map(r=>r.status).sort(),[200,201].sort());
    assert.equal(two[0].body.id,payload.id);
    assert.equal((await Desk.findById(student2._id)).requests.length,1);
    const got=await call(path,"GET",undefined,own);
    assert.equal(got.cache,"no-store");assert.equal(got.body.requests.length,1);
    assert.equal(got.body.requests[0].status,"Open");assert.equal(got.body.requests[0].studentId,undefined);
    assert.deepEqual((await call(path,"GET",undefined,peer)).body.requests,[]);
    assert.equal((await call(path,"POST",{...payload,detail:"Fictional different request description."},own)).status,409);
    // Same request reference is independently scoped to the second student.
    const other=await call(path,"POST",{...payload,subject:"Fictional independent request"},peer);
    assert.equal(other.status,201);
    const queue=await call(adminPath+"?status=Open&page=1","GET",undefined,adminToken);
    assert.equal(queue.status,200);assert.equal(queue.body.total,2);
    assert.ok(queue.body.items.some(x=>x.studentId===id(student2)&&x.studentName===student2.name&&x.password===undefined));
    const target=adminPath+"/"+id(student2)+"/"+payload.id;
    assert.equal((await call(target,"PUT",{revision:1,resolution:"Fictional office response"},own)).status,403);
    const saved=await call(target,"PUT",{revision:1,resolution:"Fictional office response"},adminToken);
    assert.equal(saved.status,200);assert.equal(saved.body.status,"Resolved");assert.equal(saved.body.revision,2);
    assert.equal(saved.body.resolvedBy,undefined);
    assert.deepEqual((await call(target,"PUT",{revision:1,resolution:"Fictional office response"},adminToken)).body,saved.body);
    assert.equal((await call(target,"PUT",{revision:1,resolution:"Fictional different response"},adminToken)).status,409);
    assert.equal((await call(path,"GET",undefined,own)).body.requests[0].resolution,"Fictional office response");
    assert.equal((await call(path,"GET",undefined,peer)).body.requests[0].status,"Open");
    assert.equal((await call(adminPath+"?status=Resolved&page=1","GET",undefined,adminToken)).body.total,1);
    assert.equal((await call("/Student/Student/"+id(student2),"GET",undefined,own)).body.requests,undefined);
    // Verify a bounded per-student capacity under concurrent requests.
    const capStudent=await Student.create({name:"Fictional Support Bound",rollNum:910,sclassName:cl1._id,password:await bcrypt.hash(pass,4)});
    const capLogin=await call("/Student/StudentLogin","POST",{name:capStudent.name,rollNum:capStudent.rollNum,password:pass});
    assert.equal(capLogin.status,200);const capToken=capLogin.body.token;
    const seeded=Array.from({length:49},(_,i)=>({id:crypto.randomUUID(),category:"Other",subject:"Fictional request "+i,detail:"Fictional boundary request detail.",status:"Open",revision:1,createdAt:new Date()}));
    await Desk.create({_id:capStudent._id,requests:seeded});
    const cases=[{...payload,id:crypto.randomUUID()},{...payload,id:crypto.randomUUID()}];
    const results=await Promise.all(cases.map(p=>call(path,"POST",p,capToken)));
    assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
    assert.equal((await Desk.findById(capStudent._id)).requests.length,50);
    assert.equal((await call(path,"POST",cases[results.findIndex(r=>r.status===201)],capToken)).status,200);
    const all=await call(adminPath+"?status=All&page=2","GET",undefined,adminToken);
    assert.equal(all.body.total,52);assert.equal(all.body.items.length,20);
    assert.equal((await call(adminPath+"?status=All&page=0","GET",undefined,adminToken)).status,400);
});

test("all roles recheck credential version and shared limiter rejects spoofed retry headers",async(t)=>{
    const adminId=jwt.verify(adminToken,secret).sub;
    await Admin.updateOne({_id:adminId},{$set:{password:await bcrypt.hash("fictional-admin-reset",4)}});
    assert.equal((await call("/Admin/Admin/"+adminId,"GET",undefined,adminToken)).status,401);
    await Teacher.updateOne({_id:teacher._id},{$set:{password:await bcrypt.hash("fictional-teacher-reset",4)}});
    assert.equal((await call("/Teacher/Teacher/"+id(teacher),"GET",undefined,teacherToken)).status,401);
    // Freeze Date for the quota exercise so a wall-clock window rollover cannot
    // split the same batch. Earlier successful sign-ins consume fewer than 30.
    t.mock.timers.enable({apis:["Date"],now:Date.now()});
    // Fake forwarding headers do not vary keys.
    const attempt=async(i)=>fetch(base+"/Admin/AdminLogin",{method:"POST",headers:{"Content-Type":"application/json","X-Forwarded-For":"192.0.2."+((i%250)+1)},body:JSON.stringify({email:i%2?"  MISSING@example.invalid  ":"missing@example.invalid",password:"wrong"})});
    for(let i=0;i<8;i++) assert.equal((await attempt(i)).status,401);
    const denied=await attempt(8);
    assert.equal(denied.status,429); assert.ok(Number(denied.headers.get("retry-after"))>0);
    assert.equal(denied.headers.get("cache-control"),"no-store");
    // Repeated identity denials count toward the shared global budget without
    // allocating new identifiers; another role is denied after exhaustion.
    for(let i=9;i<130;i++) assert.equal((await attempt(i)).status,429);
    assert.equal((await call("/Teacher/TeacherLogin","POST",{email:teacher.email,password:"fictional-teacher-reset"})).status,429);
});
