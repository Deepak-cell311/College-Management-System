import axios from "axios";

export const ADMIN_TOKEN_KEY = "CollegeAdminToken";
export const adminApiBase = (process.env.REACT_APP_API_URL || "https://college-management-system-s6xa.onrender.com").replace(/\/$/, "");
export const clearAdminSession = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem("Admin");
};
export const adminApi = axios.create({ baseURL: adminApiBase });
adminApi.interceptors.request.use(config => {
    // Never forward the token to an unrelated host.
    const target = new URL(config.url, adminApiBase + "/");
    if (target.origin !== new URL(adminApiBase).origin) throw new Error("Unexpected admin API origin");
    const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);
    if (token && target.pathname !== "/Admin/AdminLogin") {
        config.headers.Authorization = "Bearer " + token;
    }
    return config;
});
adminApi.interceptors.response.use(response => response, error => {
    if (error.response?.status === 401 && !error.config?.url?.endsWith("/AdminLogin")) {
        clearAdminSession();
        window.location.assign("/adminLogin");
    }
    return Promise.reject(error);
});
