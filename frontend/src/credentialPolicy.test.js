import {newPasswordValidation} from "./credentialPolicy";
test("new passwords match character and UTF-8 byte boundaries",()=>{
    expect(newPasswordValidation("short")).not.toBe(true);
    expect(newPasswordValidation(" ".repeat(12))).not.toBe(true);
    expect(newPasswordValidation("fictional-long-pass")).toBe(true);
    expect(newPasswordValidation("é".repeat(36))).toBe(true);
    expect(newPasswordValidation("é".repeat(36)+"x")).not.toBe(true);
});
