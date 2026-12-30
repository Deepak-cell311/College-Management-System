import axios from "axios";
import { adminApiBase } from "./adminApi";
export const MEMBER_KEYS={Student:"CollegeStudentToken",Teacher:"CollegeTeacherToken"};
export function clearMemberSession(role) {
    sessionStorage.removeItem(MEMBER_KEYS[role]);
    localStorage.removeItem(role);
}
function createMemberApi(role) {
    const api=axios.create({baseURL:adminApiBase});
    api.interceptors.request.use(config=>{
        const target=new URL(config.url,adminApiBase+"/");
        if (target.origin!==new URL(adminApiBase).origin) throw new Error("Unexpected member API origin");
        const token=sessionStorage.getItem(MEMBER_KEYS[role]);
        if (token && !target.pathname.endsWith("/"+role+"Login")) config.headers.Authorization="Bearer "+token;
        return config;
    });
    api.interceptors.response.use(response=>response,error=>{
        if (error.response?.status===401 && !error.config?.url?.endsWith("/"+role+"Login")) {
            clearMemberSession(role);
            window.location.assign("/"+role.toLowerCase()+"Login");
        }
        return Promise.reject(error);
    });
    return api;
}
export const studentApi=createMemberApi("Student");
export const teacherApi=createMemberApi("Teacher");
