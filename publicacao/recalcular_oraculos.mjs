import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {evaluate} from '../scripts/oracle.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const counts={attempts:0,valid:0,invalid:0,complete:0,partial:0,unsuccessful:0,checkpoints:0,packets:0};
const cells=new Set();
for(const id of await fs.readdir(path.join(root,'runs'))){
 const dir=path.join(root,'runs',id),r=await read(path.join(dir,'result.json'));
 const observations=await read(path.join(dir,'observations.json'));
 const records=await read(path.join(dir,'records.json'));
 const job=await read(path.join(dir,'job.json'));
 const packet=await read(path.join(root,'frozen/packets',r.case_id,r.configuration+'.json'));
 assert.deepEqual(job.packet,packet);counts.packets++;
 const outcome=evaluate(r.case_id,observations,records.B);
 counts.attempts++;
 if(r.valid){
  assert.equal(outcome.classification,r.classification,id);
  assert.equal(outcome.ambiguous,false,id);
  assert(!cells.has(r.cell_id));cells.add(r.cell_id);
  counts.valid++;counts[outcome.classification]++;
 }else{counts.invalid++;assert.equal(r.classification,null);}
 for(const f of (await fs.readdir(dir)).filter(n=>/^checkpoint-\d+\.json$/.test(n)&&n!=='checkpoint-0.json')){
  const cp=await read(path.join(dir,f));
  const checked=evaluate(r.case_id,cp.observations,cp.records.B);
  assert.deepEqual(checked,cp.oracle,id+'/'+f);
  assert.equal(checked.classification,cp.classification,id+'/'+f);counts.checkpoints++;
 }
}
assert.equal(cells.size,48);assert.equal(counts.attempts,49);assert.equal(counts.valid,48);
assert.equal(counts.invalid,1);assert.equal(counts.complete,36);assert.equal(counts.partial,12);
assert.equal(counts.unsuccessful,0);
console.log(JSON.stringify({...counts,inference_calls:0,experimental_attempts_started:0}));
