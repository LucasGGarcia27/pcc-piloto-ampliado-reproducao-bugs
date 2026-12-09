import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';
import {evaluate} from '../revisoes/revisao-3/scripts/oracle.mjs';
import {validateAction} from '../revisoes/revisao-3/scripts/core.mjs';
const R=path.resolve('piloto-ampliado/revisoes/revisao-3'),OUT=path.resolve('piloto-ampliado/consolidacao-final-revisao-3');
const read=async f=>JSON.parse(await fs.readFile(f,'utf8')),lines=async f=>(await fs.readFile(f,'utf8')).split(/\r?\n/).filter(Boolean).map(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const p=await read(path.join(R,'config/protocol.json')),plan=await read(path.join(R,'frozen/plan.json')),m=await read(path.join(R,'frozen/manifest.json')),identity=await read(path.join(R,'collection-identity.json'));
const findings=[],checks={},attempts=[],threadSet=new Set(),cwdSet=new Set(),fixtures=new Set(),allInvocationThreads=[];
function check(name,ok,attempt=null,detail=null){checks[name]??={passed:0,failed:0};checks[name][ok?'passed':'failed']++;if(!ok)findings.push({check:name,attempt,detail});}
check('planned_cells',plan.length===48&&new Set(plan.map(x=>x.cell_id)).size===48);
for(const c of p.cases)for(const config of Object.keys(p.configurations))check('balanced_design',plan.filter(x=>x.case_id===c.id&&x.configuration===config).length===3);
const integrity={local_verified:0,external_not_read:0,mismatches:[],manifest_sha256:hash(await fs.readFile(path.join(R,'frozen/manifest.json')))};
check('manifest_sidecar',integrity.manifest_sha256===(await fs.readFile(path.join(R,'frozen/manifest.json.sha256'),'utf8')).split(' ')[0]);
for(const [rel,expected] of Object.entries(m.hashes)){const f=path.resolve(R,rel);if(!(f===R||f.startsWith(R+path.sep))){integrity.external_not_read++;continue;}let value=null;try{value=hash(await fs.readFile(f));}catch{}if(value!==expected)integrity.mismatches.push(rel);else integrity.local_verified++;}
check('frozen_local_integrity',integrity.mismatches.length===0,null,integrity.mismatches);
for(const id of (await fs.readdir(path.join(R,'runs'))).sort()){
 const D=path.join(R,'runs',id),job=await read(path.join(D,'job.json')),r=await read(path.join(D,'result.json')),rec=await read(path.join(D,'records.json')),obs=await read(path.join(D,'observations.json')),initial=await read(path.join(D,'initial-state.json')),reset=await read(path.join(D,'reset.json')),journal=await lines(path.join(D,'journal.jsonl')),packet=await read(path.join(R,'frozen/packets',r.case_id,r.configuration+'.json'));
 const row=plan.find(x=>x.cell_id===r.cell_id),recomputed=evaluate(r.case_id,obs,rec.B);
 check('planned_job_row',JSON.stringify(job.row)===JSON.stringify(row),id);
 check('result_row_fields',Object.keys(row??{}).every(k=>r[k]===row[k]),id);
 check('protocol_unchanged',JSON.stringify(job.protocol)===JSON.stringify(p),id);
 check('packet_exact',JSON.stringify(job.packet)===JSON.stringify(packet),id);
 check('authorized_categories',JSON.stringify(packet.categories.map(x=>x.category))===JSON.stringify(p.configurations[r.configuration])&&Object.keys(packet).sort().join()==='categories,report',id);
 check('model_effort',r.model_requested==='gpt-6-astra'&&r.reasoning_effort==='low'&&job.protocol.model==='gpt-6-astra'&&job.protocol.reasoning_effort==='low',id);
 check('reset',reset.verified===true&&reset.new_database===true&&reset.initial_attachments===0&&reset.application_commit===p.applications.memos.affected&&reset.memos.length===2&&reset.expected_contents?.every(s=>reset.memos.some(x=>x.content===s)),id);
 check('initial_fixture',initial.fixture?.present===true&&initial.fixture?.unchanged===true&&initial.attachments?.available===true&&initial.attachments.items.length===0,id);
 const fixture=initial.fixture?.name;check('independent_fixture_id',!!fixture&&!fixtures.has(fixture),id);fixtures.add(fixture);
 if(r.valid){check('oracle_recalculation',r.classification===recomputed.classification&&!recomputed.ambiguous,id);check('saved_oracle',JSON.stringify(r.oracle)===JSON.stringify(recomputed),id);}
 check('observation_count',obs.length===r.actions_attempted&&rec.A.length===r.actions_attempted,id);
 check('fixture_persistence',obs.every(o=>o.before?.fixture?.name===fixture&&o.state?.fixture?.name===fixture&&o.before.fixture.present&&o.before.fixture.unchanged&&o.state.fixture.present&&o.state.fixture.unchanged),id);
 let history=[],histories=new Map(),currentAction=null,currentDecisionNumber=null;const actionEvents=[];
 for(const e of journal){if(e.event==='model_started')histories.set(e.n,JSON.parse(JSON.stringify(history)));if(e.event==='model_completed')currentDecisionNumber=e.n;if(e.event==='action_started')currentAction={...e,decision_n:currentDecisionNumber};if(e.event==='action_completed'){actionEvents.push({start:currentAction,end:e});history.push({action:currentAction.action,error:e.error?'Ação não executada: operação ou alvo indisponível.':null});}}
 let usage={input:0,cached_input:0,output:0},observedTurns=0,completedTurns=0,cliCount=0,knownUsage=0,redactedUsageEvents=0;const decisions=[],invocations=[],diagnostics=[];
 for(const name of (await fs.readdir(D)).filter(x=>/^prompt-\d+\.json$/.test(x)).sort((a,b)=>+a.match(/\d+/)[0]-+b.match(/\d+/)[0])){
  const n=+name.match(/\d+/)[0],q=await read(path.join(D,name)),decision=await read(path.join(D,'decision-'+n+'.json')),C=path.join(D,'cli-'+n),inv=await read(path.join(C,'invocation.json')),events=await lines(path.join(C,'events.jsonl')),launch=await read(path.join(C,'launch.json'));
  check('decision_transport_file',JSON.stringify(decision)===JSON.stringify(await read(path.join(C,'transport-result.json'))),id+':'+n);
  if(decision.decision){check('decision_native_final',JSON.stringify(decision.decision)===JSON.stringify(await read(path.join(C,'decision.json'))),id+':'+n);const msg=events.filter(e=>e.item?.type==='agent_message').at(-1)?.item?.text;let parsed;try{parsed=JSON.parse(msg);}catch{}check('decision_native_event',JSON.stringify(parsed)===JSON.stringify(decision.decision),id+':'+n);}
  cliCount++;decisions.push({n,decision:decision.decision,transport_error:decision.transport_error??null,usage:decision.usage??null,cli_duration_ms:decision.cli_duration_ms,expected_target:q.observation.elements.find(e=>e.id===decision.decision?.target)?.name||decision.decision?.target});
  check('prompt_shape',Object.keys(q).sort().join()==='history,observation,packet'&&Object.keys(q.observation).sort().join()==='elements,files,text',id+':'+n);
  check('prompt_packet',JSON.stringify(q.packet)===JSON.stringify(packet),id+':'+n);
  check('prompt_history',JSON.stringify(q.history)===JSON.stringify(histories.get(n)),id+':'+n);
  check('public_observation',q.observation.files.join()==='exemplo.ps1,controle.txt'&&q.observation.elements.every((e,i)=>e.id===String(i+1)&&e.type!=='password'&&Object.keys(e).every(k=>['id','tag','type','name','value','disabled'].includes(k))),id+':'+n);
  check('no_private_prompt_fields',!JSON.stringify(q).includes('PRIVATE_ORACLE')&&!JSON.stringify(q.observation).includes(fixture)&&!JSON.stringify(q).includes('snapshot_start_ms')&&!JSON.stringify(q).includes('collection-identity')&&!p.cases.some(c=>JSON.stringify(q).includes(c.issue)),id+':'+n);
  const args=inv.args;check('cli_model_effort_flags',args[args.indexOf('--model')+1]==='gpt-6-astra'&&args.includes('model_reasoning_effort="low"'),id+':'+n);
  check('independent_cli',args.includes('--ephemeral')&&!args.includes('resume')&&!args.includes('fork')&&!cwdSet.has(inv.cwd),id+':'+n);cwdSet.add(inv.cwd);
  check('cli_restricted_capabilities',args.includes('--ignore-user-config')&&args.includes('--ignore-rules')&&args.includes('mcp_servers={}')&&args.includes('web_search="disabled"')&&args.includes('agents.enabled=false')&&args.includes('features.code_mode_only=false')&&args.includes('--output-schema'),id+':'+n);
  check('transport_identity',decision.identity&&Object.entries(identity).every(([k,v])=>decision.identity[k]===v),id+':'+n);
  check('no_native_tools',events.every(e=>!e.item||['agent_message','reasoning','error'].includes(e.item.type)),id+':'+n);
  for(const e of events){if(e.type==='thread.started'){check('unique_threads',!threadSet.has(e.thread_id),id+':'+n);threadSet.add(e.thread_id);allInvocationThreads.push(e.thread_id);}if(e.type==='turn.started')observedTurns++;if(e.type==='turn.completed'){completedTurns++;if(e.usage&&Object.values(e.usage).some(v=>typeof v!=='number'))redactedUsageEvents++;}if(['error','turn.failed'].includes(e.type))diagnostics.push({n,type:e.type,message:e.message??e.error?.message});}
  if(decision.usage){knownUsage++;for(const k of Object.keys(usage))usage[k]+=decision.usage[k];check('usage_raw_agreement',decision.raw_usage?.input_tokens===decision.usage.input&&decision.raw_usage?.cached_input_tokens===decision.usage.cached_input&&decision.raw_usage?.output_tokens===decision.usage.output,id+':'+n);}
  if(decision.decision){try{validateAction(decision.decision);check('structured_decision',true,id+':'+n);}catch(e){check('structured_decision',false,id+':'+n,e.message);}}
  invocations.push({n,cwd:inv.cwd,thread_ids:events.filter(e=>e.type==='thread.started').map(e=>e.thread_id),usage:decision.usage??null,launch_code:launch.code,launch_killed:launch.killed});
 }
 for(const [i,pair] of actionEvents.entries()){
  const a=pair.start.action,record=rec.A[i],d=decisions.find(x=>x.n===pair.start.decision_n);
  check('action_decision',!!d&&JSON.stringify(d.decision)===JSON.stringify(a),id+':action'+(i+1));
  check('action_capture',record&&record.type===a.type&&record.value===a.value&&record.target===d?.expected_target&&record.executed===!pair.end.error&&record.order===i+1,id+':action'+(i+1));
 }
 const checkpointResults=[];
 for(const name of (await fs.readdir(D)).filter(n=>/^checkpoint-\d+\.json$/.test(n)).sort((a,b)=>+a.match(/\d+/)[0]-+b.match(/\d+/)[0])){
  const c=await read(path.join(D,name));if(!c.oracle)continue;if(name==='checkpoint-0.json'){check('initial_checkpoint_sentinel',c.classification==='unsuccessful'&&c.observations.length===0,id);continue;}const ev=evaluate(r.case_id,c.observations,c.records.B);check('checkpoint_oracle',JSON.stringify(ev)===JSON.stringify(c.oracle)&&ev.classification===c.classification,id+':'+name);checkpointResults.push({file:name,classification:ev.classification,time_to_oracle_ms:c.time_to_oracle_ms});
 }
 const firstComplete=checkpointResults.find(c=>c.classification==='complete');
 if(r.valid)check('time_to_complete',r.time_to_oracle_ms===(firstComplete?.time_to_oracle_ms??null)&&(r.time_to_oracle_ms===null||r.time_to_oracle_ms<=r.duration_ms),id);
 check('usage_totals',Object.keys(usage).every(k=>usage[k]===r.tokens[k]),id);
 check('cli_count',cliCount===r.cli_invocations&&decisions.length===r.decision_calls,id);
 if(r.valid)check('turn_count',observedTurns===r.observed_model_turns&&completedTurns===r.completed_model_turns,id);
 const stamp=id.match(/(\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z)/)?.[1],start=stamp?.replace(/T(\d\d)-(\d\d)-(\d\d)-(\d{3})Z/,'T$1:$2:$3.$4Z'),ready=journal.find(e=>e.event==='ready')?.wall_time;
 attempts.push({id,result:r,recomputed,usage_recalculated:usage,observed_turns_from_events:observedTurns,completed_turns_from_events:completedTurns,redacted_usage_events:redactedUsageEvents,start_utc:start,ready_utc:ready,reset,fixture,decisions,actions:rec.A.map(a=>({type:a.type,target:a.target,value:a.value,executed:a.executed,t_ms:a.t_ms,end_ms:a.end_ms})),checkpoint_results:checkpointResults,diagnostics,invocations});
}
for(const row of plan){const a=attempts.filter(x=>x.result.cell_id===row.cell_id);check('one_valid_attempt_per_cell',a.filter(x=>x.result.valid).length===1,row.cell_id);}
const ordered=[...attempts].sort((a,b)=>a.start_utc.localeCompare(b.start_utc)),blocks=[];
for(const a of ordered){const key=a.result.case_id+'-r'+a.result.repetition;let b=blocks.at(-1);if(b?.key!==key){b={key,case_id:a.result.case_id,repetition:a.result.repetition,start_utc:a.start_utc,attempts:[]};blocks.push(b);}b.attempts.push(a.id);b.end_utc=new Date(Date.parse(a.start_utc)+a.result.total_wall_ms).toISOString();}
for(const b of blocks){const list=b.attempts.map(id=>attempts.find(a=>a.id===id)),seen=new Set(),first=list.filter(a=>!seen.has(a.result.cell_id)&&seen.add(a.result.cell_id)),expected=plan.filter(r=>r.case_id===b.case_id&&r.repetition===b.repetition);check('within_block_randomized_order',JSON.stringify(first.map(a=>a.result.cell_id))===JSON.stringify(expected.map(r=>r.cell_id)),b.key);}
for(let i=0;i<blocks.length;i++)blocks[i].gap_after_previous_ms=i?Date.parse(blocks[i].start_utc)-Date.parse(blocks[i-1].end_utc):null;
for(let i=1;i<ordered.length;i++)check('nonoverlapping_attempts',Date.parse(ordered[i].start_utc)>=Date.parse(ordered[i-1].start_utc)+ordered[i-1].result.total_wall_ms,ordered[i].id);
const claims=await fs.readdir(path.join(R,'collection-threads'));const claimed=claims.filter(n=>n.endsWith('.json')).map(n=>n.slice(0,-5));
check('successful_thread_claims',attempts.flatMap(a=>a.invocations.filter(i=>i.usage).flatMap(i=>i.thread_ids)).every(id=>claimed.includes(id)));
const output={scope:'Only revision-3 existing files; oracle import and local reads only',inference_calls:0,experimental_attempts_started:0,planned_cells:plan.length,attempts:attempts.length,valid:attempts.filter(a=>a.result.valid).length,invalid:attempts.filter(a=>!a.result.valid).length,checks,findings,integrity,blocks,results:attempts,collection_identity:identity,thread_count:threadSet.size,thread_claims:claimed.length};
await fs.writeFile(path.join(OUT,'auditoria-recalculada.json'),JSON.stringify(output,null,2)+'\n',{flag:'w'});
console.log(JSON.stringify({attempts:output.attempts,valid:output.valid,invalid:output.invalid,findings,integrity,thread_count:output.thread_count,blocks}));

