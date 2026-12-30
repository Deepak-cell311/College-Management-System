jest.mock("axios", () => jest.requireActual("../node_modules/axios/dist/browser/axios.cjs"));
import { studentApi,teacherApi,MEMBER_KEYS,clearMemberSession } from "./memberApi";

const adapter=async config=>({data:config.headers.Authorization,status:200,statusText:"OK",headers:{},config});
afterEach(()=>{ clearMemberSession("Student"); clearMemberSession("Teacher"); });
test("student and teacher requests transmit only their own token and omit login bearer",async()=>{
    sessionStorage.setItem(MEMBER_KEYS.Student,"fictional-student");
    sessionStorage.setItem(MEMBER_KEYS.Teacher,"fictional-teacher");
    expect((await studentApi.get("/Student/Student/id",{adapter})).data).toBe("Bearer fictional-student");
    expect((await teacherApi.get("/Teacher/Teacher/id",{adapter})).data).toBe("Bearer fictional-teacher");
    expect((await studentApi.post("/Student/StudentLogin",{},{adapter})).data).toBeUndefined();
    expect((await teacherApi.post("/Teacher/TeacherLogin",{},{adapter})).data).toBeUndefined();
});
test("member token cannot be sent to a different origin",async()=>{
    sessionStorage.setItem(MEMBER_KEYS.Student,"fictional-student");
    const attempted=jest.fn();
    await expect(studentApi.get("https://example.invalid/records",{adapter:attempted})).rejects.toThrow("Unexpected member API origin");
    expect(attempted).not.toHaveBeenCalled();
});
test("role logout clears token and cached identity only for selected role",async()=>{
    for(const role of ["Student","Teacher"]){sessionStorage.setItem(MEMBER_KEYS[role],"fictional");localStorage.setItem(role,"{}");}
    clearMemberSession("Student");
    expect(sessionStorage.getItem(MEMBER_KEYS.Student)).toBeNull();
    expect(localStorage.getItem("Student")).toBeNull();
    expect(sessionStorage.getItem(MEMBER_KEYS.Teacher)).toBe("fictional");
    expect((await studentApi.get("/Student/Student/id",{adapter})).data).toBeUndefined();
});
