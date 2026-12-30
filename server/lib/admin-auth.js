const jwt = require("jsonwebtoken");
const {matchesCredential} = require("./credential-security");
const Admin = require("../models/AdminModel/adminSchema");

const validId = (id) => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);

async function requireAdmin(req, res, next) {
    res.set("Cache-Control", "no-store");
    const header = req.get("Authorization") || "";
    const match = /^Bearer ([^\s]+)$/.exec(header);
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) return res.status(503).json({ message: "Authentication unavailable" });
    if (!match) return res.status(401).json({ message: "Admin sign-in required" });
    let claims;
    try {
        claims = jwt.verify(match[1], secret, { algorithms: ["HS256"] });
        if (!claims || !Number.isFinite(claims.exp) || !validId(claims.sub)) throw new Error("Invalid claims");
    } catch {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
    if (claims.role !== "admin") return res.status(403).json({ message: "Admin access required" });
    try {
        const admin = await Admin.findById(claims.sub).select("_id password");
        if (!admin) return res.status(401).json({ message: "Admin account no longer exists" });
        if (!matchesCredential(claims,admin,secret)) return res.status(401).json({message:"Sign-in expired. Sign in again."});
        req.adminId = String(admin._id);
        return next();
    } catch {
        return res.status(503).json({ message: "Authentication unavailable" });
    }
}
function ownAdmin(parameter) {
    return (req, res, next) => {
        const id = parameter(req);
        if (!validId(id)) return res.status(400).json({ message: "Invalid admin ID" });
        if (id.toLowerCase() !== req.adminId.toLowerCase()) return res.status(403).json({ message: "Access denied" });
        return next();
    };
}
module.exports = { requireAdmin, ownAdmin };
