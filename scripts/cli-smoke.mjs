// Explicitly separated live infrastructure validation. No application or bug.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {ROOT,protocol,readJSON,writeNew,unique,hash} from './core.mjs';import {decideCLI} from './model-cli.mjs';
if(!process.argv.includes('--infrastructure-only'))throw Error('Required explicit --infrastructure-only');
const p=await protocol(),parent=path.join(ROOT,'evidence/cli-contract');
const candidates=(await fs.readdir(parent)).sort().reverse();let contract;
for(const name of candidates){const item=await readJSON(path.join(parent,name,'validation.json')).catch(()=>null);if(item?.passed){contract=item;break;}}
assert(contract?.passed&&contract.tool_names.length===0&&contract.canary_absent,'Current CLI capability/isolation contract must pass first');
assert.equal(contract.result.identity.catalog_sha256,hash(await fs.readFile(path.join(ROOT,'config/model-catalog.json'))));
const dir=path.join(ROOT,'evidence/cli-live',unique('infrastructure'));await fs.mkdir(dir,{recursive:true});
await writeNew(path.join(ROOT,'evidence/cli-live/INFRASTRUCTURE_CALL_STARTED.json'),{mode:'live-infrastructure-only',experimental_attempt:false,created_at:new Date().toISOString(),directory:path.relative(ROOT,dir)});
const prompt=JSON.stringify({packet:{report:'Teste de infraestrutura, sem aplicação, sem bug e sem coleta experimental. Responda somente com a ação finish e os demais campos vazios, exceto reason: infraestrutura verificada.',categories:[]},history:[],observation:{text:'Nenhuma aplicação é usada neste teste.',elements:[],files:[]}});
const start=performance.now();let result;
try{result=await decideCLI(p,await fs.readFile(path.join(ROOT,'config/instructions.txt'),'utf8'),prompt,16000,90000,{dir});}
catch(e){result={transport_error:e.message,unmeasured_consumption:true};}
const validation={mode:'live-infrastructure-only',experimental_attempt:false,experimental_cells_executed:0,cli_invocations:1,passed:!result.transport_error&&result.decision?.type==='finish'&&result.native_tool_calls===0&&!!result.usage,model:p.model,reasoning_effort:p.reasoning_effort,duration_ms:Math.round(performance.now()-start),result};
await writeNew(path.join(dir,'validation.json'),validation);console.log(JSON.stringify({directory:dir,...validation}));assert(validation.passed);
