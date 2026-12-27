jest.mock("axios", () => jest.requireActual("../node_modules/axios/dist/browser/axios.cjs"));
import { adminApi, adminApiBase, ADMIN_TOKEN_KEY, clearAdminSession } from "./adminApi";

afterEach(() => clearAdminSession());
test("bearer included on same-origin admin request, not login", async () => {
    sessionStorage.setItem(ADMIN_TOKEN_KEY,"fictional-test-token");
    const adapter = async config => ({data: config.headers.Authorization, status:200, statusText:"OK", headers:{}, config});
    expect((await adminApi.delete("/Student/Students", {adapter})).data).toBe("Bearer fictional-test-token");
    expect((await adminApi.post("/Admin/AdminLogin", {}, {adapter})).data).toBeUndefined();
});
test("admin token never forwarded to different origin", async () => {
    sessionStorage.setItem(ADMIN_TOKEN_KEY,"fictional-test-token");
    const adapter = jest.fn();
    await expect(adminApi.get("https://example.invalid/data",{adapter})).rejects.toThrow("Unexpected admin API origin");
    expect(adapter).not.toHaveBeenCalled();
});
test("logout removes token and profile, no bearer after logout", async () => {
    sessionStorage.setItem(ADMIN_TOKEN_KEY,"fictional-test-token");
    localStorage.setItem("Admin","{}");
    clearAdminSession();
    expect(sessionStorage.getItem(ADMIN_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem("Admin")).toBeNull();
    const adapter = async config => ({data: config.headers.Authorization, status:200, statusText:"OK", headers:{}, config});
    expect((await adminApi.get("/Admin/Admin/example",{adapter})).data).toBeUndefined();
    expect(new URL(adminApiBase).protocol).toMatch(/^https?:$/);
});
