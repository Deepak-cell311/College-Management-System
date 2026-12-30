import React from "react";
import { Link } from "react-router-dom";

export default function PaymentPage() {
    return <main className="min-h-screen bg-gray-900 text-white p-8">
        <h1 className="text-3xl font-semibold">Fees and payment</h1>
        <p className="mt-4">Online payments are currently disabled. Sign in to view the fee schedule for your course.</p>
        <Link className="inline-block mt-6 bg-blue-700 rounded px-4 py-2" to="/student/fees">View my fees</Link>
    </main>;
}
