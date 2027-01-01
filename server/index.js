require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

// Only controlled, non-secret labels may be logged at startup. Driver errors,
// URLs, user/password values and stack traces can contain credentials.
class StartupFailure extends Error {
    constructor(message) { super(message); this.name = "StartupFailure"; }
}
function configuration(env = process.env) {
    const port = Number(env.PORT || 5000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new StartupFailure("configuration: PORT must be an integer between 1 and 65535");
    if (!env.MONGO_URL || !/^mongodb(?:\+srv)?:\/\//.test(env.MONGO_URL)) throw new StartupFailure("configuration: MONGO_URL must be a MongoDB connection URI");
    if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) throw new StartupFailure("configuration: JWT_SECRET must be at least 32 characters");
    const defaults = env.NODE_ENV === "production" ? ["https://college-management-system-nine.vercel.app"] : ["http://localhost:3000", "http://127.0.0.1:3000", "https://college-management-system-nine.vercel.app"];
    const origins = env.FRONTEND_ORIGINS === undefined ? defaults : env.FRONTEND_ORIGINS.split(",").map(s => s.trim());
    for (const origin of origins) {
        let parsed;
        try { parsed = new URL(origin); } catch { throw new StartupFailure("configuration: FRONTEND_ORIGINS must contain exact allowed origins"); }
        if (parsed.origin !== origin || !(parsed.protocol === "https:" || (env.NODE_ENV !== "production" && parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname)))) throw new StartupFailure("configuration: FRONTEND_ORIGINS must contain exact allowed origins");
    }
    return { port, origins: new Set(origins), uri: env.MONGO_URL, host: env.HOST || "0.0.0.0" };
}
mongoose.set("bufferCommands", false);

function createApp(config) {
    const app = express();
    app.disable("x-powered-by");
    app.use((_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
    app.use((req, res, next) => {
        const origin = req.get("Origin");
        if (origin && !config.origins.has(origin)) return res.status(403).json({ message: "Origin not allowed" });
        next();
    });
    app.use(cors({ origin: [...config.origins], methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"], allowedHeaders: ["Authorization", "Content-Type"], credentials: true }));
    app.get("/livez", (_req, res) => res.json({ status: "alive" }));
    const readiness = async (_req, res) => {
        if (mongoose.connection.readyState === 1) {
            try {
                await mongoose.connection.db.command({ ping: 1 }, { maxTimeMS: 1000 });
                return res.json({ status: "ready" });
            } catch { /* no database internals in responses */ }
        }
        return res.set("Retry-After", "3").status(503).json({ status: "unavailable" });
    };
    app.get(["/", "/healthz"], readiness);
    app.use((_req, res, next) => {
        if (mongoose.connection.readyState !== 1) return res.set("Retry-After", "3").status(503).json({ message: "Service temporarily unavailable" });
        next();
    });
    app.use(express.json({ limit: "128kb" }));
    app.use(express.urlencoded({ extended: false, limit: "128kb", parameterLimit: 100 }));
    for (const [prefix, path] of [
        ["Admin", "AdminRoute/adminRoute"], ["Complain", "StudentRoute/complainRoute"],
        ["Notice", "AdminRoute/noticeRoute"], ["Sclass", "StudentRoute/sclassRoute"],
        ["Student", "StudentRoute/studentRoute"], ["Subject", "TeacherRoute/subjectRoute"],
        ["Teacher", "TeacherRoute/teacherRoute"], ["Fees", "StudentRoute/feesRoute"],
        ["payment", "AdminRoute/paymentRoute"], ["SupportDesk", "StudentRoute/supportDeskRoute"]
    ]) app.use("/" + prefix, require("./routes/" + path));
    app.use((_req, res) => res.status(404).json({ message: "Not found" }));
    app.use((err, _req, res, next) => {
        if (res.headersSent) return next(err);
        if (err.status === 413) return res.status(413).json({ message: "Request too large" });
        if (err.status === 400) return res.status(400).json({ message: "Invalid request" });
        return res.status(500).json({ message: "Request failed" });
    });
    return app;
}
async function start() {
    const config = configuration();
    let app;
    try { app = createApp(config); }
    catch { throw new StartupFailure("application initialization failed; verify installed dependencies and route configuration"); }
    // A free hosted service and remote database can be cold at the same time.
    // Keep startup bounded, but allow the driver to discover a cold DB; never
    // bind a public port or answer ready before the connection succeeds.
    console.log("College API starting: waiting for database readiness (up to three 5-second attempts)");
    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            // Preserve the short *runtime* server-selection bound: using a long
            // driver timeout for cold-start grace also lengthens outage responses.
            await mongoose.connect(config.uri, { serverSelectionTimeoutMS: 5000, connectTimeoutMS: 3000, socketTimeoutMS: 5000, heartbeatFrequencyMS: 2000 });
            break;
        } catch (err) {
            if (err?.code === 18 || err?.cause?.code === 18)
                throw new StartupFailure("database authentication rejected; check database user permissions and configured credentials");
            if (err?.name === "MongoParseError")
                throw new StartupFailure("database URI was rejected; check MONGO_URL format");
            if (attempt === 3)
                throw new StartupFailure("database connection failed; check Atlas network access, cluster availability, credentials and DNS");
            await mongoose.disconnect().catch(() => {});
            await new Promise(resolve => setTimeout(resolve, 200));
        }
    }
    const server = app.listen(config.port, config.host, () => console.log("College API ready"));
    server.requestTimeout = 30000;
    server.headersTimeout = 10000;
    let stopping = false;
    const shutdown = () => {
        if (stopping) return;
        stopping = true;
        const timeout = setTimeout(() => process.exit(1), 10000);
        timeout.unref();
        server.close(async () => {
            try { await mongoose.disconnect(); clearTimeout(timeout); process.exit(0); }
            catch { process.exit(1); }
        });
    };
    process.once("SIGTERM", shutdown);
    process.once("SIGINT", shutdown);
    server.on("error", async () => { console.error("College API listen failed"); await mongoose.disconnect().catch(() => {}); process.exit(1); });
}
if (require.main === module) {
    start().catch(async (err) => {
        const reason = err instanceof StartupFailure ? err.message : "unexpected startup failure; check service configuration";
        console.error("College API startup failed: " + reason);
        await mongoose.disconnect().catch(() => {});
        process.exit(1);
    });
}
module.exports = { configuration, createApp };
