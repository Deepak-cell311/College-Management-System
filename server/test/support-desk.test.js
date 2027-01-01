const {test}=require("node:test");
const assert=require("node:assert/strict");
const crypto=require("node:crypto");
const {validation,resolveInput}=require("../controllers/StudentController/support-desk-controller");
test("support request input permits only bounded category, subject, detail and client request reference",()=>{
    const input={id:crypto.randomUUID(),category:"Academics",subject:"  Fictional schedule  ",detail:"Need details about the fictional class."};
    assert.deepEqual(validation(input),{...input,subject:"Fictional schedule"});
    for(const data of [{...input,user:"foreign"},{...input,status:"Resolved"},{...input,id:"bad"},{...input,category:"Unknown"},{...input,subject:"a"},{...input,detail:"a".repeat(1001)},{...input,subject:"a\x00b"}])assert.equal(validation(data),null);
});
test("resolution input must be a bounded explicit response and exact revision",()=>{
    assert.deepEqual(resolveInput({revision:1,resolution:"  Fictional response  "}),{revision:1,resolution:"Fictional response"});
    for(const body of [{revision:0,resolution:"Fictional response"},{revision:"1",resolution:"Fictional response"},{revision:1,resolution:"x"},{revision:1,resolution:"a".repeat(1001)},{revision:1,resolution:"Fictional response",studentId:"foreign"}])assert.equal(resolveInput(body),null);
});
