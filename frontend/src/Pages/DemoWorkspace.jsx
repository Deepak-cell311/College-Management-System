import { useState } from 'react';
import { Link } from 'react-router';
import { GraduationCap, UsersRound, ShieldCheck, BookOpen, ClipboardCheck, Receipt, Bell, ArrowLeft } from 'lucide-react';
import snapshot from '../demo/campusSnapshot.json';
import { Metric } from '../Components/WorkspaceHome';
import { Pagination, usePagination } from '../Components/Pagination';
import '../Components/workspace.css';
import './demo-workspace.css';

const byId=list=>new Map(list.map(row=>[row.id,row]));
const programmes=byId(snapshot.classes);
const subjects=byId(snapshot.subjects);
const students=byId(snapshot.students);
const teachers=byId(snapshot.teachers);
const programmeName=id=>programmes.get(id)?.name||'Unassigned';
const subjectName=id=>subjects.get(id)?.name||'Unassigned';
const studentName=id=>students.get(id)?.name||'Unknown fictional student';
const teacherName=id=>teachers.get(id)?.name||'Unassigned';
const currency=amount=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(amount);
const sampleRate=({present,recorded})=>recorded?Math.round(present*100/recorded)+'%':'No records';
const sampleSummary=a=>`${a.present} present · ${a.absent} absent · ${sampleRate(a)}`;
const studentAttendance=s=>s.subjects.reduce((total,subject)=>({present:total.present+subject.attendance.present,absent:total.absent+subject.attendance.absent,recorded:total.recorded+subject.attendance.recorded}),{present:0,absent:0,recorded:0});
const asCard=(id,title,fields,detail)=>({id,title,fields,detail});
const directories={
    students:snapshot.students.map(s=>asCard(s.id,s.name,[['Roll',s.displayRoll],['Programme',programmeName(s.classId)],['Attendance',sampleSummary(studentAttendance(s))]],s.subjects.map(x=>`${subjectName(x.subjectId)}: ${x.marksObtained} marks · ${sampleSummary(x.attendance)}`))),
    teachers:snapshot.teachers.map(t=>asCard(t.id,t.name,[['Programme',programmeName(t.classId)],['Subject',subjectName(t.subjectId)],['Attendance',sampleSummary(t.attendance)]])),
    administrators:snapshot.administrators.map(a=>asCard(a.id,a.name,[['Role',a.role]])),
    programmes:snapshot.classes.map(c=>asCard(c.id,c.name,[['Programme code',c.code],['Students',String(snapshot.students.filter(s=>s.classId===c.id).length)],['Subjects',String(snapshot.subjects.filter(s=>s.classId===c.id).length)]])),
    subjects:snapshot.subjects.map(s=>asCard(s.id,s.name,[['Code',s.code],['Programme',programmeName(s.classId)],['Teacher',teacherName(s.teacherId)],['Scheduled sessions',String(s.sessions)]])),
    notices:snapshot.notices.map(n=>asCard(n.id,n.title,[['Date',n.date],['Notice',n.details]])),
    fees:snapshot.feeItems.map(f=>asCard(f.id,f.label,[['Programme',programmeName(f.classId)],['Semester 1',currency(f.semesterAmounts[0])],['Type','Simulated schedule']],f.semesterAmounts.map((amount,i)=>`Semester ${i+1}: ${currency(amount)}`))),
    receipts:snapshot.demoReceipts.map(r=>asCard(r.id,r.id.replace('simulated-receipt','Simulation'),[['Student',studentName(r.studentId)],['Semester',String(r.semester)],['Amount (simulated)',currency(r.amountMinor/100)],['Date',r.date]])),
    requests:snapshot.complaints.map(c=>asCard(c.id,c.details,[['Student',studentName(c.studentId)],['Date',c.date]]))
};
const sections=[
    ['students','Students'],['teachers','Teachers'],['administrators','Administrators'],['programmes','Programmes'],['subjects','Subjects'],['notices','Notices'],['fees','Fee schedule'],['receipts','Simulated receipts'],['requests','Student requests']
];
function Directory({title,rows}){
    const [query,setQuery]=useState('');
    const filtered=rows.filter(row=>[row.title,...row.fields.flatMap(pair=>pair)].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
    const pagination=usePagination(filtered,query);
    return <section className="workspace-card">
        <div className="demo-directory-header"><div><h2>{title}</h2><p className="workspace-description">{rows.length} fictional records</p></div><label className="demo-filter">Search {title.toLowerCase()}<input value={query} onChange={e=>setQuery(e.target.value)} type="search" placeholder="Search records"/></label></div>
        <Pagination pagination={pagination} total={filtered.length}/>
        {filtered.length===0?<p className="workspace-description">No matching records.</p>:<div className="demo-directory-grid">{pagination.visible.map(row=><article className="demo-record" key={row.id}><h3>{row.title}</h3><dl>{row.fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{row.detail?.length>0&&<details><summary>View details</summary><ul>{row.detail.map((item,index)=><li key={index}>{item}</li>)}</ul></details>}</article>)}</div>}
    </section>;
}
function AdminView(){
    const [section,setSection]=useState('students');
    return <>
        <section className="workspace-metrics" aria-label="Fictional campus statistics">
            <Metric icon={GraduationCap} label="Students" value={snapshot.students.length} detail="Fictional student records"/>
            <Metric icon={UsersRound} label="Teachers" value={snapshot.teachers.length} detail="Fictional faculty records"/>
            <Metric icon={ShieldCheck} label="Administrators" value={snapshot.administrators.length} detail="Fictional admin records"/>
        </section>
        <section className="workspace-card"><h2>Explore campus records</h2><div className="demo-tabs" aria-label="Record categories">{sections.map(([key,label])=><button type="button" key={key} onClick={()=>setSection(key)} aria-pressed={section===key}>{label} <span>{directories[key].length}</span></button>)}</div></section>
        <Directory key={section} title={sections.find(([key])=>key===section)[1]} rows={directories[section]}/>
    </>;
}
function TeacherView(){
    const [teacherId,setTeacherId]=useState(snapshot.teachers[0].id);
    const teacher=teachers.get(teacherId);
    const assigned=snapshot.students.filter(s=>s.classId===teacher.classId);
    const rows=assigned.map(s=>{
        const subject=s.subjects.find(record=>record.subjectId===teacher.subjectId);
        return asCard(s.id,s.name,[['Roll',s.displayRoll],['Subject',subjectName(teacher.subjectId)],['Attendance',subject?sampleSummary(subject.attendance):'No records'],['Marks',String(subject?.marksObtained??'Not recorded')]]);
    });
    return <>
        <section className="workspace-card"><h2>Choose a fictional teacher</h2><label className="demo-filter">Demo teacher<select value={teacherId} onChange={e=>setTeacherId(e.target.value)}>{snapshot.teachers.map(t=><option key={t.id} value={t.id}>{t.name} · {subjectName(t.subjectId)}</option>)}</select></label><p className="workspace-description mt-3">{programmeName(teacher.classId)} · {subjectName(teacher.subjectId)}</p></section>
        <section className="workspace-metrics" aria-label="Teacher demo statistics"><Metric icon={UsersRound} label="Assigned students" value={assigned.length} detail="Fictional class roster"/><Metric icon={ClipboardCheck} label="Recorded attendance" value={sampleRate(teacher.attendance)} detail={sampleSummary(teacher.attendance)}/><Metric icon={BookOpen} label="Assigned subject" value="1" detail={subjectName(teacher.subjectId)}/></section>
        <Directory key={teacherId} title="Assigned class roster" rows={rows}/>
    </>;
}
function StudentView(){
    const [studentId,setStudentId]=useState(snapshot.students[0].id);
    const [section,setSection]=useState('subjects');
    const student=students.get(studentId);
    const stats=studentAttendance(student);
    const rows={
        subjects: student.subjects.map(s=>asCard(s.subjectId,subjectName(s.subjectId),[['Marks',String(s.marksObtained)],['Attendance',sampleSummary(s.attendance)]])),
        fees: directories.fees.filter(row=>snapshot.feeItems.find(f=>f.id===row.id)?.classId===student.classId),
        receipts: directories.receipts.filter(row=>snapshot.demoReceipts.find(r=>r.id===row.id)?.studentId===student.id),
        notices:directories.notices,
        requests:directories.requests.filter(row=>snapshot.complaints.find(c=>c.id===row.id)?.studentId===student.id)
    };
    const choices=[['subjects','My subjects'],['fees','Fee schedule'],['receipts','Simulated receipts'],['notices','Notices'],['requests','My requests']];
    return <>
        <section className="workspace-card"><h2>Choose a fictional student</h2><label className="demo-filter">Demo student<select value={studentId} onChange={e=>setStudentId(e.target.value)}>{snapshot.students.map(s=><option key={s.id} value={s.id}>{s.name} · {s.displayRoll}</option>)}</select></label><p className="workspace-description mt-3">{programmeName(student.classId)} · Roll {student.displayRoll}</p></section>
        <section className="workspace-metrics" aria-label="Fictional student statistics"><Metric icon={BookOpen} label="My subjects" value={student.subjects.length} detail="Assigned curriculum"/><Metric icon={ClipboardCheck} label="Recorded attendance" value={sampleRate(stats)} detail={sampleSummary(stats)}/><Metric icon={Receipt} label="Simulations" value={rows.receipts.length} detail="No money was charged"/></section>
        <section className="workspace-card"><h2>Student records</h2><div className="demo-tabs" aria-label="Student record categories">{choices.map(([key,label])=><button type="button" key={key} aria-pressed={section===key} onClick={()=>setSection(key)}>{label}</button>)}</div></section>
        <Directory key={studentId+section} title={choices.find(([key])=>key===section)[1]} rows={rows[section]}/>
    </>;
}
export default function DemoWorkspace(){
    const [role,setRole]=useState('admin');
    return <main className="workspace-shell demo-layout">
        <header className="demo-header"><Link to="/" className="workspace-action"><ArrowLeft size={17}/>Home</Link><strong>Apex Campus</strong><Link to="/dashboard" className="workspace-action">Real sign in</Link></header>
        <div className="workspace-content-inner workspace-home demo-content">
            <section className="workspace-welcome"><p className="workspace-eyebrow">Public read-only demonstration</p><h1 className="workspace-title">Explore a fictional campus</h1><p className="workspace-description">This is a synthetic demonstration dataset, not your college's database. No real accounts, passwords, payments or personal information are included. Nothing you select or search is saved or sent to the live backend.</p><div className="demo-tabs" aria-label="Demo roles"><button type="button" aria-pressed={role==='admin'} onClick={()=>setRole('admin')}><ShieldCheck size={17}/>Admin demo</button><button type="button" aria-pressed={role==='teacher'} onClick={()=>setRole('teacher')}><UsersRound size={17}/>Teacher demo</button><button type="button" aria-pressed={role==='student'} onClick={()=>setRole('student')}><GraduationCap size={17}/>Student demo</button></div></section>
            {role==='admin'?<AdminView/>:role==='teacher'?<TeacherView/>:<StudentView/>}
            <footer className="workspace-card"><p className="workspace-description"><Bell size={16} className="inline mr-2"/>To create or modify actual academic records, return to the authenticated workspace. This static demonstration never changes real data.</p></footer>
        </div>
    </main>;
}
