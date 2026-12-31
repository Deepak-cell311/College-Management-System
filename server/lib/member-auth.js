const jwt = require("jsonwebtoken");
const {matchesCredential} = require("./credential-security");
const Admin = require("../models/AdminModel/adminSchema");
const Student = require("../models/StudentModel/studentSchema");
const Teacher = require("../models/TeacherModel/teacherSchema");
const models = { admin: Admin, student: Student, teacher: Teacher };
const validId = id => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);
const deny = res => res.status(403).json({message: "Access denied"});

function requireMember(...allowedRoles) {
    return async (req, res, next) => {
        res.set("Cache-Control", "no-store");
        const secret = process.env.JWT_SECRET;
        if (!secret || secret.length < 32) return res.status(503).json({message:"Authentication unavailable"});
        const match = /^Bearer ([^\s]+)$/.exec(req.get("Authorization") || "");
        if (!match) return res.status(401).json({message:"Sign-in required"});
        let claims;
        try {
            claims = jwt.verify(match[1], secret, {algorithms:["HS256"]});
            if (!validId(claims.sub) || !Number.isFinite(claims.exp)) throw new Error("Invalid claims");
        } catch {
            return res.status(401).json({message:"Invalid or expired token"});
        }
        if (!allowedRoles.includes(claims.role)) return deny(res);
        try {
            const account = await models[claims.role].findById(claims.sub).select("_id password sclassName teachSclass teachSubject");
            if (!account) return res.status(401).json({message:"Account no longer exists"});
            if (!matchesCredential(claims,account,secret)) return res.status(401).json({message:"Sign-in expired. Sign in again."});
            req.member = {role:claims.role, id:String(account._id), classId:String(account.sclassName || account.teachSclass || ""), subjectId:String(account.teachSubject || "")};
            return next();
        } catch {
            return res.status(503).json({message:"Authentication unavailable"});
        }
    };
}
function ownOrAdmin(parameter) {
    return (req,res,next) => {
        const id = parameter(req);
        if (!validId(id)) return res.status(400).json({message:"Invalid account ID"});
        if (req.member.role !== "admin" && req.member.id !== id.toLowerCase()) return deny(res);
        next();
    };
}
function classOrAdmin(parameter) {
    return (req,res,next) => {
        const id = parameter(req);
        if (!validId(id)) return res.status(400).json({message:"Invalid class ID"});
        if (req.member.role !== "admin" && req.member.classId !== id.toLowerCase()) return deny(res);
        next();
    };
}
module.exports = {requireMember, ownOrAdmin, classOrAdmin, validId};
