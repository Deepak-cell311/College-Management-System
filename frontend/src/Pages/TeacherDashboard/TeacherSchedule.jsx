import { useCallback, useEffect, useState } from 'react';
import { teacherApi } from '../../memberApi';

const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const empty={course:'',day:'Monday',time:''};
export default function TeacherSchedule(){
    const [plan,setPlan]=useState(null);
    const [formData,setFormData]=useState(empty);
    const [editing,setEditing]=useState(null);
    const [busy,setBusy]=useState(false);
    const [blocked,setBlocked]=useState(false);
    const [error,setError]=useState('');
    const [message,setMessage]=useState('');
    const reset=()=>{setFormData(empty);setEditing(null);};
    const load=useCallback(async(signal)=>{
        setBusy(true);setError('');setMessage('');
        try {
            const {data}=await teacherApi.get('/Teacher/Timetable',{signal,timeout:15000});
            if(!Number.isSafeInteger(data.revision)||!Array.isArray(data.sessions))throw new Error('Invalid timetable');
            setPlan(data);setBlocked(false);setFormData(empty);setEditing(null);
        }catch(e){if(e.code!=='ERR_CANCELED'){setBlocked(true);setError('Unable to load the saved plan. Refresh to try again.');}}
        finally{if(!signal?.aborted)setBusy(false);}
    },[]);
    useEffect(()=>{const abort=new AbortController();load(abort.signal);return()=>abort.abort();},[load]);
    const set=(key,value)=>setFormData(prev=>({...prev,[key]:value}));
    const disabled=busy||blocked||!plan;
    const save=async(sessions)=>{
        if(disabled)return;
        setBusy(true);setError('');setMessage('');
        try{
            const {data}=await teacherApi.put('/Teacher/Timetable',{revision:plan.revision,sessions},{timeout:15000});
            if(!Number.isSafeInteger(data.revision)||!Array.isArray(data.sessions))throw new Error('Save not confirmed');
            setPlan(data);reset();setMessage('Timetable saved.');
        }catch(e){
            // A lost response may follow a committed update. Never replay automatically.
            setBlocked(true);
            setError(e.response?.status===409?'Another session changed the timetable. Refresh before editing.':'Save not confirmed. Refresh the saved timetable before editing again.');
        }finally{setBusy(false);}
    };
    const submit=e=>{
        e.preventDefault();
        if(disabled)return;
        const item={...formData,course:formData.course.trim(),id:editing||crypto.randomUUID()};
        if(!item.course||!item.time)return;
        if(plan.sessions.some(row=>row.id!==editing&&row.day===item.day&&row.time===item.time)){
            setError('A session already starts at that time.');return;
        }
        if(!editing&&plan.sessions.length>=50){setError('At most 50 sessions are supported.');return;}
        save(editing?plan.sessions.map(row=>row.id===editing?item:row):[...plan.sessions,item]);
    };
    const schedule=(plan?.sessions??[]).slice().sort((a,b)=>days.indexOf(a.day)-days.indexOf(b.day)||a.time.localeCompare(b.time));
    return <section className="workspace-home">
        <header className="workspace-welcome"><p className="workspace-eyebrow">Personal planning tool</p><h1 className="workspace-title">Teacher Timetable</h1><p className="workspace-description">Saved to your teacher account. This is a personal plan, not an official college schedule.</p>
            <button className="workspace-action" onClick={()=>load()} disabled={busy}>Refresh saved timetable</button>
            {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
            {busy&&<p role="status">Working…</p>}
        </header>
        <section className="workspace-card"><h2>{editing?'Edit session':'Add planned session'}</h2>
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={submit}>
                <label className="grid gap-1 text-sm">Course<input className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-base" value={formData.course} onChange={e=>set('course',e.target.value)} maxLength={100} required disabled={disabled}/></label>
                <label className="grid gap-1 text-sm">Day<select className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-base" value={formData.day} onChange={e=>set('day',e.target.value)} disabled={disabled}>{days.map(day=><option key={day}>{day}</option>)}</select></label>
                <label className="grid gap-1 text-sm">Time<input className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-base" type="time" value={formData.time} onChange={e=>set('time',e.target.value)} required disabled={disabled}/></label>
                <div className="flex items-end gap-2"><button className="workspace-action" type="submit" disabled={disabled}>{editing?'Update':'Add'}</button>{editing&&<button className="workspace-action" type="button" onClick={reset} disabled={busy}>Cancel</button>}</div>
            </form>
        </section>
        <section className="workspace-card"><h2>Your plan</h2>{!plan?<p>Saved timetable not loaded.</p>:!schedule.length?<p className="workspace-description">No planned sessions yet.</p>:<div className="workspace-roster">{schedule.map(item=><article className="workspace-roster-row flex-wrap" key={item.id}><div className="min-w-0 break-words"><strong>{item.course}</strong><small>{item.day} · {item.time}</small></div><div className="flex gap-2"><button className="workspace-action" disabled={disabled} onClick={()=>{setFormData({course:item.course,day:item.day,time:item.time});setEditing(item.id);}}>Edit</button><button className="workspace-action" disabled={disabled} onClick={()=>save(plan.sessions.filter(row=>row.id!==item.id))}>Delete</button></div></article>)}</div>}</section>
    </section>;
}
