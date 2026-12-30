import { publicApiOrigin } from "../config/public-api-origin.mjs";

test("public API configuration accepts explicit HTTPS origin and local loopback",()=>{
    expect(publicApiOrigin({VITE_API_URL:"https://qa.example.invalid/",REACT_APP_API_URL:"http://localhost:5000"})).toBe("https://qa.example.invalid");
    expect(publicApiOrigin({REACT_APP_API_URL:"http://127.0.0.1:5000"})).toBe("http://127.0.0.1:5000");
    expect(publicApiOrigin({})).toBe("https://college-management-system-s6xa.onrender.com");
});
test("public API configuration refuses credential-bearing, path or non-loopback plaintext URLs",()=>{
    for(const value of ["http://example.invalid","https://user:password@example.invalid","https://qa.example.invalid/route","https://qa.example.invalid/?query=1","https://qa.example.invalid/#fragment","javascript:alert(1)"]){
        expect(()=>publicApiOrigin({VITE_API_URL:value})).toThrow();
    }
});
