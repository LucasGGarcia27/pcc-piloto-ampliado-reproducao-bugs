import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,protocol,readJSON,writeNew,hash,plan} from './core.mjs';
import {PREVIOUS} from './runtime.mjs';
export async function filesBelow(dir){const out=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...await filesBelow(p));else out.push(p);}return out.sort();}
const rel=f=>path.relative(ROOT,f).replaceAll('\\','/');
const digest=async f=>hash(await fs.readFile(f));
export async function verifyFreeze(){
 const m=await readJSON(path.join(ROOT,'frozen/manifest.json'));
 assert.equal(m.status,'frozen-before-collection');assert.equal(m.revision,'revisao-2');
 for(const [name,expected] of Object.entries(m.hashes))assert.equal(await digest(path.resolve(ROOT,name)),expected,'Frozen file changed: '+name);
 return m;
}
async function main(){
 if(process.argv.includes('--verify')){const m=await verifyFreeze();console.log(JSON.stringify({ok:true,files:Object.keys(m.hashes).length,ready_for_collection:m.ready_for_collection,manifest_sha256:await digest(path.join(ROOT,'frozen/manifest.json'))}));return;}
 if(!process.argv.includes('--freeze'))throw Error('Use --freeze once, or --verify');
 assert(!await fs.stat(path.join(ROOT,'frozen')).catch(()=>null),'Refusing to replace any frozen revision');
 const p=await protocol(),old=await readJSON(path.join(PREVIOUS,'config/protocol.json')),b=await readJSON(path.join(ROOT,'baseline.json')),parentFile=path.join(PREVIOUS,'frozen/manifest.json'),parent=await readJSON(parentFile);
 assert.equal(await digest(parentFile),b.prior_manifest_sha256);assert.equal(await digest(path.join(PREVIOUS,'config/protocol.json')),b.prior_protocol_sha256);
 for(const [name,value] of Object.entries(parent.hashes))assert.equal(await digest(path.resolve(PREVIOUS,name)),value,'Parent file changed: '+name);
 for(const key of [...b.unchanged_design,'model','reasoning_effort','applications','stop_policy','analysis'])assert.deepEqual(p[key],old[key],key);
 for(const key of Object.keys(old.limits))if(key!=='output_tokens_per_call')assert.equal(p.limits[key],old.limits[key]);
 assert.equal(p.limits.output_tokens_per_call,null);assert.equal(p.transport,'codex-cli');
 assert.equal(await digest(path.join(ROOT,'config/instructions.txt')),await digest(path.join(PREVIOUS,'config/instructions.txt')));
 for(const f of await filesBelow(path.join(ROOT,'fixtures')))assert.equal(await digest(f),await digest(path.join(PREVIOUS,rel(f))));
 const rows=await readJSON(path.join(PREVIOUS,'frozen/plan.json'));assert.deepEqual(rows,plan(p));assert.equal(rows.length,48);assert.equal(new Set(rows.map(r=>r.cell_id)).size,48);
 for(const c of p.cases)for(const k of Object.keys(p.configurations))assert.equal(rows.filter(r=>r.case_id===c.id&&r.configuration===k).length,3);
 assert.equal((await fs.readdir(path.join(ROOT,'runs')).catch(e=>{if(e.code==='ENOENT')return [];throw e;})).length,0);
 const unit=await readJSON(path.join(ROOT,'evidence/tests/latest.json'));assert.equal(unit.exit_code,0);
 const log=await fs.readFile(path.join(ROOT,'evidence/tests',unit.log),'utf8');assert.match(log,/pass 55/);assert.match(log,/fail 0/);
 const targeted=await readJSON(path.join(ROOT,'evidence/tests/targeted-cli-final.json'));assert.equal(targeted.exit_code,0);assert.equal(targeted.passed,6);
 const modes={};
 for(const dir of (await fs.readdir(path.join(ROOT,'evidence/integration'))).sort()){
  const f=path.join(ROOT,'evidence/integration',dir,'summary.json');if(!await fs.stat(f).catch(()=>null))continue;
  const s=await readJSON(f);assert.equal(s.inference_calls,0);for(const r of s.results)modes[r.attempt_id]={source:rel(f),result:r};
 }
 for(const mode of ['upload','invalid-target','provider-error','action-limit','search-complete','search-partial','search-negative','output-limit','decision-timeout'])assert.equal(modes[mode]?.result.passed,true,mode);
 const watchdogs=(await fs.readdir(path.join(ROOT,'evidence/watchdog'))).sort(),watchdog=path.join(ROOT,'evidence/watchdog',watchdogs.at(-1));
 for(const name of ['validation.json','valid-budget-validation.json'])assert.equal((await readJSON(path.join(watchdog,name))).passed,true);
 const contract='evidence/cli-contract/offline-2026-12-08T23-36-30-340Z-15a3ef21/validation.json',live='evidence/cli-live/infrastructure-2026-12-08T23-40-27-682Z-62b64192/validation.json';
 const a=await readJSON(path.join(ROOT,contract)),z=await readJSON(path.join(ROOT,live)),cli=await readJSON(path.join(ROOT,'config/cli.json'));
 assert.equal(a.passed,true);assert.equal(a.canary_absent,true);assert.deepEqual(a.tool_names,[]);assert.equal(a.external_model_calls,0);
 assert.equal(z.passed,true);assert.equal(z.experimental_attempt,false);assert.equal(z.experimental_cells_executed,0);assert.equal(z.cli_invocations,1);assert.equal(await digest(cli.executable),cli.sha256);
 for(const v of [a,z]){assert.equal(v.result.identity.cli_sha256,cli.sha256);assert.equal(v.result.identity.catalog_sha256,await digest(path.join(ROOT,'config/model-catalog.json')));assert.equal(v.result.identity.requested_model,p.model);assert.equal(v.result.identity.reasoning_effort,p.reasoning_effort);assert.equal(v.result.observed_turns,1);assert.equal(v.result.completed_turns,1);assert.equal(v.result.native_tool_calls,0);}
 const preflight=(await filesBelow(path.join(ROOT,'evidence/preflight'))).filter(f=>f.endsWith('.json')).at(-1);assert.equal((await readJSON(preflight)).ready,true);
 const ps=(await fs.readdir(path.join(PREVIOUS,'evidence/preservation'))).sort(),preservation=path.join(PREVIOUS,'evidence/preservation',ps.at(-1)),preserved=await readJSON(preservation);
 assert.equal(preserved.ok,true);assert.equal(preserved.files_checked,7428);
 await fs.mkdir(path.join(ROOT,'frozen'));
 const copy=async name=>{const dst=path.join(ROOT,'frozen',name);await fs.mkdir(path.dirname(dst),{recursive:true});await fs.copyFile(path.join(PREVIOUS,'frozen',name),dst,fs.constants.COPYFILE_EXCL);assert.equal(await digest(dst),await digest(path.join(PREVIOUS,'frozen',name)));};
 await copy('plan.json');await copy('reference.json');let packets=0;
 for(const c of p.cases)for(const k of Object.keys(p.configurations)){await copy('packets/'+c.id+'/'+k+'.json');packets++;}
 assert.equal(packets,16);
 const changes=[];
 for(const d of ['config','scripts','tests','fixtures'])for(const f of await filesBelow(path.join(ROOT,d))){const name=rel(f),current=await digest(f),before=await digest(path.join(PREVIOUS,name)).catch(e=>{if(e.code==='ENOENT')return null;throw e;});if(current!==before)changes.push({file:name,previous_sha256:before,current_sha256:current});}
 await writeNew(path.join(ROOT,'frozen/changes.json'),{scope:'Only revision 2; parent artifacts retained',files:changes,additional_files:['baseline.json','bootstrap.py'],methodological_difference:'CLI output per-call cap unavailable; cumulative output cap soft after returned usage.'});
 await writeNew(path.join(ROOT,'frozen/validation.json'),{unit_tests:unit,targeted_cli:'evidence/tests/targeted-cli-final.json',distinct_current_unit_tests:56,integration:modes,watchdog:rel(watchdog),offline_contract:contract,live_infrastructure:live,preflight:rel(preflight),preservation:rel(preservation),parent_files_verified:Object.keys(parent.hashes).length,original_files_verified:preserved.files_checked,packets_byte_identical:packets,cells:48,experimental_attempts:0});
 const files=[];for(const d of ['config','scripts','tests','fixtures','frozen','evidence'])files.push(...await filesBelow(path.join(ROOT,d)));
 for(const n of ['baseline.json','bootstrap.py','package.json'])files.push(path.join(ROOT,n));files.push(preservation,parentFile,cli.executable);
 const hashes={};for(const f of files)hashes[rel(f)]=await digest(f);
 for(const [name,value] of Object.entries(parent.hashes))hashes[rel(path.resolve(PREVIOUS,name))]=value;
 const file=path.join(ROOT,'frozen/manifest.json');
 await writeNew(file,{status:'frozen-before-collection',revision:'revisao-2',ready_for_collection:true,created_at:new Date().toISOString(),parent_manifest_sha256:b.prior_manifest_sha256,experimental_attempts:0,infrastructure_live_cli_invocations:1,cells:48,packets,hashes});
 await writeNew(file+'.sha256',(await digest(file))+'  manifest.json\n');
 console.log(JSON.stringify({ok:true,files:Object.keys(hashes).length,packets,cells:48,ready_for_collection:true,manifest_sha256:await digest(file)}));
}
if(process.argv[1]===path.join(ROOT,'scripts/prepare.mjs'))main().catch(e=>{console.error(e.stack);process.exitCode=1;});

