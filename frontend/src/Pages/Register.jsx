import React from "react";
import { Link } from "react-router";

// Enrollment is intentionally administrator-managed; this route must not
// solicit passwords when there is no public registration API.
export default function Register() {
  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center px-5 py-12">
      <section className="w-full max-w-xl rounded-xl bg-white p-7 shadow-sm border border-slate-200">
        <p className="text-xs uppercase tracking-wider font-semibold text-blue-700">College Management System</p>
        <h1 className="text-2xl font-bold text-slate-900 mt-3">Account registration</h1>
        <p className="text-slate-700 mt-3">New student and teacher accounts are created by an authorized college administrator. Contact your administrator to receive your account details. This page does not collect or store a password.</p>
        <div className="mt-6 grid gap-3">
          <Link to="/studentLogin" className="rounded-lg border border-slate-300 px-4 py-3 text-blue-700 font-medium">Student sign in</Link>
          <Link to="/teacherLogin" className="rounded-lg border border-slate-300 px-4 py-3 text-blue-700 font-medium">Teacher sign in</Link>
          <Link to="/adminLogin" className="rounded-lg border border-slate-300 px-4 py-3 text-blue-700 font-medium">Administrator sign in</Link>
        </div>
        <Link to="/" className="inline-block mt-6 text-sm text-slate-600 underline">Back to home</Link>
      </section>
    </main>
  );
}
