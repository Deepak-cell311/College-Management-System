import React from "react";
import { Link } from "react-router-dom";

export default function StudentFeesPayment() {
    return <section className="p-6 text-white">
        <h1 className="text-2xl font-semibold">Fees and payment</h1>
        <p className="mt-4">Online payments are not available until billing verification is complete. No money will be charged here.</p>
        <Link className="inline-block mt-6 bg-blue-700 rounded px-4 py-2" to="/student/fees">View fee schedule</Link>
    </section>;
}
