import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';
import {ROOT,protocol,unique,writeNew,append} from '../scripts/core.mjs';import {recoverResult} from '../scripts/run.mjs';
const p=await protocol();p.limits.trial_ms=500;
async function fixture(){const dir=path.join(ROOT,'.cache/tests',unique('recovery'));await fs.mkdir(dir,{recursive:true});await writeNew(path.join(dir,'checkpoint-0.json'),{classification:'partial',time_to_oracle_ms:null,oracle:{ambiguous:false}});await append(path.join(dir,'journal.jsonl'),{event:'ready',wall_time:new Date().toISOString(),setup_ms:25});return dir;}
const job={protocol:p,row:{cell_id:'SYNTHETIC-RECOVERY-ONLY'}};
test('deadline recovery preserves usage from a completed CLI event even before worker journals completion',async()=>{
 const dir=await fixture();await append(path.join(dir,'journal.jsonl'),{event:'model_started',n:1});
 await writeNew(path.join(dir,'cli-1/events.jsonl'),[{type:'thread.started',thread_id:'test'},{type:'turn.started'},{type:'turn.completed',usage:{input_tokens:100,cached_input_tokens:40,output_tokens:20,reasoning_output_tokens:5}}].map(x=>JSON.stringify(x)).join('\n'));
 const r=await recoverResult(job,dir,{forced:true,totalWall:700});assert(r.valid);assert.equal(r.classification,'partial');assert.equal(r.model_calls,null);assert.equal(r.cli_invocations,1);assert.deepEqual(r.tokens,{input:100,cached_input:40,output:20});assert.equal(r.unmeasured_consumption,false);assert.equal(r.duration_ms,500);assert.equal(r.setup_ms,25);assert.equal(r.total_wall_ms,700);
});
test('interrupted model invocation keeps known usage and explicitly marks unknown consumption',async()=>{
 const dir=await fixture();await append(path.join(dir,'journal.jsonl'),{event:'model_started',n:1});await append(path.join(dir,'journal.jsonl'),{event:'model_completed',n:1,usage:{input:100,cached_input:0,output:20},observed_turns:1,completed_turns:1});await append(path.join(dir,'journal.jsonl'),{event:'model_started',n:2});
 await writeNew(path.join(dir,'cli-2/events.jsonl'),JSON.stringify({type:'turn.started'})+'\n');
 const r=await recoverResult(job,dir,{forced:true});assert(r.valid);assert.equal(r.cli_invocations,2);assert.equal(r.observed_model_turns,2);assert.equal(r.tokens.output,20);assert.equal(r.unmeasured_consumption,true);assert.equal(r.provider_request_count_unknown,true);
});
test('external interruption, corrupt evidence and known infrastructure failure invalidate without erasing consumption',async()=>{
 for(const mode of ['interrupt','corrupt','infrastructure']){const dir=await fixture();await append(path.join(dir,'journal.jsonl'),{event:'model_started',n:1});await append(path.join(dir,'journal.jsonl'),{event:'model_completed',n:1,usage:{input:5,cached_input:0,output:2}});if(mode==='corrupt')await fs.appendFile(path.join(dir,'journal.jsonl'),'{partial-json');if(mode==='infrastructure')await append(path.join(dir,'journal.jsonl'),{event:'infrastructure_failure'});const r=await recoverResult(job,dir,{forced:true,interrupted:mode==='interrupt'});assert.equal(r.valid,false);assert.equal(r.classification,null);assert.equal(r.tokens.output,2);}
});
test('ambiguous oracle checkpoint is never accepted as a valid censored deadline',async()=>{const dir=await fixture();await writeNew(path.join(dir,'checkpoint-1.json'),{classification:'unsuccessful',oracle:{ambiguous:true}});assert.equal((await recoverResult(job,dir,{forced:true})).valid,false);});
