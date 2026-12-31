// Serve built frontend + real API against an explicitly disposable demo DB.
// No production host, credentials or external services are used.
const path=require("node:path");
const crypto=require("node:crypto");
const root=path.join(__dirname,"..");
const mongoose=require(path.join(root,"server/node_modules/mongoose"));
const express=require(path.join(root,"server/node_modules/express"));
const uri=process.env.COLLEGE_DEMO_MONGO;
if(process.env.COLLEGE_DISPOSABLE_TEST!=="yes"||process.env.COLLEGE_DISPOSABLE_DEMO!=="yes"||
    process.env.NODE_ENV==="production"||process.env.RENDER||process.env.VERCEL||
    !/^mongodb:\/\/127\.0\.0\.1:\d+\/college_demo_[a-f0-9]{12,64}$/.test(uri||"")){
    throw Error("Explicitly disposable local demo database required");
}
process.env.JWT_SECRET=crypto.randomBytes(40).toString("hex");
const {createApp}=require(path.join(root,"server/index"));
const prefixes=new Set(["Admin","Student","Teacher","Sclass","Notice","Fees","Complain","Subject","payment","healthz","livez"]);
(async()=>{
    await mongoose.connect(uri);
    const api=createApp({origins:new Set(["http://127.0.0.1:5000"])});
    const app=express(),build=path.join(root,"frontend/build");
    app.use((req,res,next)=>prefixes.has(req.path.split("/")[1])?api(req,res,next):next());
    app.use(express.static(build));
    app.get("*",(_req,res)=>res.sendFile(path.join(build,"index.html")));
    app.listen(5000,"127.0.0.1",()=>console.log("SEEDED_READY"));
})().catch(()=>{console.error("Disposable demo fixture could not start");process.exit(1);});
