import React, {useEffect,useState} from "react";
import {studentApi} from "../../memberApi";
import {Link} from "react-router-dom";

export default function StudentFees() {
    const [fees,setFees]=useState([]);
    const [loading,setLoading]=useState(true);
    const [error,setError]=useState("");
    useEffect(()=>{
        let active=true;
        async function load(){
            try {
                const student=JSON.parse(localStorage.getItem("Student")||"null");
                const classId=student?.sclassName?._id;
                if (!classId) throw new Error("No assigned course");
                const response=await studentApi.get("/Fees/get-fees/"+classId);
                if (active) setFees(Array.isArray(response.data)?response.data:[]);
            } catch(e) {
                if(active) setError(e.response?.data?.message || "Unable to load your fee schedule");
            } finally {
                if(active) setLoading(false);
            }
        }
        load();
        return ()=>{active=false;};
    },[]);
    const amount=value=>Number.isFinite(value)?new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(value):"Not set";
    return <section className="p-6 text-white min-w-0">
        <h1 className="text-3xl font-semibold mb-3">My fee schedule</h1>
        <p className="mb-4">These are the configured course fees, not payment receipts or an outstanding balance.</p>
        {loading ? <p role="status">Loading fees…</p> : error ? <p role="alert">{error}</p> : !fees.length ? <p>No fee schedule is available.</p> :
        <div className="overflow-x-auto">
            <table className="w-full border-collapse bg-gray-800">
                <thead><tr><th scope="col" className="p-3 text-left">Fee category</th>{[1,2,3,4,5,6].map(n=><th scope="col" key={n} className="p-3 text-left">Semester {n}</th>)}</tr></thead>
                <tbody>{fees.map(row=><tr key={row._id} className="border-t border-gray-600"><th scope="row" className="p-3 text-left">{row.heads}</th>{[1,2,3,4,5,6].map(n=><td key={n} className="p-3">{amount(row["semester"+n])}</td>)}</tr>)}</tbody>
            </table>
        </div>}
        <p className="mt-6">Online payment is currently disabled. No payment details are collected.</p>
        <Link className="inline-block mt-3 underline" to="/student/feesPayment">Practice fee ledger</Link>
    </section>;
}
