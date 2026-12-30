import React,{useCallback,useEffect,useRef,useState} from "react";
import {Link} from "react-router-dom";
import {studentApi} from "../../memberApi";

const money=minor=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(minor/100);
export default function StudentFeesPayment() {
    const [semesters,setSemesters]=useState([]);
    const [loading,setLoading]=useState(true);
    const [busy,setBusy]=useState(false);
    const [error,setError]=useState("");
    const mounted=useRef(false);
    const active=useRef(false);
    const load=useCallback(async()=>{
        setLoading(true);setError("");setSemesters([]);
        try {
            const {data}=await studentApi.get("/Fees/demo");
            if(data.simulation!==true || !Array.isArray(data.semesters)) throw new Error("Invalid demo ledger");
            if(mounted.current) setSemesters(data.semesters);
        } catch {
            if(mounted.current) setError("Unable to check demo records. Refresh before recording.");
        } finally {if(mounted.current) setLoading(false);}
    },[]);
    useEffect(()=>{mounted.current=true;load();return()=>{mounted.current=false;};},[load]);
    async function record(row) {
        if(active.current || !row.quote || row.receipt) return;
        active.current=true;setBusy(true);setError("");
        try {
            const {data}=await studentApi.post("/Fees/demo",{semester:row.semester,quote:row.quote.quote});
            if(data.receipt?.simulation!==true || data.receipt.semester!==row.semester) throw new Error("Unknown outcome");
            if(mounted.current) setSemesters(current=>current.map(item=>item.semester===row.semester?{...item,receipt:data.receipt}:item));
        } catch {
            if(mounted.current) {
                setSemesters([]);setError("Recording not confirmed. Refresh to check stored simulation records before trying again.");
            }
        } finally {active.current=false;if(mounted.current) setBusy(false);}
    }
    return <section className="p-4 sm:p-6 text-white min-w-0">
        <h1 className="text-2xl font-semibold">Fees and payment</h1>
        <p className="mt-3 max-w-2xl">Practice-only fee ledger. No money will be charged here. These simulation records are not official receipts, payment confirmations or an outstanding balance.</p>
        <div className="flex flex-wrap gap-3 mt-4 items-center">
            <Link className="bg-blue-700 rounded px-4 py-2" to="/student/fees">View fee schedule</Link>
            <button className="border rounded px-4 py-2 disabled:opacity-50" onClick={load} disabled={loading||busy}>Refresh demo records</button>
        </div>
        {error&&<p className="mt-4" role="alert">{error}</p>}
        {loading?<p className="mt-4" role="status">Checking demo records…</p>:<div className="grid gap-3 mt-5 sm:grid-cols-2 xl:grid-cols-3">
            {semesters.map(row=><article key={row.semester} className="bg-gray-800 border border-gray-600 rounded-lg p-4 min-w-0">
                <h2 className="font-semibold">Semester {row.semester}</h2>
                {row.receipt?<><p className="mt-2">Simulation recorded: {money(row.receipt.amountMinor)}</p>
                    <p className="text-sm text-gray-300 break-all">Demo reference: {row.receipt.reference}</p>
                    <p className="text-sm text-gray-300">Original snapshot, not proof of payment.</p></>:
                    row.quote?<><p className="mt-2">Configured fee: {money(row.quote.amountMinor)}</p>
                    <button className="mt-3 bg-blue-700 rounded px-3 py-2 disabled:opacity-50" onClick={()=>record(row)} disabled={busy||loading}>Record semester {row.semester} simulation</button></>:
                    <p className="mt-2">No reliable configured fee available.</p>}
            </article>)}
        </div>}
    </section>;
}
