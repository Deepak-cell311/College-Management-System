import {useCallback,useEffect,useRef,useState} from 'react';
import {studentApi} from '../../memberApi';
const categories=['Academics','Attendance','Fees','Campus services','Other'];
const blank={category:categories[0],subject:'',detail:''};
export default function StudentSupportRequests(){
    const [rows,setRows]=useState(null),[limit,setLimit]=useState(50),[form,setForm]=useState(blank);
    const [pending,setPending]=useState(null),[checked,setChecked]=useState(false);
    const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
    const sequence=useRef(0),write=useRef(false);
    const load=useCallback(async(signal)=>{
        const run=++sequence.current;setBusy(true);setError('');
        try{
            const {data}=await studentApi.get('/SupportDesk/mine',{signal,timeout:15000});
            if(!Array.isArray(data.requests)||!Number.isInteger(data.limit))throw new Error('Invalid response');
            if(run!==sequence.current||signal?.aborted)return;
            setRows(data.requests);setLimit(data.limit);setChecked(true);
        }catch(e){if(run===sequence.current&&!signal?.aborted){setRows(null);setChecked(false);setError('Unable to load your requests. Refresh before sending a new request.');}}
        finally{if(run===sequence.current&&!signal?.aborted)setBusy(false);}
    },[]);
    useEffect(()=>{const a=new AbortController();load(a.signal);return()=>a.abort();},[load]);
    const matched=pending&&rows?.find(r=>r.id===pending.id);
    const locked=busy||!rows||Boolean(pending);
    async function send(payload){
        if(write.current||!checked)return;
        write.current=true;setBusy(true);setError('');setNotice('');setChecked(false);setPending(payload);
        try{
            const {data}=await studentApi.post('/SupportDesk/mine',payload,{timeout:15000});
            if(data.id!==payload.id)throw new Error('Request response not confirmed');
            setRows(prev=>[data,...(prev||[]).filter(r=>r.id!==data.id)]);setPending(null);setForm(blank);setChecked(true);setNotice('Request submitted. Check here for the college office’s response.');
        }catch(e){setError(e.response?.status===400?'Request was not accepted. Refresh before correcting the draft.':'Request save not confirmed. Refresh your requests before retrying.');}
        finally{write.current=false;setBusy(false);}
    }
    function submit(e){
        e.preventDefault();
        if(locked||rows.length>=limit)return;
        const subject=form.subject.trim(),detail=form.detail.trim();
        if(subject.length<3||detail.length<10){setError('Enter at least 3 characters for the subject and 10 for details.');return;}
        void send({...form,subject,detail,id:crypto.randomUUID()});
    }
    function clear(){setPending(null);setForm(blank);setNotice(matched?'The previously submitted request was found.':'Draft closed. Check the request history before creating another.');setError('');}
    return <section className="workspace-home">
        <header className="workspace-welcome"><p className="workspace-eyebrow">Student services</p><h1 className="workspace-title">My Support Requests</h1><p className="workspace-description">Ask the college office for assistance and view responses linked to your student account. Use fictional data in this portfolio demo.</p>
            <button className="workspace-action" type="button" onClick={()=>load()} disabled={busy}>Refresh requests</button>
            {error&&<p role="alert" className="text-rose-200">{error}</p>}{notice&&<p role="status">{notice}</p>}
        </header>
        <section className="workspace-card"><h2>New request</h2>
            {pending&&<div className="rounded-lg border border-amber-400 p-3 mb-3"><p>{matched?'The previously submitted request was found.':'A previous send has not been confirmed. Refresh first; retry only the same request.'}</p><div className="flex flex-wrap gap-2 mt-2">{checked&&!matched&&rows?.length<limit&&<button className="workspace-action" disabled={busy} onClick={()=>send(pending)}>Retry same request</button>}{checked&&<button className="workspace-action" disabled={busy} onClick={clear}>{matched?'Continue':'Close draft'}</button>}</div></div>}
            <form onSubmit={submit} className="grid gap-3">
                <label className="grid gap-1 text-sm">Category<select className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-base" value={form.category} disabled={locked} onChange={e=>setForm({...form,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
                <label className="grid gap-1 text-sm">Subject<input className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-base" value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})} minLength={3} maxLength={100} required disabled={locked}/></label>
                <label className="grid gap-1 text-sm">Request details<textarea className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-base" value={form.detail} onChange={e=>setForm({...form,detail:e.target.value})} required minLength={10} maxLength={1000} rows={4} disabled={locked}/></label>
                <p className="workspace-description">Do not include passwords, bank details, health information or other sensitive information.</p>
                <button className="workspace-action w-fit" type="submit" disabled={locked||rows.length>=limit}>Submit request</button>
            </form>
        </section>
        <section className="workspace-card"><h2>Request history</h2>
            {!rows?<p>{busy?'Loading requests…':'Requests unavailable.'}</p>:<>
                <p className="workspace-description">{rows.length} / {limit} portfolio requests · {rows.filter(r=>r.status==='Open').length} open</p>
                {rows.length===0?<p>No support requests yet.</p>:<div className="grid gap-3">{rows.map(r=><article key={r.id} className="rounded-xl border border-slate-600 p-4 min-w-0 break-words">
                    <div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold">{r.subject}</h3><span className="text-sm font-medium">{r.status}</span></div>
                    <p className="workspace-description">{r.category} · {new Date(r.createdAt).toLocaleDateString()}</p><p className="whitespace-pre-wrap mt-2">{r.detail}</p>
                    {r.status==='Resolved'&&<div className="mt-3 border-t border-slate-600 pt-3"><h4 className="font-medium">Office response</h4><p className="whitespace-pre-wrap">{r.resolution}</p></div>}
                </article>)}</div>}
            </>}
        </section>
    </section>;
}
