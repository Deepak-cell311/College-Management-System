const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const {createHash, createHmac, randomBytes, timingSafeEqual} = require("node:crypto");

// Match bcrypt's UTF-8 byte boundary without silently truncating credentials.
// Existing short passwords still sign in; new/reset credentials use a stronger minimum.
const validLoginPassword = value => typeof value === "string" && value.trim().length > 0 && Buffer.byteLength(value, "utf8") <= 72;
const validNewPassword = value => validLoginPassword(value) && [...value].length >= 12;

// Equalize the expensive bcrypt work for missing identities. This is not a
// constant-time network authentication guarantee (legacy cost factors may vary).
const dummyHash = bcrypt.hashSync(randomBytes(32).toString("hex"), 10);
async function matchesPassword(password, account) {
    const stored = account && typeof account.password === "string" ? account.password : dummyHash;
    const matches = await bcrypt.compare(password, stored);
    return Boolean(account && typeof account.password === "string" && matches);
}
function credentialStamp(role, id, hash, secret) {
    return createHmac("sha256", secret).update(JSON.stringify(["college-credential-v1",role,String(id),hash])).digest("hex");
}
function signIdentity(role, account, secret) {
    if (typeof account.password !== "string" || !account.password) throw new Error("Credential unavailable");
    return jwt.sign({sub:String(account._id),role,cv:credentialStamp(role,account._id,account.password,secret)},secret,{algorithm:"HS256",expiresIn:"1h"});
}
function matchesCredential(claims, account, secret) {
    if (typeof claims.cv !== "string" || !/^[a-f0-9]{64}$/.test(claims.cv) || typeof account.password !== "string" || !account.password) return false;
    const expected = credentialStamp(claims.role,account._id,account.password,secret);
    return timingSafeEqual(Buffer.from(claims.cv,"hex"),Buffer.from(expected,"hex"));
}

// Shared process-local fixed window across every role. Check global budget
// before adding per-identity state; don't trust proxy/IP/client-supplied headers.
// Admission protects bcrypt work and DB pool, not a distributed abuse guarantee.
function createLoginLimiter({windowMs=120000,globalLimit=120,identityLimit=8,inFlightLimit=4,now=()=>Date.now()}={}) {
    let bucket = null, total=0, active=0;
    const identities = new Map();
    function begin(role, parts) {
        const current=now(), nextBucket=Math.floor(current/windowMs);
        if (bucket!==nextBucket) { bucket=nextBucket; total=0; identities.clear(); }
        const retryAfter=Math.max(1,Math.ceil(((bucket+1)*windowMs-current)/1000));
        if (total>=globalLimit) return {retryAfter};
        if (active>=inFlightLimit) return {retryAfter:2};
        total++;
        const key=createHash("sha256").update(JSON.stringify([role,...parts])).digest("hex");
        const count=identities.get(key)||0;
        if (count>=identityLimit) return {retryAfter};
        identities.set(key,count+1);
        active++;
        let released=false;
        return {release:()=>{if(!released){released=true;active--;}}};
    }
    return {begin, snapshot:()=>({total,active,identityCount:identities.size})};
}
const limiter=createLoginLimiter();
function admitLogin(res, role, parts) {
    const result=limiter.begin(role,parts);
    if (!result.release) {
        res.set("Retry-After",String(result.retryAfter)).status(429).json({message:"Too many sign-in attempts. Try again shortly."});
        return null;
    }
    return result.release;
}
module.exports={validLoginPassword,validNewPassword,matchesPassword,signIdentity,matchesCredential,createLoginLimiter,admitLogin};
