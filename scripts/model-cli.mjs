import fs from 'node:fs/promises';
import path from 'node:path';
import {ROOT,readJSON,writeNew,append,unique,hash,sanitize,validateAction} from './core.mjs';
import {command} from './process.mjs';
export const disabled=['shell_tool','shell_snapshot','view_image','apps','plugins','multi_agent','multi_agent_v2','browser_use','browser_use_external','browser_use_full_cdp_access','computer_use','in_app_browser','image_generation','goals','sleep_tool','memories','hooks','skill_search','skill_mcp_dependency_install','code_mode','code_mode_host','remote_plugin','tool_suggest','workspace_dependencies'];
export function cliArgs(p,{cwd,dir,provider}={}){
  const args=['exec','--ignore-user-config','--ignore-rules','--skip-git-repo-check','--ephemeral','--sandbox','read-only','--json','--color','never','--model',p.model,'--output-schema',path.join(ROOT,'config/action.schema.json'),'--output-last-message',path.join(dir,'decision.json'),'-C',cwd];
  for(const feature of disabled)args.push('--disable',feature);
  const settings=['features.skip_host_skill_discovery=true','web_search="disabled"','project_doc_max_bytes=0','mcp_servers={}','approval_policy="never"',`model_reasoning_effort=${JSON.stringify(p.reasoning_effort)}`,`model_instructions_file=${JSON.stringify(path.join(ROOT,'config/instructions.txt'))}`,`model_catalog_json=${JSON.stringify(path.join(ROOT,'config/model-catalog.json'))}`,`log_dir=${JSON.stringify(path.join(dir,'logs'))}`,`sqlite_home=${JSON.stringify(path.join(dir,'state'))}`];
  if(provider)settings.push('model_provider="pcc-offline"',`model_providers.pcc-offline={ name="Offline CLI contract test", base_url=${JSON.stringify(provider)}, wire_api="responses", requires_openai_auth=false }`);
  settings.push('suppress_unstable_features_warning=true','agents.enabled=false','features.code_mode_only=false','features.multi_agent_v2=false','tools.experimental_request_user_input.enabled=false','tools.update_plan.enabled=false');
  for(const value of settings)args.push('-c',value);
  return [...args,'-'];
}
export function parseEvents(stdout,finalText){
  const events=stdout.split(/\r?\n/).filter(x=>x.trim()).map(line=>JSON.parse(line));
  const unexpected=events.filter(e=>e.item&&!['agent_message','reasoning','error'].includes(e.item.type));
  const diagnostics=events.filter(e=>e.item?.type==='error').map(e=>e.item.message);
  const completed=events.filter(e=>e.type==='turn.completed'),rawEvents=completed.map(e=>e.usage);
  const known=rawEvents.filter(raw=>raw&&['input_tokens','cached_input_tokens','output_tokens'].every(k=>Number.isInteger(raw[k])&&raw[k]>=0)&&raw.cached_input_tokens<=raw.input_tokens);
  const raw=known.length?Object.fromEntries([...new Set(known.flatMap(Object.keys))].map(k=>[k,known.every(v=>Number.isInteger(v[k]))?known.reduce((s,v)=>s+v[k],0):null])):null;
  const usage=raw?{input:raw.input_tokens,cached_input:raw.cached_input_tokens,output:raw.output_tokens}:null;
  const models=[...new Set(events.flatMap(e=>[e.model,e.item?.model,e.session?.model]).filter(x=>typeof x==='string'))];
  const result={decision:null,usage,raw_usage:raw??null,raw_usage_events:rawEvents,thread_id:events.find(e=>e.type==='thread.started')?.thread_id??null,observed_turns:events.filter(e=>e.type==='turn.started').length,completed_turns:completed.length,native_tool_calls:unexpected.length,resolved_model:models.length===1?models[0]:null,identity_conflict:models.length>1,model_calls:null,provider_requests_observable:false,unmeasured_consumption:!usage||known.length!==completed.length,status:'completed'};
  if(unexpected.length)result.transport_error='Native CLI tool or unsupported item observed';
  if(completed.length!==1||events.filter(e=>e.type==='thread.started').length!==1||result.observed_turns!==1||!result.thread_id||!usage)result.transport_error='Missing/ambiguous CLI completion, thread identity or usage';
  if(events.some(e=>['error','turn.failed'].includes(e.type))||diagnostics.some(m=>!m.startsWith('Under-development features enabled:')))result.transport_error='CLI error event';
  if(models.length>1)result.transport_error='CLI reported multiple model identities';
  try{result.decision=validateAction(JSON.parse(finalText));}catch{result.invalid_reason='invalid_model_action';}
  return result;
}
export async function decideCLI(p,instructions,prompt,remainingOutput,timeout,{dir,provider}={}){
  const decisionStart=performance.now();
  const config=await readJSON(path.join(ROOT,'config/cli.json'));
  if(hash(await fs.readFile(config.executable))!==config.sha256)throw Error('CLI binary differs from validated version');
  const catalog=await fs.readFile(path.join(ROOT,'config/model-catalog.json'));
  if(instructions!==(await fs.readFile(path.join(ROOT,'config/instructions.txt'),'utf8')))throw Error('Instruction mismatch');
  dir??=path.join(ROOT,'evidence/cli',unique('invocation'));await fs.mkdir(dir,{recursive:true});
  const cwd=path.join(ROOT,'.cache/cli-workspaces',unique('session'));await fs.mkdir(cwd,{recursive:true});
  const args=cliArgs(p,{cwd,dir,provider});await writeNew(path.join(dir,'invocation.json'),{executable:config.executable,args,cwd,requested_model:p.model,effort:p.reasoning_effort,hard_per_call_output_limit:false,soft_remaining_output:remainingOutput,provider:provider?'offline-contract-test':'saved-chatgpt-cli-auth'});
  // Drop parent-session identity/routing, preserving authentication storage and
  // managed permission/sandbox environment variables unchanged.
  const env={...process.env};for(const key of ['OPENAI_API_KEY','CODEX_API_KEY','OPENAI_BASE_URL','CODEX_MODEL_PROVIDER','CODEX_PROFILE','CODEX_SESSION_ID','CODEX_THREAD_ID','CODEX_INTERNAL_ORIGINATOR_OVERRIDE'])delete env[key];
  const launch=await command(config.executable,args,{cwd,input:prompt,timeout:Math.max(1,timeout-(performance.now()-decisionStart)),env,onEvent:async line=>{
    const event=JSON.parse(line);await append(path.join(dir,'events.jsonl'),sanitize(event));
    if(event.item&&!['agent_message','reasoning','error'].includes(event.item.type))throw Error('Native CLI tool event: aborted');
  }});
  await writeNew(path.join(dir,'stderr.txt'),sanitize(launch.stderr));await writeNew(path.join(dir,'launch.json'),{...launch,stdout:undefined,stderr:undefined});
  let result;
  try{result=parseEvents(launch.stdout,await fs.readFile(path.join(dir,'decision.json'),'utf8'));}
  catch{result={decision:null,usage:null,raw_usage:null,thread_id:null,native_tool_calls:null,unmeasured_consumption:true,model_calls:null,observed_turns:0,completed_turns:0,transport_error:'CLI output unavailable or unparseable'};}
  if(launch.code!==0||launch.killed||launch.launchError||launch.eventError){result.transport_error=launch.killed?'cli_timeout':'cli_failure';result.unmeasured_consumption=true;}
  result.cli_duration_ms=launch.duration_ms;
  result.identity={transport:'codex-cli',requested_model:p.model,reasoning_effort:p.reasoning_effort,cli_version:config.version,cli_sha256:config.sha256,catalog_sha256:hash(catalog),effective_model:p.model,resolved_model:result.resolved_model??null};
  result.identity_evidence={effective_model:'explicit CLI --model and pinned local catalog; not an immutable backend snapshot',resolved_model:result.resolved_model?'CLI JSON event':'not exposed by CLI events'};
  await writeNew(path.join(dir,'transport-result.json'),result);return result;
}
