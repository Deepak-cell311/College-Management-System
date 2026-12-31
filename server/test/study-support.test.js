const {test}=require("node:test");
const assert=require("node:assert/strict");
const {classify,summarizeAttendance,evaluate}=require("../ml/study-support");
const subject={_id:"aaaaaaaaaaaaaaaaaaaaaaaa",subName:"QA Logic",subCode:"QL"};
const fixture=(statuses)=>statuses.map((status,i)=>({subName:subject.subName,status,date:new Date(Date.UTC(2026,10,1+i))}));
test("local model is fitted only on original fictional examples and classifies all six held-out fixtures",()=>{
    const report=evaluate();assert.equal(report.trainingExamples,18);assert.equal(report.heldoutExamples,6);assert.equal(report.correct,6);
    assert.equal(classify(NaN,0),"insufficient");assert.equal(classify(0.75,0.25),"uncertain");
});
test("real factual recorded sample counts and different planning actions",()=>{
    const maintain=summarizeAttendance(subject,fixture(["Present","Present","Present","Present"]),1);
    assert.equal(maintain.attendanceRate,100);assert.equal(maintain.action,"maintain");
    const missed=summarizeAttendance(subject,fixture(["Present","Present","Present","Absent","Absent","Absent"]),1);
    assert.equal(missed.attendanceRate,50);assert.equal(missed.action,"rebuild_routine");
    assert.equal(missed.recordedSessions,6);assert.equal(missed.absent,3);
});
test("same-day duplicates collapse and conflicting or ambiguous legacy days abstain",()=>{
    const rows=fixture(["Present","Present","Present"]);
    const duplicate=summarizeAttendance(subject,[...rows,rows[0]],1);
    assert.equal(duplicate.recordedSessions,3);
    const conflict=summarizeAttendance(subject,[...rows,{...rows[0],status:"Absent"}],1);
    assert.equal(conflict.conflictingDays,1);assert.equal(conflict.action,"insufficient");
    assert.equal(summarizeAttendance(subject,rows,2).action,"insufficient");
    const exact=summarizeAttendance(subject,rows.map(r=>({...r,subName:subject._id})),2);
    assert.equal(exact.action,"maintain");
});
test("unknown, invalid, future or incomplete data is not interpreted as poor attendance",()=>{
    const rows=[{subName:"Foreign subject",date:"2026-11-01",status:"Absent"},{subName:subject.subName,date:"invalid",status:"Present"},{subName:subject.subName,date:"2099-01-01",status:"Absent"}];
    const r=summarizeAttendance(subject,rows,1);assert.equal(r.attendanceRate,null);assert.equal(r.action,"insufficient");assert.equal(r.recordedSessions,0);
    const eight=summarizeAttendance(subject,fixture(Array(10).fill("Present")),1);assert.equal(eight.recordedSessions,8);
});
