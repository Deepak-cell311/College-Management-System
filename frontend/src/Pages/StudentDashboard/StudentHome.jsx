import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { GraduationCap, BookOpen, ClipboardCheck, Sparkles, ReceiptText } from 'lucide-react';
import { studentApi } from '../../memberApi';
import {listOrEmpty} from '../../adminDirectory';
import { Metric, NoticeBoard } from '../../Components/WorkspaceHome';

export default function StudentHome() {
    const [data, setData] = useState(null);
    useEffect(() => {
        let active = true;
        let student;
        try { student = JSON.parse(localStorage.getItem('Student') || 'null'); } catch { student = null; }
        const classId=student?.sclassName?._id;
        const getList=async(path,empty)=>listOrEmpty((await studentApi.get(path)).data,empty);
        const count=async()=>{if(!classId) throw new Error('Missing class');const response=await studentApi.get('/Student/ClassCount/'+classId);if(!Number.isInteger(response.data?.count)) throw new Error('Invalid count');return response.data.count;};
        Promise.allSettled([count(), classId ? getList('/Subject/ClassSubjects/'+classId,'No subjects found') : Promise.reject(), getList('/Notice/NoticeList','No notices found')]).then(results=>{if(active)setData(results);});
        return ()=>{active=false;};
    }, []);
    const result=index=>data?.[index]?.status==='fulfilled'?data[index].value:null;
    return <div className="workspace-home">
        <section className="workspace-welcome"><p className="workspace-eyebrow">Student learning portal</p><h1 className="workspace-title">Your learning overview</h1><p className="workspace-description">Access your own courses, attendance, study insights and fee schedule.</p><div className="workspace-actions"><Link className="workspace-action" to="/student/attendance"><ClipboardCheck size={18}/>My attendance</Link><Link className="workspace-action" to="/student/study-support"><Sparkles size={18}/>Open study insights</Link></div></section>
        {data?.some(item=>item.status==='rejected') && <p role="alert" className="text-rose-200 text-sm">Some information is unavailable. Reload to try again.</p>}
        <section className="workspace-metrics" aria-label="Class metrics">
            <Metric icon={GraduationCap} label="Total Students" value={result(0)} detail="Students in your assigned class"/>
            <Metric icon={BookOpen} label="Total Subjects" value={result(1)?.length} detail="Subjects in your class"/>
            <Link to="/student/fees" className="workspace-metric"><ReceiptText size={22}/><p className="workspace-metric-value">Fees</p><h2 className="workspace-metric-name">Fee schedule</h2><p>See configured semester amounts</p></Link>
        </section>
        <NoticeBoard notices={result(2)} loading={!data} failed={data&&!result(2)}/>
    </div>;
}
