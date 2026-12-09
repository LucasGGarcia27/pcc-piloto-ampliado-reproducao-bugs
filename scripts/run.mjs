import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {ROOT,protocol,readJSON,unique,writeNew,acquireLock} from './core.mjs';
import {PREVIOUS} from './runtime.mjs';
import {verifyFreeze} from './prepare.mjs';
import {stopTree} from './process.mjs';
import {parseEvents} from './model-cli.mjs';
import {preflight} from './preflight.mjs';

export async function priorAttempts(dir,cell){
  const found=[];
  for(const name of await fs.readdir(dir).catch(()=>[])){
    const base=path.join(dir,name);let job;try{job=await readJSON(path.join(base,'job.json'));}catch{continue;}
    if(job.row.cell_id!==cell)continue;
    let result;try{result=await readJSON(path.join(base,'result.json'));}catch{result=null;}
    found.push({name,result});
  }
  return found;
}
export function resumeDecision(prior,retry){
  if(prior.some(x=>x.result?.valid))return 'skip';
  if(prior.length&&!retry)throw Error('Prior invalid/interrupted attempt: inspect evidence and use --retry-invalid explicitly');
  return 'run';
}
export async function recoverResult(job,dir,{forced=false,interrupted=false,totalWall=null}={}){
  const raw=await fs.readFile(path.join(dir,'journal.jsonl'),'utf8').catch(()=>'');
  const lines=[];let corrupt=false;
  for(const line of raw.split('\n').filter(x=>x.trim())){try{lines.push(JSON.parse(line));}catch{corrupt=true;}}
  const ready=lines.find(x=>x.event==='ready'),starts=lines.filter(x=>x.event==='model_started').length,ends=lines.filter(x=>x.event==='model_completed');
  const synthetic=job.mode==='synthetic-watchdog';
  const known=new Map(ends.map(x=>[x.n,{usage:x.usage,raw_usage:x.raw_usage,observed_turns:x.observed_turns??0,completed_turns:x.completed_turns??0,unmeasured_consumption:x.unmeasured_consumption}]));
  for(const name of (await fs.readdir(dir)).filter(x=>/^cli-\d+$/.test(x))){
    const n=Number(name.slice(4));if(known.has(n))continue;
    try{const events=await fs.readFile(path.join(dir,name,'events.jsonl'),'utf8');const recovered=parseEvents(events,'{}');known.set(n,recovered);}catch{}
  }
  const metrics=[...known.values()],tokens={input:0,cached_input:0,output:0};
  for(const m of metrics)if(m.usage)for(const k of Object.keys(tokens))tokens[k]+=m.usage[k];
  let checkpoint=null;
  for(const name of (await fs.readdir(dir)).filter(x=>/^checkpoint-\d+\.json$/.test(x)).sort((a,b)=>Number(b.match(/\d+/)[0])-Number(a.match(/\d+/)[0]))){try{checkpoint=await readJSON(path.join(dir,name));break;}catch{}}
  const valid=!!(forced&&!interrupted&&ready&&!corrupt&&checkpoint&&!checkpoint.oracle?.ambiguous&&!lines.some(x=>x.event==='infrastructure_failure')&&!ends.some(e=>e.usage===null));
  const unmeasured=starts>metrics.filter(m=>m.usage).length||metrics.some(m=>m.unmeasured_consumption)||lines.some(x=>x.unmeasured_consumption);
  return {...job.row,revision:job.protocol.revision,attempt_id:path.basename(dir),mode:synthetic?'synthetic-watchdog':'experimental',transport:job.protocol.transport,model_requested:job.protocol.model,reasoning_effort:job.protocol.reasoning_effort,valid,classification:valid?checkpoint.classification:null,termination:interrupted?'external_interrupt':forced?'hard_deadline':'worker_failure',decision_calls:starts,cli_invocations:starts,model_calls:synthetic?0:null,provider_requests_observable:synthetic,provider_request_count_unknown:!synthetic,observed_model_turns:metrics.reduce((s,m)=>s+(m.observed_turns??0),0),completed_model_turns:metrics.reduce((s,m)=>s+(m.completed_turns??0),0),actions_attempted:lines.filter(x=>x.event==='action_started').length,tokens,raw_cli_usage:metrics.map(m=>m.raw_usage??null),unmeasured_consumption:!!unmeasured,setup_ms:ready?.setup_ms??null,duration_ms:ready?(forced?job.protocol.limits.trial_ms:Math.max(0,Date.now()-Date.parse(ready.wall_time))):null,total_wall_ms:totalWall,time_to_oracle_ms:valid?checkpoint.time_to_oracle_ms:null,censored_last_action:true,infrastructure_failures:valid?[]:['Worker terminated without sufficient valid evidence']};
}
export async function runOne(job,dir,{workerScript=path.join(ROOT,'scripts/worker.mjs'),setupTimeout=90000}={}){
  const wallStart=performance.now();await fs.mkdir(dir);await writeNew(path.join(dir,'job.json'),job);
  const child=spawn(process.execPath,[workerScript,'--worker',dir],{windowsHide:true,detached:process.platform!=='win32',stdio:['ignore','pipe','pipe','ipc']});
  await writeNew(path.join(dir,'worker.json'),{pid:child.pid});
  let output='',forced=false,interrupted=false;
  child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);
  const abort=()=>{interrupted=true;stopTree(child.pid);};process.once('SIGINT',abort);process.once('SIGTERM',abort);
  let timer=setTimeout(()=>{forced=true;stopTree(child.pid);},setupTimeout);
  child.once('message',m=>{if(m.event==='ready'){clearTimeout(timer);timer=setTimeout(()=>{forced=true;stopTree(child.pid);},job.protocol.limits.trial_ms);}});
  try{await new Promise((resolve,reject)=>{child.once('close',resolve);child.once('error',reject);});}
  finally{clearTimeout(timer);process.removeListener('SIGINT',abort);process.removeListener('SIGTERM',abort);}
  await writeNew(path.join(dir,'worker.log'),output);
  let result;try{result=await readJSON(path.join(dir,'result.json'));}
  catch{result=await recoverResult(job,dir,{forced,interrupted,totalWall:Math.round(performance.now()-wallStart)});await writeNew(path.join(dir,'result.json'),result);}
  return result;
}
async function main(){
  const p=await protocol(),manifest=await verifyFreeze(),rows=await readJSON(path.join(ROOT,'frozen/plan.json'));
  const caseId=process.argv[process.argv.indexOf('--case')+1];if(!p.cases.some(c=>c.id===caseId))throw Error('Specify --case memos-5642 or --case memos-5559');
  const caseRows=rows.filter(r=>r.case_id===caseId);if(caseRows.length!==24)throw Error('Expected exactly 24 cells');
  const repetitionIndex=process.argv.indexOf('--repetition');
  if(process.argv.filter(a=>a==='--repetition').length>1)throw Error('Specify --repetition only once');
  const repetition=repetitionIndex<0?null:process.argv[repetitionIndex+1];
  if(repetitionIndex>=0&&!['1','2','3'].includes(repetition))throw Error('Specify --repetition 1, 2 or 3');
  const selected=repetitionIndex<0?caseRows:caseRows.filter(r=>r.repetition===Number(repetition));
  if(selected.length!==(repetitionIndex<0?24:8))throw Error('Unexpected number of selected cells');
  if(process.argv.includes('--dry-run')){console.log(JSON.stringify({experimental_calls:0,revision:p.revision,ready_for_collection:manifest.ready_for_collection,rows:selected},null,2));return;}
  if(!process.argv.includes('--execute'))throw Error('Real collection requires --execute');
  if(!manifest.ready_for_collection)throw Error('Frozen validation does not authorize collection; inspect revision report');
  const status=await preflight();if(!status.ready)throw Error('CLI preflight failed; authenticate normally with codex login and inspect evidence');
  const runs=path.join(ROOT,'runs');await fs.mkdir(runs,{recursive:true});
  const release=await acquireLock(path.join(PREVIOUS,'experiment.lock'));let stopped=false;
  const cancel=()=>{stopped=true;};process.on('SIGINT',cancel);process.on('SIGTERM',cancel);
  try{
    for(const row of selected){
      if(stopped)throw Error('External interruption; block halted');
      if(resumeDecision(await priorAttempts(runs,row.cell_id),process.argv.includes('--retry-invalid'))==='skip')continue;
      const packet=await readJSON(path.join(ROOT,'frozen/packets',row.case_id,row.configuration+'.json'));
      const result=await runOne({protocol:p,row,packet},path.join(runs,unique(row.cell_id)));
      console.log(JSON.stringify(result));if(!result.valid||stopped)throw Error('Block halted after infrastructure failure or external interruption');
    }
  }finally{process.removeListener('SIGINT',cancel);process.removeListener('SIGTERM',cancel);await release();}
}
if(process.argv[1]===path.join(ROOT,'scripts/run.mjs'))main().catch(e=>{console.error(e.stack);process.exitCode=1;});
