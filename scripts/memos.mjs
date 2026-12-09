import fs from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {ROOT,sleep,writeNew,sanitize} from './core.mjs';
import {BIN} from './runtime.mjs';
import {listShape} from './rpc-shape.mjs';
export const fixtureMemos=['Блины\nPCC receita de teste','Alpha\nPCC controle ASCII'];
const username='pcc-piloto',password='[REDACTED_TEST_PASSWORD]';
export async function startMemos(p,dir,variant='affected'){
  const app=p.applications.memos,origin=app.origin,port=Number(new URL(origin).port);
  // Fail before launching if the fixed study port is already occupied.
  await new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(port,'127.0.0.1',()=>s.close(resolve));});
  const data=path.join(dir,'backend');await fs.mkdir(data,{recursive:false});
  const executable=path.join(BIN,`memos-${app[variant]}.exe`);
  const child=spawn(executable,['--mode','prod','--addr','127.0.0.1','--port',String(port),'--data',data],{windowsHide:true,cwd:dir,stdio:['ignore','pipe','pipe']});
  let log='',spawnError;child.on('error',e=>{spawnError=e;});
  child.stdout.on('data',d=>{log+=d;});child.stderr.on('data',d=>{log+=d;});
  const stopped=new Promise(resolve=>child.once('close',resolve));
  async function close(){if(child.exitCode===null&&!spawnError){child.kill();await stopped;}await writeNew(path.join(dir,'server.log'),sanitize(log));}
  try{
    let ready=false;
    for(let i=0;i<120;i++){
      if(spawnError)throw spawnError;if(child.exitCode!==null)throw Error('Backend exited: '+sanitize(log));
      try{if((await fetch(origin+'/healthz',{signal:AbortSignal.timeout(1000)})).ok){ready=true;break;}}catch{}
      await sleep(250);
    }
    if(!ready)throw Error('Backend startup timeout');
    const rpc=async(service,method,body,token)=>{
      const response=await fetch(`${origin}/memos.api.v1.${service}/${method}`,{method:'POST',headers:{'Content-Type':'application/json','Connect-Protocol-Version':'1',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(5000)});
      const json=await response.json();if(!response.ok)throw Error('Setup RPC: '+JSON.stringify(sanitize(json)));return json;
    };
    await rpc('UserService','CreateUser',{user:{username,password,role:'USER'}});
    const login=await rpc('AuthService','SignIn',{passwordCredentials:{username,password}});
    if(!login.accessToken)throw Error('Missing setup token');
    for(const content of fixtureMemos)await rpc('MemoService','CreateMemo',{memo:{content,visibility:'PRIVATE'}},login.accessToken);
    const memos=await rpc('MemoService','ListMemos',{},login.accessToken);
    if(!listShape(memos,'memos').ok||memos.memos?.length!==2||!fixtureMemos.every(c=>memos.memos.some(m=>m.content===c)))throw Error('Reset invariant failed');
    const attachments=await rpc('AttachmentService','ListAttachments',{},login.accessToken);
    const parsedAttachments=listShape(attachments,'attachments');if(!parsedAttachments.ok||parsedAttachments.items.length)throw Error('Initial attachments not empty or unavailable');
    await writeNew(path.join(dir,'reset.json'),{new_database:true,application_commit:app[variant],memos:memos.memos.map(m=>({name:m.name,content:m.content})),initial_attachments:0,expected_contents:fixtureMemos,verified:true});
    const fixture=memos.memos.find(m=>m.content===fixtureMemos[0]);
    return {origin,close,fixture:{name:fixture.name,content:fixture.content},async listMemos(){return rpc('MemoService','ListMemos',{},login.accessToken);},async listAttachments(){return rpc('AttachmentService','ListAttachments',{},login.accessToken);}};
  }catch(e){await close();throw e;}
}
export async function loginPage(page,origin){
  await page.goto(origin+'/auth');
  await page.getByPlaceholder('Username',{exact:true}).fill(username);
  await page.getByPlaceholder('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.getByText('PCC receita de teste',{exact:false}).waitFor();
}
export async function privateState(page,server,monitor){
  const dom=async()=>({url:page.url(),text:await page.locator('body').innerText(),inputs:await page.locator('input,textarea').evaluateAll(es=>es.filter(e=>e.type!=='password').map(e=>({type:e.type,placeholder:e.placeholder,value:e.value})))});
  const snapshot_start_ms=monitor.ms(),first=await dom(),boundary_start=monitor.boundary();
  const [memos,attachments]=await Promise.all([server.listMemos(),server.listAttachments()]);
  const memoList=listShape(memos,'memos'),attachmentList=listShape(attachments,'attachments');
  if(!memoList.ok||!attachmentList.ok)throw Error('Private oracle state unavailable or not interpretable');
  await sleep(60);const second=await dom(),ui_captured_ms=monitor.ms(),boundary_end=monitor.boundary();
  const fixture=memoList.items.find(m=>m.name===server.fixture.name);
  return {...second,snapshot_start_ms,ui_captured_ms,stable:JSON.stringify(first)===JSON.stringify(second),boundary_start,boundary_end,fixture:{...server.fixture,present:!!fixture,unchanged:fixture?.content===server.fixture.content},attachments:{available:true,items:attachmentList.items}};
}
