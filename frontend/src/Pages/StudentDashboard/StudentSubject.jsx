import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { studentApi } from '../../memberApi';
import {listOrEmpty} from '../../adminDirectory';
export default function StudentSubject() {
    const [subjects,setSubjects]=useState(null);
    const [error,setError]=useState('');
    useEffect(()=>{
        let active=true;
        async function load(){
            try {
                const student=JSON.parse(localStorage.getItem('Student')||'null');
                const classId=student?.sclassName?._id;
                if(!classId) throw new Error('No assigned class');
                const {data}=await studentApi.get('/Subject/ClassSubjects/'+classId);
                const rows=listOrEmpty(data,'No subjects found');
                if(active)setSubjects(rows);
            }catch(err){if(active)setError(err.response?.data?.message||'Unable to load your subjects');}
        }
        load();
        return()=>{active=false;};
    },[]);
    return <section className="workspace-home">
        <header className="workspace-welcome"><p className="workspace-eyebrow">Assigned curriculum</p><h1 className="workspace-title">My subjects</h1><p className="workspace-description">Subjects and configured sessions for your current class.</p></header>
        {error?<p role="alert">{error}</p>:!subjects?<p role="status">Loading subjects…</p>:!subjects.length?<p>No subjects assigned yet.</p>:
            <div className="workspace-card-grid">{subjects.map(subject=><article className="workspace-card" key={subject._id}><BookOpen size={24}/><h2>{subject.subName}</h2><p>Code: {subject.subCode || 'Not set'}</p><p>Sessions: {subject.sessions ?? 'Not set'}</p></article>)}</div>}
    </section>;
}
