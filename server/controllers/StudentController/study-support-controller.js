const Student=require("../../models/StudentModel/studentSchema");
const Subject=require("../../models/TeacherModel/subjectSchema");
const {summarizeAttendance}=require("../../ml/study-support");

async function studySupport(req,res) {
    // The member middleware supplies the authenticated current identity.
    // Never accept selected student IDs, course IDs or samples from a caller.
    if (Object.keys(req.query).length) return res.status(400).json({message:"This report uses only your own records"});
    try {
        const student=await Student.findById(req.member.id).select("sclassName attendance").slice("attendance",-1001).lean();
        if (!student) return res.status(401).json({message:"Account no longer exists"});
        if (!student.sclassName || String(student.sclassName)!==req.member.classId) return res.status(409).json({message:"Class assignment changed; refresh your session"});
        const subjects=await Subject.find({sclassName:student.sclassName}).select("subName subCode").sort({subCode:1,_id:1}).limit(51).lean();
        // With an incomplete catalog, cannot safely disambiguate legacy names.
        if (subjects.length>50) return res.status(409).json({message:"Course catalog too large for this study insight; contact your administrator"});
        const nameCounts=new Map();
        for(const subject of subjects) nameCounts.set(subject.subName,(nameCounts.get(subject.subName)||0)+1);
        // $slice fetches a bounded suffix of stored entries, not a full history.
        const records=student.attendance||[];
        const limited=records.length>1000;
        const sample=records.slice(-1000);
        return res.json({
            model:"fictional-centroid-v1",
            purpose:"Personal study support only; not a prediction of grades, eligibility or official attendance.",
            scope:"Up to eight most recent distinct dated entries per subject within the last 1,000 stored entries.",
            truncatedHistory:limited,
            subjects:subjects.map(subject=>summarizeAttendance(subject,sample,nameCounts.get(subject.subName)))
        });
    } catch {
        return res.status(503).json({message:"Study insights unavailable. Try refreshing later."});
    }
}
module.exports={studySupport};
