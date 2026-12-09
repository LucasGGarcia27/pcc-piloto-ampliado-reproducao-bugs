import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash, randomUUID} from 'node:crypto';
export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const hash=x=>createHash('sha256').update(x).digest('hex');
export const readJSON=async p=>JSON.parse(await fs.readFile(p,'utf8'));
export async function writeNew(p,data){await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,typeof data==='string'?data:JSON.stringify(data,null,2)+'\n',{flag:'wx'});}
export const protocol=()=>readJSON(path.join(ROOT,'config/protocol.json'));
export function unique(prefix){return `${prefix}-${new Date().toISOString().replace(/[:.]/g,'-')}-${randomUUID().slice(0,8)}`;}
export async function append(p,data){await fs.appendFile(p,JSON.stringify(data)+'\n');}
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export function sanitize(value,key=''){
  if(/password|authorization|cookie|token|secret|credential|email|api[_-]?key/i.test(key))return '[REDACTED]';
  if(Array.isArray(value))return value.map(x=>sanitize(x));
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,sanitize(v,k)]));
  if(typeof value==='string')return value.replace(/Bearer\s+\S+/gi,'Bearer [REDACTED]').replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,'[JWT]').replace(/[A-Z]:\\Users\\[^\\\s]+/gi,'[USER_HOME]').replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g,'[EMAIL]').slice(0,12000);
  return value;
}
export function plan(p){
  const rows=[];
  for(const c of p.cases)for(let r=1;r<=p.repetitions;r++){
    // Sort by SHA-256 random keys. Deterministic across JS versions; ties by configuration ID.
    const order=Object.keys(p.configurations).sort((a,b)=>hash(`${p.seed}|${c.id}|${r}|${a}`).localeCompare(hash(`${p.seed}|${c.id}|${r}|${b}`))||a.localeCompare(b));
    for(const [i,config] of order.entries())rows.push({cell_id:`${p.version}-${c.id}-r${r}-${config}`,case_id:c.id,repetition:r,configuration:config,position:i+1,seed:p.seed});
  }
  return rows;
}
export function packet(p,c,config,records){
  if(!Object.hasOwn(p.configurations,config))throw Error('Unknown configuration');
  return {report:c.report,categories:p.configurations[config].map(category=>({category,records:sanitize(records[category])}))};
}
export async function acquireLock(file){const handle=await fs.open(file,'wx');await handle.writeFile(JSON.stringify({pid:process.pid,created:new Date().toISOString()}));return async()=>{await handle.close();await fs.unlink(file);};}
export const actionSchema={type:'object',additionalProperties:false,required:['type','target','value','reason'],properties:{type:{type:'string',enum:['click','dblclick','fill','press','upload','reload','wait','finish']},target:{type:'string'},value:{type:'string'},reason:{type:'string'}}};
export function validateAction(a){
  if(!a||Object.keys(a).sort().join()!=='reason,target,type,value'||!Object.values(a).every(x=>typeof x==='string'))throw Error('Invalid action schema');
  if(!actionSchema.properties.type.enum.includes(a.type)||a.value.length>1000||a.reason.length>1500)throw Error('Invalid action bounds');
  if(a.type==='press'&&!['Enter','Escape','Tab','Backspace','Delete','ArrowDown','ArrowUp','Control+A'].includes(a.value))throw Error('Key not allowed');
  if(a.type==='upload'&&!['exemplo.ps1','controle.txt'].includes(a.value))throw Error('File not allowed');
  return a;
}
