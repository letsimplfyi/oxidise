// Local experiments only. PACK_DIR contains staged upstream files; no network origins allowed.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(process.env.PACK_DIR);
const server=http.createServer(async(req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname;
  const policy="default-src 'none'; script-src 'self'"+(name.startsWith('/strict')?"":" 'wasm-unsafe-eval'")+"; connect-src 'self'";
  try{const path=resolve(root,'.'+name);if(!path.startsWith(root+'/') && path!==root)throw Error();
    const page=['/','/strict'].includes(name), body=page?'<script src="/shared.js"></script>':await readFile(path);
    res.writeHead(200,{'Content-Type':page?'text/html':extname(name)==='.js'?'text/javascript':'application/octet-stream','Content-Security-Policy':policy,'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'});res.end(body);
  }catch{res.writeHead(404);res.end()}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
try{
  const p=await browser.newPage();console.log('Chromium',browser.version());await p.goto(base+'/strict');
  const cdp=await browser.newBrowserCDPSession();async function memory(){const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');const peaks=await Promise.all(processInfo.filter(p=>p.type==='renderer').map(async p=>Number((await readFile(`/proc/${p.id}/status`,'utf8')).match(/VmHWM:\s+(\d+)/)[1])));return Math.max(...peaks)}
  // Run via external script element for a genuine page-context CSP test (DevTools eval can bypass CSP).
  const probe=`globalThis.probe=async()=>{try{const bytes=Uint8Array.from([0,97,115,109,1,0,0,0,1,5,1,96,0,1,127,3,2,1,0,5,3,1,0,1,7,8,1,4,114,101,97,100,0,0,10,9,1,7,0,65,0,40,2,0,11]);const {instance}=await WebAssembly.instantiate(bytes);document.title='i32.load(0): '+instance.exports.read()}catch(e){document.title=e.name+': '+e.message}};probe()`;
  await p.route('**/probe.js',route=>route.fulfill({body:probe,contentType:'text/javascript'}));
  for(const path of ['/strict','/']){await p.goto(base+path);await p.addScriptTag({url:base+'/probe.js'});await p.locator('title').waitFor({state:'attached'});console.log(path,await p.title())}
  const result=await p.evaluate(async()=>{
    let output='';const start=performance.now();const buf=async file=>(await fetch(file)).arrayBuffer();
    const api=new API({readBuffer:buf,compileStreaming:async f=>WebAssembly.compile(await buf(f)),hostWrite:s=>output+=s});await api.ready;const ready=performance.now();
    await api.getModule('clang');await api.getModule('lld');const loaded=performance.now();
    api.memfs.addFile('hello.c','#include <stdio.h>\nint main(void){puts("hello");}');
    await api.run(await api.getModule('clang'),'clang','-cc1','-emit-obj',...api.clangCommonArgs,'-O2','-o','hello.o','-x','c','hello.c');const compiled=performance.now();
    await api.link('hello.o','hello.wasm');const linked=performance.now();await api.run(await WebAssembly.compile(api.memfs.getFileContents('hello.wasm')),'hello.wasm');
    return {memfsAndSysrootMs:ready-start,coldReadyMs:loaded-start,compileMs:compiled-loaded,linkMs:linked-compiled,runMs:performance.now()-linked,output};
  });console.log('C',result,'renderer peak KiB',await memory());
  console.log('Rust',await p.evaluate(async()=>{
    const start=performance.now();const {createWasiEnvironment}=await import('/wasi.js');const manifest=await(await fetch('/pack/manifest.json')).json();const buf=async f=>(await fetch('/pack/'+f)).arrayBuffer();
    const mod=await WebAssembly.compile(await buf('bin/rustc.wasm'));const files=new Map();for(const f of manifest.files.filter(f=>f.path.startsWith('lib/rustlib/x86_64-unknown-linux-gnu/lib/')))files.set(f.path,await buf(f.path));
    const out={coldReadyMs:performance.now()-start,tests:[]};for(const source of ['fn main(){println!("hello");}','fn main(){let s=String::from("hi");let _t=s;println!("{}",s);}']){
      const t=performance.now();const env=createWasiEnvironment({source,filename:'lesson.rs',sysrootFiles:files,args:['rustc','/lesson.rs','--sysroot','/sysroot','--target','x86_64-unknown-linux-gnu','--emit=obj','-o','/hello.o','-Cpanic=abort','-Ccodegen-units=1'],env:[]});let error;
      try{const instance=await WebAssembly.instantiate(mod,env.imports);env.setInstanceExports(instance.exports);env.wasi.start(instance)}catch(e){error=String(e)}out.tests.push({source,ms:performance.now()-t,objectBytes:env.outputFiles().get('hello.o')?.length,stdout:env.stdout(),stderr:env.stderr(),error});
    }return out;
  }),'renderer peak KiB',await memory());
}finally{await browser.close();server.close()}
