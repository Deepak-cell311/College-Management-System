// Explicitly local-only, fictional dataset. Never used by normal server startup.
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const {createHash, randomBytes} = require("node:crypto");
const Admin = require("../models/AdminModel/adminSchema");
const Student = require("../models/StudentModel/studentSchema");
const Teacher = require("../models/TeacherModel/teacherSchema");
const Class = require("../models/StudentModel/sclassSchema");
const Subject = require("../models/TeacherModel/subjectSchema");
const Notice = require("../models/AdminModel/noticeSchema");
const Fee = require("../models/StudentModel/feesSchema");
const Complaint = require("../models/StudentModel/complainSchema");
const Receipt = require("../models/StudentModel/demoFeeReceiptSchema");
const {validNewPassword} = require("../lib/credential-security");
const {quoteFor} = require("../controllers/StudentController/demo-fee-controller");

const markerName = "college_demo_seed_manifest";
const version = 1;
const demoAccounts = Object.freeze({
    admin: {email:"demo-admin-01@example.invalid"},
    teacher: {email:"demo-teacher-01@example.invalid"},
    student: {name:"Demo Student 001",rollNum:1001}
});
const counts = Object.freeze({admins:50,students:100,teachers:50,classes:10,subjects:50,
    notices:50,feeItems:50,complaints:50,demoReceipts:50,studentAttendance:4000,teacherAttendance:400,examResults:500});
const models = {admins:Admin,students:Student,teachers:Teacher,classes:Class,subjects:Subject,
    notices:Notice,feeItems:Fee,complaints:Complaint,demoReceipts:Receipt};
const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const id = (type,index) => new mongoose.Types.ObjectId(digest(["college-fictional-demo-v1",type,index]).slice(0,24));
const pad = (n,width=2) => String(n).padStart(width,"0");
const day = offset => new Date(Date.UTC(2026,10,2+offset,9));
const createdAt = day(0);

function demoConfiguration(env) {
    const uri=env.COLLEGE_DEMO_MONGO;
    if (env.COLLEGE_DISPOSABLE_DEMO !== "yes" || env.NODE_ENV === "production" ||
        env.RENDER || env.VERCEL || typeof uri !== "string" ||
        !/^mongodb:\/\/127\.0\.0\.1:[0-9]{1,5}\/college_demo_[a-f0-9]{12,64}$/.test(uri)) {
        throw new Error("An explicitly enabled disposable college_demo loopback database is required");
    }
    const port=Number(new URL(uri).port);
    if (!Number.isInteger(port) || port<1 || port>65535) throw new Error("Invalid demo MongoDB port");
    const passwords={admin:env.COLLEGE_DEMO_ADMIN_PASSWORD,teacher:env.COLLEGE_DEMO_TEACHER_PASSWORD,student:env.COLLEGE_DEMO_STUDENT_PASSWORD};
    if (!Object.values(passwords).every(validNewPassword) || new Set(Object.values(passwords)).size!==3)
        throw new Error("Supply separate demo account passwords (12 characters minimum; 72 UTF-8 bytes maximum)");
    return {uri,passwords};
}

const programmes = [
    ["BCA — Computer Applications",["Programming Fundamentals","Data Structures","Database Systems","Web Applications","Computer Networks"]],
    ["BSc — Information Technology",["Operating Systems","Discrete Mathematics","Cloud Foundations","Security Fundamentals","Software Testing"]],
    ["BCom — Commerce",["Financial Accounting","Business Economics","Corporate Law","Business Statistics","Taxation"]],
    ["BBA — Business Administration",["Marketing","Operations Management","Business Communication","Entrepreneurship","Human Resources"]],
    ["BA — English",["Literature","Academic Writing","Linguistics","Media Studies","Creative Writing"]],
    ["BSc — Mathematics",["Calculus","Linear Algebra","Probability","Numerical Methods","Real Analysis"]],
    ["BSc — Physics",["Mechanics","Electromagnetism","Optics","Thermodynamics","Electronics"]],
    ["BSc — Chemistry",["Organic Chemistry","Inorganic Chemistry","Physical Chemistry","Analytical Chemistry","Lab Methods"]],
    ["BA — Economics",["Microeconomics","Macroeconomics","Econometrics","Development Economics","Public Finance"]],
    ["BSc — Environmental Science",["Ecology","Climate Science","Conservation","Environmental Policy","Field Methods"]]
];
const noticeTopics=[
    ["Orientation schedule","Review the fictional programme timetable and classroom locations before orientation."],
    ["Library workshop","A practice session on using study resources is scheduled for this programme."],
    ["Assignment reminder","Review the module rubric and submit the practice coursework before the stated deadline."],
    ["Guest lecture","Attend the fictional guest lecture and prepare two questions for discussion."],
    ["Assessment preparation","Review the revision materials and consult the programme teacher during office hours."]
];
const issueTopics=["Library opening hours clarification","Classroom projector needs maintenance","Practice lab booking request","Timetable clarification","Study resource accessibility request"];
const feeHeads=[["Tuition",12500],["Library",800],["Laboratory",1800],["Student activities",600],["Assessment",1000]];
// Other accounts have independent, unrecoverable credentials generated afresh. Only
// one account per role receives an operator-supplied password; no shared/public login.
const accountHash = (passwords,role,num) => bcrypt.hash(num===1 ? passwords[role] : randomBytes(32).toString("hex"),10);

async function buildPlan(passwords=null) {
    const plan={admins:[],students:[],teachers:[],classes:[],subjects:[],notices:[],feeItems:[],complaints:[],demoReceipts:[]};
    for(let n=1;n<=50;n++) {
        plan.admins.push({_id:id("admin",n),name:"Demo Administrator "+pad(n),email:`demo-admin-${pad(n)}@example.invalid`,
            ...(passwords?{password:await accountHash(passwords,"admin",n)}:{}),role:"Admin"});
    }
    for(let c=0;c<programmes.length;c++) {
        const [programme,subjectNames]=programmes[c];
        const classId=id("class",c+1);
        plan.classes.push({_id:classId,sclassName:programme,sclassCode:"DEMO-"+pad(c+1),createdAt,updatedAt:createdAt});
        const classSubjects=[];
        for(let s=0;s<subjectNames.length;s++) {
            const n=c*5+s+1,subjectId=id("subject",n),teacherId=id("teacher",n);
            const subject={_id:subjectId,subName:subjectNames[s],subCode:"DEMO-S"+pad(n,3),sclassName:classId,
                sessions:"24",teacher:teacherId,createdAt,updatedAt:createdAt};
            classSubjects.push(subject);plan.subjects.push(subject);
            plan.teachers.push({_id:teacherId,name:"Demo Teacher "+pad(n),email:`demo-teacher-${pad(n)}@example.invalid`,
                ...(passwords?{password:await accountHash(passwords,"teacher",n)}:{}),role:"Teacher",teachSubject:subjectId,teachSclass:classId,
                attendance:Array.from({length:8},(_,d)=>({_id:id("teacher-attendance",n*10+d),date:day(d),status:(n+d)%17===0?"Absent":"Present"})),
                createdAt,updatedAt:createdAt});
            const [title,details]=noticeTopics[s];
            plan.notices.push({_id:id("notice",n),title:`${programme}: ${title}`,details:"Fictional demo — "+details,date:day(s),
                createdAt:day(s),updatedAt:day(s)});
            const [heads,base]=feeHeads[s];
            plan.feeItems.push({_id:id("fee",n),courseName:classId,heads,
                ...Object.fromEntries(Array.from({length:6},(_,semester)=>["semester"+(semester+1),base+c*50+semester*25]))});
        }
        const rows=plan.feeItems.filter(row=>String(row.courseName)===String(classId)).sort((a,b)=>String(a._id).localeCompare(String(b._id)));
        for(let j=0;j<10;j++) {
            const n=c*10+j+1,studentId=id("student",n);
            const attendance=Array.from({length:8},(_,d)=>classSubjects.map((subject,s)=>({
                _id:id("student-attendance",n*100+d*5+s),date:day(d),subName:subject.subName,
                status:(n+s+d)%7===0 || (n%4===0 && (s+d)%3===0)?"Absent":"Present"
            }))).flat();
            const examResult=classSubjects.map((subject,s)=>({_id:id("exam",n*10+s),subName:subject.subName,marksObtained:55+(n*7+s*11)%45}));
            plan.students.push({_id:studentId,name:"Demo Student "+pad(n,3),rollNum:1000+n,
                ...(passwords?{password:await accountHash(passwords,"student",n)}:{}),role:"Student",sclassName:classId,attendance,examResult});
            if(j<5) {
                const issueNo=c*5+j+1;
                plan.complaints.push({_id:id("complaint",issueNo),user:studentId,date:day(j),
                    complaint:"Fictional demo request: "+issueTopics[j]});
                const member={id:String(studentId),classId:String(classId)};
                const quote=quoteFor(rows,member,1);
                if (!quote) throw new Error("Demo fee schedule invalid");
                plan.demoReceipts.push({_id:digest(["demo-fee-v1",member.id,member.classId,1]),
                    studentId,classId,semester:1,amountMinor:quote.amountMinor,currency:quote.currency,
                    quote:quote.quote,recordedAt:day(0)});
            }
        }
    }
    return plan;
}

async function databaseCounts() {
    const result={};
    for(const [name,model] of Object.entries(models)) result[name]=await model.countDocuments();
    for(const [name,model,path] of [["studentAttendance",Student,"attendance"],["teacherAttendance",Teacher,"attendance"],["examResults",Student,"examResult"]]) {
        const aggregate=await model.aggregate([{$project:{total:{$size:{$ifNull:["$"+path,[]]}}}},{$group:{_id:null,total:{$sum:"$total"}}}]);
        result[name]=aggregate[0]?.total || 0;
    }
    return result;
}

async function seedDemo(env=process.env) {
    const config=demoConfiguration(env);
    if (mongoose.connection.readyState!==0) throw new Error("Use a fresh isolated seed process");
    await mongoose.connect(config.uri,{autoCreate:false,autoIndex:false,serverSelectionTimeoutMS:5000});
    try {
        const db=mongoose.connection.db;
        const existing=await db.listCollections({}, {nameOnly:true}).toArray();
        const manifest=db.collection(markerName);
        if(existing.length) {
            // No overwrite, no delete/drop, no attempt to repair a partially seeded DB.
            if (!existing.some(collection=>collection.name===markerName)) throw new Error("Refusing to seed a nonempty database");
            const marker=await manifest.findOne({_id:"seed"});
            if(!marker || marker.version!==version || marker.state!=="ready") throw new Error("Incomplete or incompatible demo. Use a new disposable demo database");
            return {status:"already-seeded",counts:await databaseCounts(),accounts:demoAccounts};
        }
        await manifest.insertOne({_id:"seed",state:"building",version});
        const plan=await buildPlan(config.passwords);
        // Indexes for account identity are created only in the empty demo database.
        for(const [name,model] of Object.entries(models)) {
            await model.createCollection();
            await model.createIndexes();
            await model.insertMany(plan[name]);
        }
        const actual=await databaseCounts();
        if(Object.keys(counts).some(key=>actual[key]!==counts[key])) throw new Error("Demo seed counts differ from the expected plan");
        await manifest.updateOne({_id:"seed",state:"building"},{$set:{state:"ready",counts:actual}});
        return {status:"seeded",counts:actual,accounts:demoAccounts};
    } finally { await mongoose.disconnect(); }
}

if(require.main===module) seedDemo().then(result=>console.log(JSON.stringify(result,null,2))).catch(err=>{
    // Never log URI, driver stack, credentials or document objects.
    console.error("Demo seed failed. Check the local database, demo settings and whether the database is fresh.");
    process.exitCode=1;
});
module.exports={seedDemo,demoConfiguration,counts,demoAccounts,buildPlan};
