import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {ROOT,readJSON,protocol,plan,sanitize,unique,writeNew} from './core.mjs';
import {verifyFreeze} from './prepare.mjs';
const p=await protocol(),manifest=await verifyFreeze(),rows=await readJSON(path.join(ROOT,'frozen/plan.json'));
assert.deepEqual(rows,plan(p));assert.equal(rows.length,48);assert.equal(new Set(rows.map(r=>r.cell_id)).size,48);
const ref=await readJSON(path.join(ROOT,'frozen/reference.json'));
const expected={C0:[],C1:['A'],C2:['B'],C3:['C'],C4:['A','B'],C5:['A','C'],C6:['B','C'],C7:['A','B','C']};
let packets=0;
for(const c of p.cases){
  const records=await readJSON(path.join(ROOT,ref.reference,c.id+'-r1/records.json'));
  for(const [configuration,categories] of Object.entries(expected)){
    const packet=await readJSON(path.join(ROOT,'frozen/packets',c.id,configuration+'.json'));
    assert.deepEqual(Object.keys(packet).sort(),['categories','report']);assert.equal(packet.report,c.report);
    assert.deepEqual(packet.categories.map(x=>x.category),categories);
    for(const entry of packet.categories)assert.deepEqual(entry.records,sanitize(records[entry.category]));
    assert(!/github\.com|oracle\.mjs|OPENAI_API_KEY|Bearer\s+(?!\[REDACTED\])/i.test(JSON.stringify(packet)));
    packets++;
  }
}
const dir=path.join(ROOT,'evidence/final-checks',unique('frozen'));await fs.mkdir(dir,{recursive:true});
const checks=[];
for(const c of p.cases){
  const output=await new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[path.join(ROOT,'scripts/run.mjs'),'--case',c.id,'--dry-run'],{windowsHide:true,stdio:['ignore','pipe','pipe']});
    let stdout='',stderr='';child.stdout.on('data',d=>stdout+=d);child.stderr.on('data',d=>stderr+=d);child.on('error',reject);
    child.on('close',code=>code===0?resolve(stdout):reject(Error(stderr||'Dry-run failed '+code)));
  });
  const result=JSON.parse(output);assert.equal(result.model_calls,0);assert.equal(result.rows.length,24);assert.deepEqual(result.rows,rows.filter(r=>r.case_id===c.id));
  await writeNew(path.join(dir,c.id+'-dry-run.json'),result);checks.push({case_id:c.id,cells:result.rows.length,model_calls:0});
}
assert.equal((await fs.readdir(path.join(ROOT,'runs')).catch(()=>[])).length,0);
const result={checked_at:new Date().toISOString(),passed:true,hashed_files:Object.keys(manifest.hashes).length,packets,cells:48,dry_runs:checks,experimental_attempts:0,inference_calls:0};
await writeNew(path.join(dir,'validation.json'),result);console.log(JSON.stringify({directory:dir,...result}));
