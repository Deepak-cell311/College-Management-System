import { useEffect, useState } from 'react';
import { ClipboardCheck, CheckCircle2, CircleX } from 'lucide-react';
import { studentApi } from '../../memberApi';
import { Metric } from '../../Components/WorkspaceHome';
import { Pagination, usePagination } from '../../Components/Pagination';

export default function StudentAttendance() {
    const [record,setRecord]=useState(null);
    const [error,setError]=useState('');
    const [tab,setTab]=useState('attendance');
    useEffect(()=>{
        let active=true;
        async function load(){
            try {
                const student=JSON.parse(localStorage.getItem('Student')||'null');
                if(!student?._id)throw new Error('No student selected');
                const {data}=await studentApi.get('/Student/Student/'+student._id);
                if(!data?._id)throw new Error('Invalid student data');
                if(active)setRecord(data);
            }catch(err){if(active)setError(err.response?.data?.message||'Unable to load your records');}
        }
        load();
        return()=>{active=false;};
    },[]);
    const attendance=Array.isArray(record?.attendance)?[...record.attendance].sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0)):[];
    const marks=Array.isArray(record?.examResult)?record.examResult:[];
    const present=attendance.filter(row=>row.status==='Present').length;
    const absent=attendance.filter(row=>row.status==='Absent').length;
    const rate=present+absent?Math.round(present*100/(present+absent)):null;
    const rows=tab==='attendance'?attendance:marks;
    const pagination=usePagination(rows,tab);
    return <section className="workspace-home">
        <header className="workspace-welcome"><p className="workspace-eyebrow">Academic records</p><h1 className="workspace-title">Attendance &amp; marks</h1><p className="workspace-description">Review your recorded attendance and exam results.</p>
            <div className="workspace-actions" aria-label="Record type">
                <button type="button" className="workspace-action" aria-pressed={tab==='attendance'} onClick={()=>setTab('attendance')}>Attendance</button>
                <button type="button" className="workspace-action" aria-pressed={tab==='marks'} onClick={()=>setTab('marks')}>Marks</button>
            </div>
        </header>
        {error ? <p role="alert">{error}</p> : !record ? <p role="status">Loading academic records…</p> : <>
            {tab==='attendance' && <section className="workspace-metrics" aria-label="Recorded attendance summary">
                <Metric icon={ClipboardCheck} label="Recorded attendance" value={rate===null?'—':rate+'%'} detail="Present / recorded present and absent sessions"/>
                <Metric icon={CheckCircle2} label="Sessions present" value={present} detail="Recorded present"/>
                <Metric icon={CircleX} label="Sessions absent" value={absent} detail="Recorded absent"/>
            </section>}
            <section className="workspace-card"><h2>{tab==='attendance'?'Attendance history':'Exam results'}</h2>
                {!rows.length ? <p className="workspace-description">No records available yet.</p>:<>
                    <Pagination pagination={pagination} total={rows.length}/>
                    <ul className="workspace-roster">
                        {pagination.visible.map((row,index)=><li key={row._id||`${pagination.first+index}-${row.subName}`} className="workspace-roster-row">
                            <div><strong>{row.subName || 'Unnamed subject'}</strong>{tab==='attendance'&&<small>{!isNaN(Date.parse(row.date))?new Date(row.date).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'Date unavailable'}</small>}</div>
                            <span className="workspace-roster-check" data-present={tab==='attendance'?row.status==='Present':undefined}>{tab==='attendance'?(row.status||'Not recorded'):(row.marksObtained??'Not recorded')}</span>
                        </li>)}
                    </ul>
                </>}
            </section>
        </>}
    </section>;
}
