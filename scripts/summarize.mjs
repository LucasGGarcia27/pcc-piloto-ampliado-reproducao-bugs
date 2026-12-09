import fs from 'node:fs/promises';
import path from 'node:path';
import {ROOT,readJSON,writeNew,unique} from './core.mjs';
const plan=await readJSON(path.join(ROOT,'frozen/plan.json')),results=[];
for(const id of await fs.readdir(path.join(ROOT,'runs')).catch(()=>[])){try{results.push(await readJSON(path.join(ROOT,'runs',id,'result.json')));}catch{}}
const columns=['cell_id','attempt_id','case_id','repetition','configuration','valid','classification','transport','model_requested','reasoning_effort','resolved_model','setup_ms','duration_ms','total_wall_ms','time_to_oracle_ms','actions_attempted','decision_calls','cli_invocations','model_calls','observed_model_turns','completed_model_turns','provider_request_count_unknown','tokens_input','tokens_cached_input','tokens_output','termination','censored_last_action','unmeasured_consumption'];
const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';
const csv=[columns.join(','),...results.map(r=>{const flat={...r,tokens_input:r.tokens?.input,tokens_cached_input:r.tokens?.cached_input,tokens_output:r.tokens?.output};return columns.map(k=>quote(flat[k])).join(',');})].join('\n')+'\n';
const report={attempts:results.length,valid:results.filter(x=>x.valid).length,invalid:results.filter(x=>!x.valid).length,complete:results.filter(x=>x.valid&&x.classification==='complete').length,partial:results.filter(x=>x.valid&&x.classification==='partial').length,unsuccessful:results.filter(x=>x.valid&&x.classification==='unsuccessful').length,pending_cells:plan.filter(cell=>!results.some(r=>r.cell_id===cell.cell_id&&r.valid)).map(x=>x.cell_id),note:'Invalid attempts and replacements remain separate. Pending cells are not failures. Cached input is included in input, not added twice.'};
const dir=path.join(ROOT,'evidence/exports',unique('metrics'));await writeNew(path.join(dir,'attempts.csv'),csv);await writeNew(path.join(dir,'summary.json'),report);console.log(JSON.stringify(report,null,2));
