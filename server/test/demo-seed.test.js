const {test}=require("node:test");
const assert=require("node:assert/strict");
const crypto=require("node:crypto");
const {demoConfiguration}=require("../scripts/seed-demo");
const passwords={
    COLLEGE_DEMO_ADMIN_PASSWORD:crypto.randomBytes(18).toString("hex"),
    COLLEGE_DEMO_TEACHER_PASSWORD:crypto.randomBytes(18).toString("hex"),
    COLLEGE_DEMO_STUDENT_PASSWORD:crypto.randomBytes(18).toString("hex")
};
const sample={...passwords,COLLEGE_DISPOSABLE_DEMO:"yes",COLLEGE_DEMO_MONGO:"mongodb://127.0.0.1:27017/college_demo_0123456789ab"};
test("demo seed requires explicit loopback disposable namespace and blocks hosting/production",()=>{
    assert.equal(demoConfiguration(sample).uri,sample.COLLEGE_DEMO_MONGO);
    for(const value of ["mongodb+srv://remote.example.invalid/college_demo_0123456789ab",
        "mongodb://127.0.0.1:27017/college","mongodb://127.0.0.1:27017/college_demo_0123456789ab?authSource=admin",
        "mongodb://localhost:27017/college_demo_0123456789ab","mongodb://127.0.0.1:0/college_demo_0123456789ab",
        "mongodb://127.0.0.1:65536/college_demo_0123456789ab","mongodb://127.0.0.1:27017,remote.example.invalid:27017/college_demo_0123456789ab",
        "mongodb://user:pass@127.0.0.1:27017/college_demo_0123456789ab"]) {
        assert.throws(()=>demoConfiguration({...sample,COLLEGE_DEMO_MONGO:value}));
    }
    for(const override of [{COLLEGE_DISPOSABLE_DEMO:"no"},{NODE_ENV:"production"},{RENDER:"true"},{VERCEL:"1"},{COLLEGE_DEMO_MONGO:undefined}])
        assert.throws(()=>demoConfiguration({...sample,...override}));
});
test("demo role passwords must be separate, valid and never fall back to production environment variables",()=>{
    assert.throws(()=>demoConfiguration({...sample,COLLEGE_DEMO_ADMIN_PASSWORD:undefined,JWT_SECRET:"irrelevant".repeat(5)}));
    assert.throws(()=>demoConfiguration({...sample,COLLEGE_DEMO_ADMIN_PASSWORD:sample.COLLEGE_DEMO_STUDENT_PASSWORD}));
    assert.throws(()=>demoConfiguration({...sample,COLLEGE_DEMO_ADMIN_PASSWORD:"short"}));
    assert.throws(()=>demoConfiguration({...sample,COLLEGE_DEMO_ADMIN_PASSWORD:"é".repeat(37)}));
});
test("public demonstration snapshot is deterministic, read-only and contains no credential or auth fields",async()=>{
    const {exportDemoSnapshot}=require("../scripts/export-demo-snapshot");
    const a=await exportDemoSnapshot(),b=await exportDemoSnapshot();
    assert.deepEqual(a,b);assert.equal(a.readOnly,true);assert.equal(a.fictional,true);
    assert.equal(a.students.length,100);assert.equal(a.administrators.length,50);assert.equal(a.teachers.length,50);
    for(const category of ["subjects","notices","feeItems","complaints","demoReceipts"]) assert.equal(a[category].length,50);
    function check(value){
        if(value && typeof value==="object"){
            for(const [key,item] of Object.entries(value)){
                assert.ok(!/^(password|email|token|secret|quote|_id|public_id|url|rollNum)$/i.test(key));
                if(typeof item==="string") assert.ok(!/^[a-f0-9]{24,64}$/.test(item));
                check(item);
            }
        }
    }
    check(a);
    for(const row of a.students){
        assert.equal(row.subjects.length,5);
        assert.ok(a.classes.some(c=>c.id===row.classId));
        for(const s of row.subjects) {
            assert.ok(a.subjects.some(subject=>subject.id===s.subjectId&&subject.classId===row.classId));
            assert.equal(s.attendance.recorded,8);
        }
    }
    for(const t of a.teachers) assert.ok(a.subjects.some(s=>s.id===t.subjectId&&s.classId===t.classId&&s.teacherId===t.id));
    for(const receipt of a.demoReceipts) assert.ok(receipt.simulation&&a.students.some(s=>s.id===receipt.studentId&&s.classId===receipt.classId));
});
