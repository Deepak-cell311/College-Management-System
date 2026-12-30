const { test } = require("node:test");
const assert = require("node:assert/strict");
const {configuration}=require("../index");
const env = { MONGO_URL:"mongodb://127.0.0.1:27029/qa", JWT_SECRET:"x".repeat(40), NODE_ENV:"production" };
test("startup rejects missing database and weak signing configuration",()=>{
    assert.throws(()=>configuration({...env,MONGO_URL:""}),/MONGO_URL/);
    assert.throws(()=>configuration({...env,JWT_SECRET:"weak"}),/JWT_SECRET/);
    assert.throws(()=>configuration({...env,PORT:"abc"}),/PORT/);
});
test("only exact secure configured origins are accepted in production",()=>{
    for(const origin of ["*","https://qa.example.invalid/","https://qa.example.invalid/path","http://localhost:3000","https://user:pass@qa.example.invalid",""]) assert.throws(()=>configuration({...env,FRONTEND_ORIGINS:origin}),/FRONTEND_ORIGINS/);
    assert.deepEqual([...configuration({...env,FRONTEND_ORIGINS:"https://qa.example.invalid, https://other.example.invalid"}).origins],["https://qa.example.invalid","https://other.example.invalid"]);
    assert.ok(configuration({...env,NODE_ENV:"development"}).origins.has("http://127.0.0.1:3000"));
});
