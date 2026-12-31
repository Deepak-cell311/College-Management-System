// Runs the real entrypoint against a disposable locally spawned MongoDB.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const net=require("node:net");
const os=require("node:os");
const path=require("node:path");
const fs=require("node:fs/promises");
const crypto=require("node:crypto");
const exe=process.env.COLLEGE_QA_MONGOD;
if(process.env.COLLEGE_DISPOSABLE_TEST!=="yes" || !exe) throw new Error("Disposable mongod path required");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function port(){
    const s=net.createServer();
    await new Promise(resolve=>s.listen(0,"127.0.0.1",resolve));
    const p=s.address().port;
    await new Promise(resolve=>s.close(resolve));return p;
}
async function waitFor(fn,ms=20000){
    const end=Date.now()+ms;
    while(Date.now()<end){try{if(await fn())return;}catch{} await sleep(250);}
    throw new Error("Timed out waiting for expected state");
}
function child(command,args,env){
    const proc=spawn(command,args,{env,stdio:["ignore","pipe","pipe"]});
    let out="";
    for(const stream of [proc.stdout,proc.stderr]) stream.on("data",data=>{if(out.length<100000)out+=data.toString();});
    const exited=once(proc,"exit");
    return {proc,exited,output:()=>out};
}
async function stop(c,signal="SIGTERM"){
    if(!c)return;
    if(c.proc.exitCode===null && c.proc.signalCode===null)c.proc.kill(signal);
    const timeout=setTimeout(()=>c.proc.kill("SIGKILL"),15000);timeout.unref();
    try{return await c.exited;}finally{clearTimeout(timeout);}
}
test("real production entrypoint fail-closed startup, readiness, recovery and graceful shutdown",{timeout:90000},async()=>{
    const directory=await fs.mkdtemp(path.join(os.tmpdir(),"college-startup-"));
    const dbPort=await port(), apiPort=await port();
    const env={...process.env,HOST:"127.0.0.1",PORT:String(apiPort),NODE_ENV:"production",MONGO_URL:"mongodb://127.0.0.1:"+dbPort+"/college_qa_"+crypto.randomBytes(8).toString("hex"),JWT_SECRET:crypto.randomBytes(40).toString("hex"),FRONTEND_ORIGINS:"https://qa.example.invalid"};
    const base="http://127.0.0.1:"+apiPort;
    const status=async p=>(await fetch(base+p,{signal:AbortSignal.timeout(12000)})).status;
    const connect=()=>new Promise(resolve=>{const s=net.createConnection(dbPort,"127.0.0.1");s.once("connect",()=>{s.destroy();resolve(true);});s.once("error",()=>resolve(false));});
    const startMongo=()=>child(exe,["--dbpath",directory,"--bind_ip","127.0.0.1","--port",String(dbPort),"--nounixsocket","--setParameter","diagnosticDataCollectionEnabled=false"],process.env);
    const startApi=overrides=>child(process.execPath,[path.join(__dirname,"../index.js")],{...env,...overrides});
    let mongo,api,bad;
    try{
        bad=startApi({JWT_SECRET:"x"});
        assert.deepEqual(await bad.exited,[1,null]);assert.match(bad.output(),/startup failed/);
        await assert.rejects(()=>status("/livez"));
        bad=startApi({});
        assert.deepEqual(await bad.exited,[1,null]);assert.match(bad.output(),/startup failed/);
        assert.ok(!bad.output().includes(env.MONGO_URL));
        await assert.rejects(()=>status("/livez"));
        mongo=startMongo();await waitFor(connect);
        api=startApi({});await waitFor(async()=>await status("/healthz")===200);
        assert.equal(await status("/"),200);assert.equal(await status("/livez"),200);
        assert.equal(await status("/Fees/demo"),401);
        await stop(mongo);mongo=null;
        await waitFor(async()=>await status("/healthz")===503);
        assert.equal(await status("/"),503);
        assert.equal(await status("/livez"),200);
        await waitFor(async()=>await status("/Fees/demo")===503);
        mongo=startMongo();await waitFor(connect);
        await waitFor(async()=>await status("/healthz")===200);
        assert.equal(await status("/Fees/demo"),401);
        assert.deepEqual(await stop(api),[0,null]);api=null;
        await assert.rejects(()=>status("/livez"));
    }finally{
        await stop(bad);await stop(api);await stop(mongo);
        await fs.rm(directory,{recursive:true,force:true});
    }
});
