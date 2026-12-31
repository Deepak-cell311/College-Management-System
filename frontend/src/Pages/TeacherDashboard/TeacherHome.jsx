import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ClipboardCheck, CalendarDays, UserRound, BookOpen } from 'lucide-react';
import { teacherApi } from '../../memberApi';
import { listOrEmpty } from '../../adminDirectory';
import { NoticeBoard } from '../../Components/WorkspaceHome';

const actions=[
    {label:'Attendance tracking', to:'/teacher/attendance', icon:ClipboardCheck, detail:'View your assigned roster and record attendance.'},
    {label:'Timetable planner', to:'/teacher/subjects', icon:CalendarDays, detail:'Plan your teaching timetable on this device.'},
    {label:'Teacher profile', to:'/teacher/profile', icon:UserRound, detail:'Review your profile and assigned teaching information.'}
];
export default function TeacherHome() {
    const [notices,setNotices]=useState(null);
    const [failed,setFailed]=useState(false);
    useEffect(()=>{
        let active=true;
        teacherApi.get('/Notice/NoticeList').then(response=>{
            const rows=listOrEmpty(response.data,'No notices found');
            if(active)setNotices(rows);
        }).catch(()=>{if(active)setFailed(true);});
        return()=>{active=false;};
    },[]);
    return <div className="workspace-home">
        <section className="workspace-welcome"><p className="workspace-eyebrow">Faculty portal</p><h1 className="workspace-title">Welcome to the Teacher Dashboard</h1><p className="workspace-description">Manage your assigned class and stay informed about campus updates.</p><div className="workspace-actions"><Link className="workspace-action" to="/teacher/attendance"><BookOpen size={18}/>Open class roster</Link></div></section>
        <section className="workspace-card-grid" aria-label="Teacher tools">
            {actions.map(({label,to,icon:Icon,detail})=><Link key={to} to={to} className="workspace-card"><Icon size={25}/><h2>{label}</h2><p>{detail}</p></Link>)}
        </section>
        <NoticeBoard notices={notices} loading={!notices&&!failed} failed={failed}/>
    </div>;
}
