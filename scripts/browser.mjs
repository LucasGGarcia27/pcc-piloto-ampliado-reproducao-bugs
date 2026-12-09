import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {ROOT,sanitize,sleep,validateAction} from './core.mjs';
import {ORIGINAL} from './runtime.mjs';
// Read-only reuse of pinned original runtime. All profiles/logs go to the NEW study.
const require=createRequire(path.join(ORIGINAL,'package.json'));
export async function launch(){
  process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(ORIGINAL,'.cache/browsers');
  process.env.TEMP=process.env.TMP=path.join(ROOT,'.cache/browser-tmp');
  await fs.mkdir(process.env.TEMP,{recursive:true});
  return require('playwright').chromium.launch({headless:true});
}
export async function newContext(browser,p,origin){
  const context=await browser.newContext(p.browser);
  const initial=await context.storageState();if(initial.cookies.length||initial.origins.length)throw Error('Browser state is not empty');
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort('blockedbyclient'));
  const page=await context.newPage();page.setDefaultTimeout(p.limits.action_ms);
  page.on('popup',p=>p.close().catch(()=>{}));
  return {context,page};
}
export function capture(page){
  const start=performance.now(), A=[],B=[],C=[],pending=new Set(),requests=new Map();let actionId=0;
  const ms=()=>Math.round(performance.now()-start);
  page.on('request',req=>{
    if(!['fetch','xhr'].includes(req.resourceType()))return;
    const url=new URL(req.url());
    if(/AuthService|IdentityProvider|UserService\/CreateUser/.test(url.pathname))return;
    let body;try{body=req.postDataJSON();}catch{body=null;}
    const rec={order:B.length+1,action_id:actionId,t_ms:ms(),provenance:'captured:playwright.request/response',method:req.method(),endpoint:url.pathname,query:sanitize(Object.fromEntries(url.searchParams)),request_json:sanitize(body),status:null,body_state:'pending'};
    B.push(rec);requests.set(req,rec);
  });
  page.on('response',res=>{
    const rec=requests.get(res.request());if(!rec)return;
    rec.status=res.status();rec.response_headers_t_ms=ms();
    const task=(async()=>{try{if(res.headers()['content-type']?.includes('json')){rec.response_json=sanitize(await res.json());rec.body_state='parsed';}else rec.body_state='non_json';}catch{rec.body_state='unavailable';rec.body_unavailable=true;}finally{rec.response_t_ms=ms();}})();
    pending.add(task);task.finally(()=>pending.delete(task));
  });
  page.on('requestfailed',req=>{const rec=requests.get(req);if(rec){rec.failure=req.failure()?.errorText;rec.body_state='failed';}});
  page.on('console',m=>C.push({order:C.length+1,t_ms:ms(),provenance:'captured:playwright.console',type:'console',level:m.type(),message:sanitize(m.text()),location:sanitize(m.location())}));
  page.on('pageerror',e=>C.push({order:C.length+1,t_ms:ms(),provenance:'captured:playwright.pageerror',type:'javascript_exception',message:sanitize(e.message),stack:sanitize(e.stack)}));
  for(const type of ['load','domcontentloaded'])page.on(type,()=>C.push({order:C.length+1,t_ms:ms(),provenance:'captured:playwright.lifecycle',type:'lifecycle',name:type}));
  return {A,B,C,ms,boundary(){return {last_business_order:B.length,pending_search_orders:B.filter(r=>r.endpoint.endsWith('/ListMemos')&&r.body_state==='pending').map(r=>r.order)};},async flush(){await Promise.allSettled([...pending]);return {A,B,C};},async action(type,target,value,fn){const rec={order:A.length+1,t_ms:ms(),provenance:'captured:broker',target_provenance:'label_supplied_by_action_caller',type,target,value};actionId=rec.order;A.push(rec);try{await fn();rec.executed=true;}catch(e){rec.executed=false;rec.error=sanitize(e.message);throw e;}finally{rec.end_ms=ms();}}};
}
export async function observe(page){
  const targets=new Map(),elements=[];
  for(const h of await page.locator('input,textarea,button,a,[role="menuitem"],[role="combobox"],[contenteditable="true"]').elementHandles()){
    const visible=await h.isVisible();const type=await h.getAttribute('type');
    if(!visible&&type!=='file'){await h.dispose();continue;}
    if(type==='password'){await h.dispose();continue;}
    const info=await h.evaluate(e=>({tag:e.tagName.toLowerCase(),type:e.getAttribute('type')||'',name:e.getAttribute('aria-label')||e.getAttribute('title')||e.getAttribute('placeholder')||e.textContent?.trim()||e.querySelector('svg')?.getAttribute('class')||'',value:'value'in e?e.value:'',disabled:!!e.disabled}));
    const id=String(elements.length+1);targets.set(id,h);elements.push({id,...info});
  }
  return {public:sanitize({text:(await page.locator('body').innerText()).slice(0,14000),elements,files:['exemplo.ps1','controle.txt']}),targets,async dispose(){await Promise.allSettled([...targets.values()].map(h=>h.dispose()));}};
}
export async function act(page,observation,input){
  const a=validateAction(input);
  if(a.type==='finish')return;
  if(a.type==='reload'){await page.reload();return;}
  if(a.type==='wait'){await sleep(500);return;}
  const target=observation.targets.get(a.target);if(!target)throw Error('Target not in current observation');
  if(a.type==='upload'){if(await target.getAttribute('type')!=='file')throw Error('Not a file control');await target.setInputFiles(path.join(ROOT,'fixtures',a.value));return;}
  if(!await target.isVisible())throw Error('Target no longer visible');
  if(a.type==='click'||a.type==='dblclick'){
    const href=await target.getAttribute('href');
    if(href&&new URL(href,page.url()).origin!==new URL(page.url()).origin)throw Error('External navigation denied');
    await target[a.type]();
  }else await target[a.type](a.value);
}
