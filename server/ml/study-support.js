"use strict";

// Original fictional examples: [recorded attendance rate, most recent
// three-session absence fraction, coaching action]. No actual student data,
// no outcome labels and no prediction of academic performance.
const training = Object.freeze([
    [1,0,"maintain"], [0.95,0,"maintain"], [0.9,0,"maintain"],
    [0.88,0.1,"maintain"], [0.85,0,"maintain"], [0.9,0.15,"maintain"],
    [0.55,0,"catch_up"], [0.45,0.15,"catch_up"], [0.5,0.1,"catch_up"],
    [0.65,0,"catch_up"], [0.6,0.2,"catch_up"], [0.4,0,"catch_up"],
    [0.7,0.67,"rebuild_routine"], [0.6,1,"rebuild_routine"],
    [0.5,0.67,"rebuild_routine"], [0.4,1,"rebuild_routine"],
    [0.8,0.67,"rebuild_routine"], [0.25,1,"rebuild_routine"]
]);
const heldout = Object.freeze([
    [0.92,0,"maintain"], [0.86,0.1,"maintain"],
    [0.52,0,"catch_up"], [0.48,0.1,"catch_up"],
    [0.65,0.67,"rebuild_routine"], [0.35,1,"rebuild_routine"]
]);
const actions = {
    maintain: {title:"Keep your study routine", suggestion:"Review notes for 15 minutes and attempt one practice question after the next class."},
    catch_up: {title:"Catch up on missed material", suggestion:"List missed topics, ask your teacher which to prioritize, then schedule one 25-minute revision block."},
    rebuild_routine: {title:"Plan your next three classes", suggestion:"Set reminders for your next classes and make a short catch-up plan with your teacher."},
    insufficient: {title:"Not enough reliable records", suggestion:"Check your recorded attendance with your teacher before making a study plan."},
    uncertain: {title:"Choose a manageable next step", suggestion:"Review the recent sessions below, check any missed topics, and plan a 15-minute revision block."}
};

// Fit class centroids from curated fictional attendance patterns.
function fit(rows) {
    const sums = new Map();
    for (const [rate,recent,label] of rows) {
        const v=sums.get(label)||[0,0,0];
        v[0]+=rate; v[1]+=recent; v[2]++; sums.set(label,v);
    }
    return [...sums.entries()].map(([label,[rate,recent,n]])=>({label,center:[rate/n,recent/n]}));
}
const fitted=fit(training);
function classify(rate,recent) {
    if (![rate,recent].every(x=>Number.isFinite(x)&&x>=0&&x<=1)) return "insufficient";
    const scores=fitted.map(({label,center})=>({label,distance:Math.hypot(rate-center[0],recent-center[1])})).sort((a,b)=>a.distance-b.distance);
    // Do not force a suggested action on ambiguous examples.
    if (scores[1].distance-scores[0].distance<0.08 || scores[0].distance>0.55) return "uncertain";
    return scores[0].label;
}

function summarizeAttendance(subject, records, nameCount) {
    const dates=new Map();
    // Legacy schema used either a subject name or a string ID; names reused
    // within a class cannot safely be assigned to either subject.
    const id=String(subject._id);
    let ambiguous=false;
    for (const record of records) {
        if (record.subName !== id && record.subName !== subject.subName) continue;
        if (record.subName===subject.subName && nameCount>1) {ambiguous=true; continue;}
        if (!["Present","Absent"].includes(record.status)) continue;
        if (!(record.date instanceof Date) && typeof record.date !== "string") continue;
        const d=new Date(record.date);
        if (!Number.isFinite(d.getTime()) || d.getTime()>Date.now()) continue;
        const day=d.toISOString().slice(0,10);
        const old=dates.get(day);
        if (old && old!==record.status) {dates.set(day,"conflicting");continue;}
        if (!old) dates.set(day,record.status);
    }
    const recent=[...dates.entries()].sort((a,b)=>b[0].localeCompare(a[0])).slice(0,8);
    const conflicting=recent.filter(([,status])=>status==="conflicting").length;
    const valid=recent.filter(([,status])=>status!=="conflicting");
    const present=valid.filter(([,status])=>status==="Present").length;
    const absent=valid.length-present;
    const lastThree=valid.slice(0,3);
    const action=valid.length<3 || ambiguous || conflicting>0
        ? "insufficient"
        : classify(present/valid.length,lastThree.filter(([,status])=>status==="Absent").length/lastThree.length);
    return {
        subjectId:id, name:subject.subName, code:subject.subCode,
        recordedSessions:valid.length,present,absent,
        attendanceRate:valid.length?Math.round(100*present/valid.length):null,
        conflictingDays:conflicting, ambiguousLegacyName:ambiguous,
        action,...actions[action],recent:recent.map(([date,status])=>({date,status}))
    };
}
function evaluate() {
    const predictions=heldout.map(([rate,recent,expected])=>({expected,predicted:classify(rate,recent)}));
    return {model:"fictional-centroid-v1",trainingExamples:training.length,heldoutExamples:heldout.length,
        correct:predictions.filter(x=>x.expected===x.predicted).length,predictions};
}
if (require.main===module) console.log(JSON.stringify(evaluate(),null,2));
module.exports={classify,summarizeAttendance,evaluate};
