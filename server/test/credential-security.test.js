const {test}=require("node:test");
const assert=require("node:assert/strict");
const jwt=require("jsonwebtoken");
const bcrypt=require("bcryptjs");
const {validLoginPassword,validNewPassword,matchesPassword,signIdentity,matchesCredential,createLoginLimiter}=require("../lib/credential-security");

test("bcrypt UTF-8 bounds and stronger new/reset policy preserve short legacy sign-in",()=>{
    assert.equal(validLoginPassword("short"),true);
    assert.equal(validNewPassword("short"),false);
    assert.equal(validNewPassword("é".repeat(36)),true);
    assert.equal(validLoginPassword("é".repeat(36)+"x"),false);
    for(const value of [[],{},""," ".repeat(12),null]) assert.equal(validLoginPassword(value),false);
});
test("credential-bound token is role/account specific, expires and changes with hash",async()=>{
    const secret="fictional-secret-only-not-for-production";
    const account={_id:"a".repeat(24),password:await bcrypt.hash("fictional-qa-pass",4)};
    const token=signIdentity("student",account,secret),claims=jwt.verify(token,secret,{algorithms:["HS256"]});
    assert.equal(claims.exp-claims.iat,3600);
    assert.equal(matchesCredential(claims,account,secret),true);
    assert.equal(matchesCredential({...claims,role:"teacher"},account,secret),false);
    assert.equal(matchesCredential(claims,{...account,_id:"b".repeat(24)},secret),false);
    assert.equal(matchesCredential({...claims,cv:undefined},account,secret),false);
    assert.equal(matchesCredential(claims,{...account,password:await bcrypt.hash("fictional-new-pass",4)},secret),false);
    assert.equal(JSON.stringify(claims).includes(account.password),false);
    assert.equal(await matchesPassword("fictional-qa-pass",account),true);
    assert.equal(await matchesPassword("fictional-qa-pass",null),false);
});
test("global cap bounds identity storage across roles; rejected identity still consumes global budget",()=>{
    let clock=1000;
    const limiter=createLoginLimiter({windowMs:1000,globalLimit:10,identityLimit:2,now:()=>clock});
    for(let i=0;i<6;i++){const a=limiter.begin("admin",["same"]); if(i<2)a.release();else assert.equal(a.release,undefined);}
    for(let i=0;i<4;i++){const a=limiter.begin("student",[String(i)]);a.release();}
    for(let i=0;i<200;i++) assert.equal(limiter.begin("teacher",[String(i)]).release,undefined);
    assert.deepEqual(limiter.snapshot(),{total:10,active:0,identityCount:5});
    clock=2000;limiter.begin("teacher",["new"]).release();
    assert.deepEqual(limiter.snapshot(),{total:1,active:0,identityCount:1});
});
test("bounded concurrent work releases once and survives rollover",()=>{
    let clock=1000;
    const limiter=createLoginLimiter({windowMs:1000,inFlightLimit:2,now:()=>clock});
    const a=limiter.begin("admin",["a"]),b=limiter.begin("student",["b"]);
    assert.equal(limiter.begin("teacher",["c"]).retryAfter,2);
    clock=2000;
    assert.equal(limiter.begin("teacher",["c"]).release,undefined);
    a.release();a.release();
    const c=limiter.begin("teacher",["c"]);assert.equal(limiter.snapshot().active,2);
    b.release();c.release();
    assert.equal(limiter.snapshot().active,0);
});
