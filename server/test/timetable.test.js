const {test}=require("node:test");
const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
const {validatePlan}=require("../controllers/TeacherController/timetable-controller");

test("personal schedule accepts trimmed valid unique weekly slots",()=>{
    const row={id:randomUUID(),course:"  Study  ",day:"Monday",time:"09:00"};
    assert.deepEqual(validatePlan({revision:0,sessions:[row]}),{revision:0,sessions:[{...row,course:"Study"}]});
});
test("personal schedule rejects malformed, duplicate and oversized plans",()=>{
    const row={id:randomUUID(),course:"Study",day:"Monday",time:"09:00"};
    for(const body of [
        {revision:-1,sessions:[]},{revision:0,sessions:[{...row,day:"Someday"}]},
        {revision:0,sessions:[{...row,course:""}]},{revision:0,sessions:[{...row,time:"9:00"}]},
        {revision:0,sessions:[row,{...row,id:randomUUID()}]},
        {revision:0,sessions:[row,{...row,time:"10:00"}]},
        {revision:0,sessions:Array(51).fill(row)},{revision:0,sessions:[],teacherId:"ignored"}
    ]) assert.equal(validatePlan(body),null);
});
