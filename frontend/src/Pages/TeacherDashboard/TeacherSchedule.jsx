import { useState } from 'react';
const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export default function TeacherSchedule(){
    const [schedule,setSchedule]=useState([]);
    const [formData,setFormData]=useState({course:'',day:'Monday',time:''});
    const [editing,setEditing]=useState(null);
    const set=(key,value)=>setFormData(prev=>({...prev,[key]:value}));
    const reset=()=>{setFormData({course:'',day:'Monday',time:''});setEditing(null);};
    const submit=e=>{
        e.preventDefault();
        const item={...formData,course:formData.course.trim(),time:formData.time.trim()};
        if(!item.course||!item.time)return;
        if(editing)setSchedule(prev=>prev.map(row=>row.id===editing?{...row,...item}:row));
        else setSchedule(prev=>[...prev,{...item,id:crypto.randomUUID()}]);
        reset();
    };
    return <section className="workspace-home">
        <header className="workspace-welcome"><p className="workspace-eyebrow">Planning tool</p><h1 className="workspace-title">Teacher Timetable</h1><p className="workspace-description">Draft a personal timetable. Changes are temporary to this page and are not saved to the college database.</p></header>
        <section className="workspace-card"><h2>{editing?'Edit session':'Add planned session'}</h2>
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={submit}>
                <label className="grid gap-1 text-sm">Course<input className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-base" value={formData.course} onChange={e=>set('course',e.target.value)} maxLength={100} required/></label>
                <label className="grid gap-1 text-sm">Day<select className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-base" value={formData.day} onChange={e=>set('day',e.target.value)}>{days.map(day=><option key={day}>{day}</option>)}</select></label>
                <label className="grid gap-1 text-sm">Time<input className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-base" type="time" value={formData.time} onChange={e=>set('time',e.target.value)} required/></label>
                <div className="flex items-end gap-2"><button className="workspace-action" type="submit">{editing?'Update':'Add'}</button>{editing&&<button className="workspace-action" type="button" onClick={reset}>Cancel</button>}</div>
            </form>
        </section>
        <section className="workspace-card"><h2>Your plan</h2>{!schedule.length?<p className="workspace-description">No planned sessions yet.</p>:<div className="workspace-roster">{schedule.map(item=><article className="workspace-roster-row flex-wrap" key={item.id}><div><strong>{item.course}</strong><small>{item.day} · {item.time}</small></div><div className="flex gap-2"><button className="workspace-action" onClick={()=>{setFormData({course:item.course,day:item.day,time:item.time});setEditing(item.id);}}>Edit</button><button className="workspace-action" onClick={()=>{setSchedule(prev=>prev.filter(row=>row.id!==item.id));if(editing===item.id)reset();}}>Delete</button></div></article>)}</div>}</section>
    </section>;
}
