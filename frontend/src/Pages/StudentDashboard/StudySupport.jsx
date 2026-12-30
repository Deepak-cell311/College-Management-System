import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {studentApi} from "../../memberApi";

export default function StudySupport(){
    const [report,setReport]=useState(null);
    const [error,setError]=useState("");
    const [version,setVersion]=useState(0);
    useEffect(()=>{
        const controller=new AbortController();
        setReport(null);setError("");
        studentApi.get("/Student/StudySupport",{signal:controller.signal})
          .then(({data})=>setReport(data))
          .catch(err=>{if(!controller.signal.aborted)setError(err.response?.data?.message||"Study insights unavailable");});
        return ()=>controller.abort();
    },[version]);
    return <section className="p-4 md:p-6 min-w-0 text-white w-full" aria-labelledby="study-support-heading">
        <header className="flex flex-wrap gap-3 items-start justify-between">
            <div><p className="text-sm text-blue-300 uppercase tracking-wide">Personal learning tools</p><h1 id="study-support-heading" className="text-2xl md:text-3xl font-semibold mt-1">AI study support</h1></div>
            <button className="bg-blue-700 px-4 py-2 rounded-md" onClick={()=>setVersion(v=>v+1)}>Refresh insights</button>
        </header>
        <p className="my-3 text-gray-300">Your own recorded attendance can help you plan what to review next. Suggestions come from a small local model trained on fictional examples, not actual grades or predicted academic outcomes.</p>
        {error?<div role="alert" className="p-4 rounded border border-red-400">{error}</div>:
         !report?<p role="status">Loading your study insights…</p>:
         <>
           <p className="text-sm text-gray-400 mb-4">{report.scope} {report.truncatedHistory?"Older entries were omitted.":""}</p>
           {report.subjects.length===0?<p>No assigned subjects yet. Ask your college administrator.</p>:
           <div className="grid gap-4 xl:grid-cols-2">
            {report.subjects.map(subject=><article key={subject.subjectId} className="rounded-lg bg-gray-800 border border-gray-600 p-4 min-w-0">
                <h2 className="font-semibold text-lg break-words">{subject.name}</h2>
                <p className="text-sm text-gray-400">{subject.code}</p>
                <div className="my-3 flex flex-wrap gap-4">
                    <div><p className="text-xs text-gray-400">Recorded sample</p><p className="font-semibold text-xl">{subject.attendanceRate===null?"Not available":subject.attendanceRate+"%"}</p></div>
                    <div><p className="text-xs text-gray-400">Present</p><p className="font-semibold text-xl">{subject.present}</p></div>
                    <div><p className="text-xs text-gray-400">Absent</p><p className="font-semibold text-xl">{subject.absent}</p></div>
                </div>
                {subject.attendanceRate!==null&&<div className="rounded-full h-2 bg-gray-700 overflow-hidden" role="meter" aria-label="Recorded attendance sample" aria-valuemin={0} aria-valuemax={100} aria-valuenow={subject.attendanceRate}><div className="h-full bg-blue-400" style={{width:subject.attendanceRate+"%"}}/></div>}
                <div className="mt-4 p-3 border border-blue-700 rounded">
                    <p className="text-xs text-blue-300 uppercase font-semibold">Suggested next step</p>
                    <h3 className="font-semibold mt-1">{subject.title}</h3><p className="text-sm text-gray-300 mt-1">{subject.suggestion}</p>
                    {subject.conflictingDays>0&&<p className="text-sm mt-2">Some recorded dates conflict. Ask your teacher to correct them.</p>}
                    {subject.ambiguousLegacyName&&<p className="text-sm mt-2">Some legacy records use an ambiguous subject name.</p>}
                </div>
                {subject.recent.length>0&&<details className="mt-3 text-sm"><summary className="cursor-pointer">View recorded sessions</summary><ul className="mt-2 space-y-1">{subject.recent.map(row=><li className="flex justify-between gap-2" key={row.date}><span>{row.date}</span><span>{row.status}</span></li>)}</ul></details>}
            </article>)}
           </div>}
           <p className="mt-4 text-sm text-gray-400">Advisory only. The sample is not official attendance, grading or eligibility. <Link className="underline text-blue-300" to="/student/attendance">View attendance records</Link></p>
         </>}
    </section>;
}
