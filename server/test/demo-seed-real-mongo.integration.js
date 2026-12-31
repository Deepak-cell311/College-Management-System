// This test intentionally only accepts a fresh disposable local namespace.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const mongoose=require("mongoose");
const crypto=require("node:crypto");
const bcrypt=require("bcryptjs");
const {seedDemo,counts,demoAccounts}=require("../scripts/seed-demo");
const Admin=require("../models/AdminModel/adminSchema");
const Student=require("../models/StudentModel/studentSchema");
const Teacher=require("../models/TeacherModel/teacherSchema");
const Class=require("../models/StudentModel/sclassSchema");
const Subject=require("../models/TeacherModel/subjectSchema");
const Receipt=require("../models/StudentModel/demoFeeReceiptSchema");
const Complain=require("../models/StudentModel/complainSchema");
const uri=process.env.COLLEGE_DEMO_TEST_URI;
if(process.env.COLLEGE_DISPOSABLE_TEST!=="yes" || !/^mongodb:\/\/127\.0\.0\.1:\d+\/college_demo_[a-f0-9]{12,64}$/.test(uri||""))
    throw new Error("Disposable loopback demo integration database required");
const secret=()=>crypto.randomBytes(24).toString("hex");
const settings={COLLEGE_DISPOSABLE_DEMO:"yes",COLLEGE_DEMO_MONGO:uri,
    COLLEGE_DEMO_ADMIN_PASSWORD:secret(),COLLEGE_DEMO_TEACHER_PASSWORD:secret(),COLLEGE_DEMO_STUDENT_PASSWORD:secret()};
const other=uri.replace(/college_demo_[a-f0-9]+$/, "college_demo_"+crypto.randomBytes(10).toString("hex"));
const another=uri.replace(/college_demo_[a-f0-9]+$/, "college_demo_"+crypto.randomBytes(10).toString("hex"));
const connect=url=>mongoose.connect(url,{autoCreate:false,autoIndex:false});
const uniqueId=model=>String(model._id);
test("seed guards, repeatability, real database relationships and role-scoped dashboard data", {timeout:180000}, async()=>{
    let server;
    try {
        // A separate DB must remain untouched even when it matches the demo name pattern.
        await connect(other);
        assert.equal((await mongoose.connection.db.listCollections().toArray()).length,0);
        await mongoose.connection.db.collection("sentinel").insertOne({_id:"keep",value:"not demo data"});
        await mongoose.disconnect();
        await assert.rejects(seedDemo({...settings,COLLEGE_DEMO_MONGO:other}),/nonempty/);
        await connect(other);
        assert.equal((await mongoose.connection.db.collection("sentinel").findOne({_id:"keep"})).value,"not demo data");
        assert.deepEqual((await mongoose.connection.db.listCollections().toArray()).map(c=>c.name),["sentinel"]);
        await mongoose.disconnect();

        // Interrupted seeds are never resumed or erased automatically.
        await connect(another);
        assert.equal((await mongoose.connection.db.listCollections().toArray()).length,0);
        await mongoose.connection.db.collection("college_demo_seed_manifest").insertOne({_id:"seed",version:1,state:"building"});
        await mongoose.disconnect();
        await assert.rejects(seedDemo({...settings,COLLEGE_DEMO_MONGO:another}),/Incomplete/);
        await connect(another);
        assert.equal((await mongoose.connection.db.collection("college_demo_seed_manifest").findOne({_id:"seed"})).state,"building");
        await mongoose.disconnect();

        const initial=await seedDemo(settings);
        assert.equal(initial.status,"seeded");
        assert.deepEqual(initial.counts,counts);
        assert.deepEqual(initial.accounts,demoAccounts);
        const repeated=await seedDemo({...settings,COLLEGE_DEMO_ADMIN_PASSWORD:secret()});
        assert.equal(repeated.status,"already-seeded");
        assert.deepEqual(repeated.counts,counts);
        await connect(uri);
        const admins=await Admin.find();const students=await Student.find();const teachers=await Teacher.find();const subjects=await Subject.find();
        assert.equal(new Set([...admins,...students,...teachers].map(account=>account.password)).size,200);
        for(const [accounts,role,key] of [[admins,"admin","email"],[teachers,"teacher","email"],[students,"student","name"]]){
            const demo=accounts.find(a=>a[key]===demoAccounts[role][key]);
            const others=accounts.filter(a=>a[key]!==demoAccounts[role][key]);
            assert.equal(await bcrypt.compare(settings["COLLEGE_DEMO_"+role.toUpperCase()+"_PASSWORD"],demo.password),true);
            assert.equal(await bcrypt.compare(settings["COLLEGE_DEMO_"+role.toUpperCase()+"_PASSWORD"],others[0].password),false);
        }
        assert.equal(await Class.countDocuments(),10);
        for(const subject of subjects){
            const teacher=teachers.find(t=>uniqueId(t)===String(subject.teacher));
            assert.equal(String(teacher.teachSubject),uniqueId(subject));
            assert.equal(String(teacher.teachSclass),String(subject.sclassName));
        }
        for(const student of students){
            const classSubjects=subjects.filter(s=>String(s.sclassName)===String(student.sclassName));
            assert.equal(classSubjects.length,5);
            assert.equal(student.attendance.length,40);
            assert.equal(student.examResult.length,5);
            for(const row of [...student.attendance,...student.examResult]) assert.ok(classSubjects.some(s=>s.subName===row.subName));
        }
        for(const row of await Complain.find()) assert.ok(students.some(s=>uniqueId(s)===String(row.user)));
        for(const row of await Receipt.find()) assert.ok(students.some(s=>uniqueId(s)===String(row.studentId)&&String(s.sclassName)===String(row.classId)));

        process.env.JWT_SECRET=secret()+secret();
        const {createApp}=require("../index");
        const app=createApp({origins:new Set(["http://127.0.0.1:3000"])});
        await new Promise(resolve=>{server=app.listen(0,"127.0.0.1",resolve);});
        const base="http://127.0.0.1:"+server.address().port;
        async function call(path,token,body){
            const result=await fetch(base+path,{method:body?"POST":"GET",headers:{...(body?{"Content-Type":"application/json"}:{}),...(token?{Authorization:"Bearer "+token}:{})},body:body?JSON.stringify(body):undefined});
            return {status:result.status,body:await result.json()};
        }
        const signin=async(role,path)=>{
            const response=await call(path,null,{...demoAccounts[role],password:settings["COLLEGE_DEMO_"+role.toUpperCase()+"_PASSWORD"]});
            assert.equal(response.status,200);
            assert.equal(response.body[role].password,undefined);
            return response.body.token;
        };
        const a=await signin("admin","/Admin/AdminLogin"),s=await signin("student","/Student/StudentLogin"),t=await signin("teacher","/Teacher/TeacherLogin");
        const list=await call("/Student/Students?page=1&limit=50",a);
        assert.equal(list.status,200);assert.equal(list.body.total,100);assert.equal(list.body.modifiedStudents.length,50);assert.equal(list.body.totalPage,2);
        const second=await call("/Student/Students?page=2&limit=50",a);
        assert.equal(second.body.modifiedStudents.length,50);
        assert.equal(new Set([...list.body.modifiedStudents,...second.body.modifiedStudents].map(uniqueId)).size,100);
        assert.ok(list.body.modifiedStudents.every(item=>item.password===undefined&&item.sclassName.sclassName));
        for(const [path,size] of [["/Teacher/Teachers",50],["/Subject/AllSubjects",50],["/Sclass/SclassList",10],["/Notice/NoticeList",50],["/Complain/ComplainList",50]]){
            const result=await call(path,a);assert.equal(result.status,200,path);assert.equal(result.body.length,size,path);
        }
        const demoStudent=students.find(item=>item.rollNum===1001);
        const own=await call("/Student/Student/"+uniqueId(demoStudent),s);
        assert.equal(own.status,200);assert.equal(own.body.password,undefined);assert.equal(own.body.attendance.length,40);assert.equal(own.body.examResult.length,5);
        const support=await call("/Student/StudySupport",s);
        assert.equal(support.status,200);assert.equal(support.body.subjects.length,5);assert.ok(support.body.subjects.every(item=>item.recordedSessions===8));
        const fees=await call("/Fees/demo",s);
        assert.equal(fees.status,200);assert.equal(fees.body.simulation,true);
        assert.equal(fees.body.semesters[0].receipt.amountMinor,fees.body.semesters[0].quote.amountMinor);
        assert.equal(fees.body.semesters[1].receipt,null);
        assert.equal((await call("/Fees/get-fees/"+String(demoStudent.sclassName),a)).body.length,5);
        assert.equal((await call("/Student/ClassStudents/"+String(demoStudent.sclassName),t)).body.length,10);
        assert.equal((await call("/Student/Students",null)).status,401);
        assert.equal((await call("/Student/Students",s)).status,403);
        assert.equal((await call("/Student/ClassStudents/"+String(students.find(x=>String(x.sclassName)!==String(demoStudent.sclassName)).sclassName),t)).status,403);
        assert.equal((await call("/Admin/AdminLogin",null,{email:"demo-admin-02@example.invalid",password:settings.COLLEGE_DEMO_ADMIN_PASSWORD})).status,401);
    } finally {
        if(server) await new Promise(resolve=>server.close(resolve));
        await mongoose.disconnect();
    }
});
