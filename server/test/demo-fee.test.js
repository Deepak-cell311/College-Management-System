const {test}=require("node:test");
const assert=require("node:assert/strict");
const {quoteFor}=require("../controllers/StudentController/demo-fee-controller");
const member={id:"000000000000000000000001",classId:"000000000000000000000002"};
const row=(id,heads,semester1)=>({_id:id,heads,semester1});
test("fee quote sums integer paise, accepts zero and binds student/class/semester",()=>{
    const rows=[row("a","Tuition",10.23),row("b","Library",0.01),row("c","Lab",0)];
    const quote=quoteFor(rows,member,1);
    assert.equal(quote.amountMinor,1024);assert.equal(quote.currency,"INR");
    assert.notEqual(quote.quote,quoteFor(rows,{...member,id:"other"},1).quote);
    assert.notEqual(quote.quote,quoteFor(rows,{...member,classId:"other"},1).quote);
    assert.notEqual(quote.quote,quoteFor([...rows,row("d","Extra",0)],member,1).quote);
});
test("missing, invalid, duplicate, overflowing or overlarge fee schedules fail closed",()=>{
    for(const rows of [[],[row("a","Tuition",-1)],[row("a","Tuition",0.001)],[row("a","Tuition",Infinity)],
        [row("a","Tuition","10")],[row("a","Tuition",undefined)],[row("a","",10)],
        [row("a","Tuition",1),row("b"," tuition ",2)],[row("a","Tuition",1000000),row("b","Other",1)],
        Array.from({length:51},(_,i)=>row(String(i),"fee"+i,1))]){
        assert.equal(quoteFor(rows,member,1),null);
    }
});
