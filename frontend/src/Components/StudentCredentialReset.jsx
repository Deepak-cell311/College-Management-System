import React, { useEffect, useRef, useState } from "react";
import { KeyRound } from "lucide-react";
import { adminApi } from "../adminApi";
import { newPasswordValidation } from "../credentialPolicy";

const fieldClass="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-3 text-white focus:ring-2 focus:ring-blue-400";
const buttonClass="rounded-lg px-4 py-3 bg-blue-600 hover:bg-blue-700 focus:ring-2 focus:ring-blue-300 text-white font-semibold disabled:opacity-50";

export default function StudentCredentialReset({ student, active=true }) {
    const [phase,setPhase]=useState("idle");
    const [verified,setVerified]=useState(null);
    const [password,setPassword]=useState("");
    const [confirmation,setConfirmation]=useState("");
    const [confirmed,setConfirmed]=useState(false);
    const [message,setMessage]=useState("");
    const busy=useRef(false);
    const endpoint="/Student/Student/"+encodeURIComponent(student._id);
    const clear=()=>{setPassword("");setConfirmation("");setConfirmed(false);};
    useEffect(()=>{if(!active){setPassword("");setConfirmation("");setConfirmed(false);}},[active]);
    const verifyIdentity=async()=>{
        if(busy.current)return;
        busy.current=true;clear();setMessage("");setVerified(null);setPhase("checking");
        try {
            const {data}=await adminApi.get(endpoint);
            if(data?._id!==student._id || typeof data?.name!=="string" || String(data?.rollNum)!==String(student.rollNum) || data.name!==student.name) {
                setMessage("The selected student record has changed. Return to All Students and select the correct record again.");
                setPhase("blocked");return;
            }
            setVerified({name:data.name,rollNum:data.rollNum});
            setPhase("form");
        } catch {
            setMessage("The student identity could not be verified. No password was changed.");
            setPhase("blocked");
        } finally {busy.current=false;}
    };
    const validate=newPasswordValidation(password);
    const submit=async(event)=>{
        event.preventDefault();
        if(busy.current || phase!=="form" || !verified)return;
        if(validate!==true || password!==confirmation || !confirmed){
            setMessage("Enter two matching valid passwords and confirm the selected identity.");
            return;
        }
        busy.current=true;const chosen=password;
        clear();setMessage("");setPhase("saving");
        try{
            // Only the selected student's password, never other profile fields.
            const response=await adminApi.put(endpoint,{password:chosen});
            if(response.status!==200 || response.data?._id!==student._id){
                setMessage("Reset not confirmed. Ask the student to verify the new password privately before initiating a new reset.");
                setPhase("unknown");
            } else {
                setMessage("Password reset confirmed. Existing student sessions are invalidated; the student must sign in again.");
                setPhase("success");
            }
        } catch(error) {
            const code=error.response?.status;
            if([400,401,403,404].includes(code)){
                setMessage("The reset was rejected. Verify your admin session and select the student again.");
                setPhase("blocked");
            } else {
                setMessage("Reset not confirmed. The server may have saved it. Ask the student to verify the new password privately; do not automatically repeat the reset.");
                setPhase("unknown");
            }
        } finally {busy.current=false;}
    };
    return <section className="bg-gray-800 rounded-xl border border-gray-700 p-4 sm:p-6 space-y-4" aria-labelledby="reset-heading">
        <h2 id="reset-heading" className="flex items-center gap-2 text-xl font-semibold"><KeyRound aria-hidden="true" className="w-5 h-5"/> Reset student password</h2>
        <p className="text-gray-300 text-sm">For authorized account recovery only. A successful reset signs the selected student out of existing sessions. Share the new password privately.</p>
        <p className="text-gray-100 break-words"><strong>{student.name}</strong> · Roll {student.rollNum}</p>
        {phase==="idle" && <button type="button" className={buttonClass} onClick={verifyIdentity}>Verify student identity</button>}
        {phase==="checking" && <p role="status">Verifying student identity…</p>}
        {phase==="saving" && <p role="status">Submitting one password reset…</p>}
        {phase==="form" && <form className="space-y-4" onSubmit={submit} autoComplete="off">
            <p className="text-green-300 text-sm">Verified: {verified.name}, roll {verified.rollNum}</p>
            <label className="block text-sm" htmlFor="reset-new-password">New password</label>
            <input id="reset-new-password" className={fieldClass} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} aria-describedby="reset-policy" required maxLength={72}/>
            <p id="reset-policy" className="text-gray-300 text-sm">At least 12 characters, at most 72 UTF-8 bytes.</p>
            {password&&validate!==true&&<p className="text-amber-200 text-sm">{validate}</p>}
            <label className="block text-sm" htmlFor="reset-confirm-password">Confirm new password</label>
            <input id="reset-confirm-password" className={fieldClass} type="password" autoComplete="new-password" value={confirmation} onChange={e=>setConfirmation(e.target.value)} required maxLength={72}/>
            {confirmation&&password!==confirmation&&<p className="text-amber-200 text-sm">Passwords do not match.</p>}
            <label className="flex gap-3 items-start text-sm"><input className="mt-1" type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I confirm this student identity and understand that existing sessions will be invalidated.</label>
            <div className="flex flex-wrap gap-3"><button type="submit" className={buttonClass} disabled={validate!==true||password!==confirmation||!confirmed}>Confirm password reset</button><button type="button" className="rounded-lg px-4 py-3 border border-gray-500" onClick={()=>{clear();setPhase("idle");setMessage("");setVerified(null);}}>Cancel</button></div>
        </form>}
        {message&&<p role={phase==="success"?"status":"alert"} className={phase==="success"?"text-green-300":"text-amber-200"}>{message}</p>}
        {["unknown","blocked","success"].includes(phase)&&<button type="button" className="rounded-lg px-4 py-3 border border-gray-500" onClick={verifyIdentity}>{phase==="unknown"?"I have checked with the student; start a separate reset":"Start a separate reset"}</button>}
    </section>;
}
