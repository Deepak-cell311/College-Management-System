// A deterministic, display-only fictional roster. No database, auth, environment,
// credentials, email addresses, internal IDs or quote hashes enter its output.
const {buildPlan,counts}=require("./seed-demo");
const makeId=(prefix,index)=>prefix+"-"+String(index+1).padStart(3,"0");
const date=value=>value.toISOString().slice(0,10);
async function exportDemoSnapshot() {
    const plan=await buildPlan();
    const index=(rows,prefix)=>new Map(rows.map((row,i)=>[String(row._id),makeId(prefix,i)]));
    const classes=index(plan.classes,"programme"),subjects=index(plan.subjects,"subject");
    const teachers=index(plan.teachers,"teacher"),students=index(plan.students,"student");
    const subjectLookup=new Map(plan.subjects.map(row=>[String(row.sclassName)+":"+row.subName,subjects.get(String(row._id))]));
    const mapSubject=(record,name)=>subjectLookup.get(String(record.sclassName)+":"+name);
    const summarize=rows=>({present:rows.filter(row=>row.status==="Present").length,absent:rows.filter(row=>row.status==="Absent").length,recorded:rows.length});
    return {
        schemaVersion:1,fictional:true,readOnly:true,counts:{...counts},
        administrators:plan.admins.map((row,i)=>({id:makeId("administrator",i),name:row.name,role:"Administrator"})),
        teachers:plan.teachers.map(row=>({id:teachers.get(String(row._id)),name:row.name,
            classId:classes.get(String(row.teachSclass)),subjectId:subjects.get(String(row.teachSubject)),
            attendance:summarize(row.attendance)})),
        students:plan.students.map((row,i)=>({id:students.get(String(row._id)),name:row.name,
            displayRoll:"D-"+String(i+1).padStart(3,"0"),classId:classes.get(String(row.sclassName)),
            subjects:row.examResult.map(result=>({subjectId:mapSubject(row,result.subName),
                marksObtained:result.marksObtained,attendance:summarize(row.attendance.filter(item=>item.subName===result.subName))}))})),
        classes:plan.classes.map(row=>({id:classes.get(String(row._id)),name:row.sclassName,code:row.sclassCode})),
        subjects:plan.subjects.map(row=>({id:subjects.get(String(row._id)),name:row.subName,code:row.subCode,
            classId:classes.get(String(row.sclassName)),teacherId:teachers.get(String(row.teacher)),sessions:Number(row.sessions)})),
        notices:plan.notices.map((row,i)=>({id:makeId("notice",i),title:row.title,details:row.details,date:date(row.date)})),
        feeItems:plan.feeItems.map((row,i)=>({id:makeId("fee",i),classId:classes.get(String(row.courseName)),label:row.heads,
            semesterAmounts:[1,2,3,4,5,6].map(n=>row["semester"+n]),currency:"INR",simulation:true})),
        complaints:plan.complaints.map((row,i)=>({id:makeId("complaint",i),studentId:students.get(String(row.user)),date:date(row.date),details:row.complaint})),
        demoReceipts:plan.demoReceipts.map((row,i)=>({id:makeId("simulated-receipt",i),studentId:students.get(String(row.studentId)),
            classId:classes.get(String(row.classId)),semester:row.semester,amountMinor:row.amountMinor,currency:row.currency,
            date:date(row.recordedAt),simulation:true}))
    };
}
if(require.main===module) exportDemoSnapshot().then(snapshot=>process.stdout.write(JSON.stringify(snapshot,null,2)+"\n")).catch(()=>{
    console.error("Fictional snapshot could not be generated");process.exitCode=1;
});
module.exports={exportDemoSnapshot};
