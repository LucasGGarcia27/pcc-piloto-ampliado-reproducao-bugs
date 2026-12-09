// Re-evaluate immutable calibration captures after fixing the oracle's RPC envelope parsing.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,readJSON,writeNew,hash} from './core.mjs';
import {evaluate} from './oracle.mjs';
const batch=path.resolve(ROOT,process.argv[2]);
if(!batch.startsWith(path.join(ROOT,'evidence/reference')+path.sep))throw Error('Invalid reference directory');
const summary=await readJSON(path.join(batch,'summary.json')),review=[];
const oracleHash=hash(await fs.readFile(path.join(ROOT,'scripts/oracle.mjs')));
for(const row of summary){
  const suffix=row.variant==='fixed'?'fixed':row.control==='positive'?`r${summary.filter(x=>x.case_id===row.case_id&&x.variant==='affected'&&x.control==='positive').indexOf(row)+1}`:row.control;
  const dir=path.join(batch,`${row.case_id}-${suffix}`);
  const records=await readJSON(path.join(dir,'records.json')),observations=await readJSON(path.join(dir,'observations.json'));
  const evaluated=evaluate(row.case_id,observations,records.B);
  const result={...row,...evaluated,source_directory:path.relative(ROOT,dir),oracle_sha256:oracleHash,reassessment_reason:'During deterministic calibration, RPC message contained standard prefix. Parser now accepts the exact full envelope or bare message, with invalid_argument code; raw evidence and initial results retained.'};
  await writeNew(path.join(dir,'oracle-review.json'),result);review.push(result);
}
assert.equal(review.length,10);assert(review.every(x=>x.valid));assert(review.filter(x=>x.variant==='affected'&&x.control==='positive').every(x=>x.complete));assert(review.filter(x=>x.control==='negative'||x.variant==='fixed').every(x=>!x.complete&&x.control_passed));assert.equal(review.find(x=>x.control==='partial').classification,'partial');
await writeNew(path.join(batch,'validated-summary.json'),review);console.log(JSON.stringify(review,null,2));
