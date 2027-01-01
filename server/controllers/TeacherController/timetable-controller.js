const Teacher = require("../../models/TeacherModel/teacherSchema");
const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const LIMIT = 50;
function validatePlan(body) {
    if (!body || Object.keys(body).sort().join(",") !== "revision,sessions" ||
        !Number.isSafeInteger(body.revision) || body.revision < 0 ||
        !Array.isArray(body.sessions) || body.sessions.length > LIMIT) return null;
    const ids = new Set(), slots = new Set(), sessions = [];
    for (const row of body.sessions) {
        if (!row || Object.keys(row).sort().join(",") !== "course,day,id,time" ||
            typeof row.id !== "string" || !/^[a-f0-9-]{36}$/.test(row.id) ||
            typeof row.course !== "string" || !row.course.trim() ||
            row.course.trim().length > 100 || /[\x00-\x1f\x7f]/.test(row.course) ||
            !DAYS.includes(row.day) || typeof row.time !== "string" ||
            !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(row.time) ||
            ids.has(row.id) || slots.has(row.day+" "+row.time)) return null;
        ids.add(row.id); slots.add(row.day+" "+row.time);
        sessions.push({id:row.id,course:row.course.trim(),day:row.day,time:row.time});
    }
    return {revision:body.revision,sessions};
}
function present(account) {
    const plan=account?.personalTimetable;
    return {revision:plan?.revision ?? 0,sessions:(plan?.sessions ?? []).map(({id,course,day,time})=>({id,course,day,time}))};
}
async function getTimetable(req,res) {
    if (Object.keys(req.query).length) return res.status(400).json({message:"Unexpected query parameters"});
    try {
        const account=await Teacher.findById(req.member.id).select("+personalTimetable").lean();
        if (!account) return res.status(401).json({message:"Account no longer exists"});
        return res.json(present(account));
    } catch { return res.status(503).json({message:"Unable to load timetable"}); }
}
async function saveTimetable(req,res) {
    if (Object.keys(req.query).length || !req.is("application/json"))
        return res.status(400).json({message:"Expected timetable JSON only"});
    const input=validatePlan(req.body);
    if (!input || input.revision >= Number.MAX_SAFE_INTEGER) return res.status(400).json({message:"Invalid timetable: use unique time slots and at most 50 sessions"});
    try {
        const filter={_id:req.member.id};
        if(input.revision===0) filter.$or=[{"personalTimetable.revision":0},{"personalTimetable.revision":{$exists:false}}];
        else filter["personalTimetable.revision"]=input.revision;
        const account=await Teacher.findOneAndUpdate(filter,{$set:{personalTimetable:{revision:input.revision+1,sessions:input.sessions}}},{returnDocument:'after',runValidators:true}).select("+personalTimetable").lean();
        if(!account) return res.status(409).json({message:"Timetable changed. Refresh before editing again."});
        return res.json(present(account));
    } catch { return res.status(503).json({message:"Timetable save not confirmed"}); }
}
module.exports={getTimetable,saveTimetable,validatePlan};
