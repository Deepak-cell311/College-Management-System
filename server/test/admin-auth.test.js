const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const Admin = require("../models/AdminModel/adminSchema");
const Student = require("../models/StudentModel/studentSchema");
const app = express();
app.use(express.json());
const ID = "aaaaaaaaaaaaaaaaaaaaaaaa";
const OTHER = "bbbbbbbbbbbbbbbbbbbbbbbb";
const SECRET = "fictional-test-secret-do-not-use-in-production";
process.env.JWT_SECRET = SECRET;
let admin, server, base, token, deletions = 0;
const original = {};
function patch(model, method, fn) {
  original[model.modelName + method] = [model, method, model[method]];
  model[method] = fn;
}
app.use("/Admin", require("../routes/AdminRoute/adminRoute"));
app.use("/Notice", require("../routes/AdminRoute/noticeRoute"));
app.use("/Sclass", require("../routes/StudentRoute/sclassRoute"));
app.use("/Student", require("../routes/StudentRoute/studentRoute"));
app.use("/Teacher", require("../routes/TeacherRoute/teacherRoute"));
app.use("/Subject", require("../routes/TeacherRoute/subjectRoute"));
before(async () => {
    admin = { _id: ID, email: "demo@example.invalid", name: "Demo Admin", password: await bcrypt.hash("fictional-password", 4) };
    patch(Admin, "findOne", async ({email}) => email === admin.email ? {...admin} : null);
    patch(Admin, "findById", id => {
        const query = Promise.resolve(id === ID ? {...admin} : null);
        query.select = () => Promise.resolve(id === ID ? {_id: ID,password:admin.password} : null);
        return query;
    });
    patch(Admin, "findByIdAndUpdate", async (id, update) => {
        if (id !== ID) return null;
        Object.assign(admin, update.$set);
        return {...admin};
    });
    patch(Student, "deleteMany", async () => { deletions++; return {deletedCount:1}; });
    await new Promise(resolve => { server = app.listen(0, "127.0.0.1", resolve); });
    base = "http://127.0.0.1:" + server.address().port;
});
after(async () => {
    for (const [model, method, value] of Object.values(original)) model[method] = value;
    await new Promise(resolve => server.close(resolve));
});
async function request(path, method = "GET", body, bearer) {
    const headers = {};
    if (body !== undefined) headers["content-type"] = "application/json";
    if (bearer) headers.authorization = bearer;
    const response = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
}
test("login checks scalar credential input before Mongo lookup", async () => {
    assert.equal((await request("/Admin/AdminLogin","POST",{email:{$ne:""},password:"x"})).status,400);
});
test("unknown email and wrong password produce the same 401", async () => {
    for (const email of ["missing@example.invalid","demo@example.invalid"]) {
        const result = await request("/Admin/AdminLogin","POST",{email,password:"wrong"});
        assert.deepEqual(result,{status:401,body:{message:"Invalid credentials"}});
    }
});
test("real bcrypt-backed login returns one-hour signed identity and no password", async () => {
    const result = await request("/Admin/AdminLogin","POST",{email:admin.email,password:"fictional-password"});
    assert.equal(result.status,200);
    assert.equal(result.body.admin.password,undefined);
    token=result.body.token;
    const claims=jwt.verify(token,SECRET,{algorithms:["HS256"]});
    assert.equal(claims.sub, ID); assert.equal(claims.role,"admin"); assert.equal(claims.exp-claims.iat,3600);
});
test("admin profile denies no token, bad schemes, wrong signatures and expired tokens", async () => {
    for (const bearer of [undefined,"Basic "+token,"Bearer broken","Bearer "+jwt.sign({sub:ID,role:"admin"}, "wrong", {expiresIn:"1h"}),"Bearer "+jwt.sign({sub:ID,role:"admin"},SECRET,{expiresIn:-1})]) {
        assert.equal((await request("/Admin/Admin/"+ID,"GET",undefined,bearer)).status,401);
    }
});
test("admin profile rejects absent expiration, missing identity, deleted account and wrong role", async () => {
    for (const [claims,options,status] of [
        [{sub:ID,role:"admin"},{},401],
        [{role:"admin"},{expiresIn:"1h"},401],
        [{sub:OTHER,role:"admin"},{expiresIn:"1h"},401],
        [{sub:ID,role:"student"},{expiresIn:"1h"},403]
    ]) assert.equal((await request("/Admin/Admin/"+ID,"GET",undefined,"Bearer "+jwt.sign(claims,SECRET,options))).status,status);
});
test("admin may read only own profile and response omits password", async () => {
    assert.equal((await request("/Admin/Admin/"+OTHER,"GET",undefined,"Bearer "+token)).status,403);
    const result=await request("/Admin/Admin/"+ID,"GET",undefined,"Bearer "+token);
    assert.equal(result.status,200);assert.equal(result.body.password,undefined);
});
test("profile update only permits name, prevents cross-account change or role/password tampering", async () => {
    assert.equal((await request("/Admin/Admin/"+OTHER,"PUT",{name:"Changed"},"Bearer "+token)).status,403);
    assert.equal((await request("/Admin/Admin/"+ID,"PUT",{name:"Changed",role:"Admin",password:"x"},"Bearer "+token)).status,400);
    const result = await request("/Admin/Admin/"+ID,"PUT",{name:"  New Demo  "},"Bearer "+token);
    assert.equal(result.status,200);assert.equal(result.body.name,"New Demo");assert.equal(result.body.password,undefined);
});
test("upload and account deletion reject cross-account requests before side effects", async () => {
    assert.equal((await request("/Admin/Admin/profileImage","POST",{adminId:OTHER},"Bearer "+token)).status,403);
    assert.equal((await request("/Admin/Admin/"+OTHER,"DELETE",undefined,"Bearer "+token)).status,403);
    assert.equal((await request("/Admin/Admin/profileImage","POST",{adminId:ID},"Bearer "+token)).status,400);
});
test("all destructive paths reject unauthenticated and non-admin requests", async () => {
    const paths = [
      ["/Notice/Notices","DELETE"],["/Notice/Notice/"+ID,"DELETE"],
      ["/Sclass/Sclasses","DELETE"],["/Sclass/Sclass/"+ID,"DELETE"],
      ["/Student/Students","DELETE"],["/Student/StudentsClass/"+ID,"DELETE"],["/Student/Student/"+ID,"DELETE"],
      ["/Student/RemoveAllStudentsSubAtten/"+ID,"PUT"],["/Student/RemoveAllStudentsAtten","PUT"],
      ["/Student/RemoveStudentSubAtten/"+ID,"PUT"],["/Student/RemoveStudentAtten/"+ID,"PUT"],
      ["/Teacher/Teachers","DELETE"],["/Teacher/TeachersClass/"+ID,"DELETE"],["/Teacher/Teacher/"+ID,"DELETE"],
      ["/Subject/Subject/"+ID,"DELETE"],["/Subject/SubjectsClass/"+ID,"DELETE"]
    ];
    const wrongRole="Bearer "+jwt.sign({sub:ID,role:"student"},SECRET,{expiresIn:"1h"});
    for (const [path,method] of paths) {
       assert.equal((await request(path,method)).status,401,path);
       assert.equal((await request(path,method,undefined,wrongRole)).status,403,path);
    }
    assert.equal(deletions,0);
});
test("authorized deletion reaches the real student deletion controller", async () => {
    const result=await request("/Student/Students","DELETE",undefined,"Bearer "+token);
    assert.deepEqual(result,{status:200,body:{deletedCount:1}});
    assert.equal(deletions,1);
});
test("missing or weak signing configuration fails closed", async () => {
    process.env.JWT_SECRET="weak";
    try {
        assert.equal((await request("/Admin/Admin/"+ID,"GET",undefined,"Bearer "+token)).status,503);
        assert.equal((await request("/Admin/AdminLogin","POST",{email:admin.email,password:"fictional-password"})).status,503);
    } finally {process.env.JWT_SECRET=SECRET}
});
