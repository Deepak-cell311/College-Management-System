import {useCallback,useEffect,useRef,useState} from 'react';
import {adminApi} from '../../adminApi';
export default function AdminSupportRequests(){
    const [filter,setFilter]=useState('Open'),[page,setPage]=useState(1),[queue,setQueue]=useState(null);
    const [selected,setSelected]=useState(null),[reply,setReply]=useState(''),[confirmed,setConfirmed]=useState(false);
    const [busy,setBusy]=useState(false),[blocked,setBlocked]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
    const seq=useRef(0),writing=useRef(false);
    const load=useCallback(async(status,p,signal)=>{
        const run=++seq.current;setBusy(true);setError('');
        try{
            const {data}=await adminApi.get('/SupportDesk/admin',{params:{status,page:p},signal,timeout:15000});
            if(!Array.isArray(data.items)||!Number.isSafeInteger(data.total)||!Number.isInteger(data.pageSize)||!Number.isInteger(data.maxPage))throw new Error('Invalid queue');
            if(run!==seq.current||signal?.aborted)return;
            setQueue(data);setFilter(status);setPage(p);setSelected(null);setReply('');setConfirmed(false);setBlocked(false);
        }catch(e){if(run===seq.current&&!signal?.aborted){setQueue(null);setBlocked(true);setError('Unable to load the request queue. Refresh before resolving requests.');}}
        finally{if(run===seq.current&&!signal?.aborted)setBusy(false);}
    },[]);
    useEffect(()=>{const a=new AbortController();load('Open',1,a.signal);return()=>a.abort();},[load]);
    const max=Math.max(1,Math.min(queue?.maxPage||1,Math.ceil((queue?.total||0)/(queue?.pageSize||20))));
    const open=r=>{setSelected(r);setReply('');setConfirmed(false);setError('');setNotice('');};
    const submit=async(e)=>{
        e.preventDefault();
        if(!selected||writing.current||busy||blocked||!confirmed||reply.trim().length<5)return;
        writing.current=true;setBusy(true);setError('');setNotice('');
        try{
            const {data}=await adminApi.put('/SupportDesk/admin/'+selected.studentId+'/'+selected.id,{resolution:reply.trim(),revision:selected.revision},{timeout:15000});
            if(data.id!==selected.id||data.status!=='Resolved')throw new Error('Resolution not confirmed');
            setNotice('Request resolved. The response is visible to the student.');
            await load(filter,page);
        }catch {setBlocked(true);setError('Resolution not confirmed. Refresh the queue (use All to review resolved requests) before another action.');}
        finally{writing.current=false;setBusy(false);}
    };
    return <section className="workspace-home">
        <header className="workspace-welcome"><p className="workspace-eyebrow">College office</p><h1 className="workspace-title">Student Support Desk</h1><p className="workspace-description">Review support requests submitted by signed-in students. Responses appear in their own portal; no external email is sent.</p>
            <button className="workspace-action" disabled={busy} onClick={()=>load(filter,page)}>Refresh queue</button>
            {error&&<p role="alert" className="text-rose-200">{error}</p>}{notice&&<p role="status">{notice}</p>}
        </header>
        <section className="workspace-card"><div className="flex flex-wrap items-center justify-between gap-3"><h2>Request queue</h2><label className="grid gap-1 text-sm">Filter status<select className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-base" value={filter} disabled={busy} onChange={e=>load(e.target.value,1)}>{['Open','Resolved','All'].map(x=><option key={x}>{x}</option>)}</select></label></div>
            {!queue?<p>{busy?'Loading…':'Queue unavailable.'}</p>:<>
                <p className="workspace-description">{queue.total} matching requests · Page {page} of {max}</p>
                {!queue.items.length?<p>No requests match this filter.</p>:<div className="grid gap-3">{queue.items.map(r=><article key={r.studentId+'/'+r.id} className="rounded-xl border border-slate-600 p-4 min-w-0 break-words"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold">{r.subject}</h3><span className="text-sm">{r.status}</span></div><p className="workspace-description">{r.studentName}{r.rollNum!=null?' · Roll '+r.rollNum:''} · {r.category} · {new Date(r.createdAt).toLocaleDateString()}</p><p className="whitespace-pre-wrap mt-2">{r.detail}</p>
                    {r.status==='Open'?<button type="button" className="workspace-action mt-3" disabled={busy||blocked} onClick={()=>open(r)}>Respond to request</button>:<div className="mt-3 border-t border-slate-600 pt-3"><h4 className="font-medium">Resolution</h4><p className="whitespace-pre-wrap">{r.resolution}</p></div>}
                    {selected?.studentId===r.studentId&&selected?.id===r.id&&<form onSubmit={submit} className="grid gap-3 border-t border-slate-600 pt-3 mt-3"><h4 className="font-medium">Respond to {r.studentName}</h4><label className="grid gap-1 text-sm">Resolution<textarea className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-base" value={reply} onChange={e=>setReply(e.target.value)} minLength={5} maxLength={1000} rows={4} required disabled={busy||blocked}/></label><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} disabled={busy||blocked} onChange={e=>setConfirmed(e.target.checked)}/>I confirm this response will resolve the request and be visible to this student.</label><div className="flex flex-wrap gap-2"><button className="workspace-action" type="submit" disabled={busy||blocked||!confirmed||reply.trim().length<5}>Resolve request</button><button className="workspace-action" type="button" disabled={busy} onClick={()=>setSelected(null)}>Cancel</button></div></form>}
                </article>)}</div>}
                <div className="flex flex-wrap gap-2 mt-3"><button className="workspace-action" disabled={busy||page<=1} onClick={()=>load(filter,page-1)}>Previous page</button><button className="workspace-action" disabled={busy||page>=max} onClick={()=>load(filter,page+1)}>Next page</button></div>
            </>}
        </section>
    </section>;
}
