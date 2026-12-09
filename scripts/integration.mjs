// Exercises the real broker and worker against upstream Memos, without a model.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,protocol,unique,writeNew,plan} from './core.mjs';
import {trial} from './worker.mjs';
const p=await protocol(),base=path.join(ROOT,'evidence/integration',unique('broker'));await fs.mkdir(base,{recursive:true});const results=[];
for(const mode of ['upload','invalid-target','provider-error','action-limit']){
  const dir=path.join(base,mode);await fs.mkdir(dir);let step=0;
  const provider=async(_p,_instructions,prompt)=>{
    const {observation}=JSON.parse(prompt);let action;
    if(mode==='provider-error')throw Error('INJECTED_TEST_ONLY: provider transport outage');
    if(mode==='action-limit')action={type:'wait',target:'',value:'',reason:'deterministic test'};
    else if(mode==='invalid-target')action=step++===0?{type:'click',target:'missing',value:'',reason:'test validation'}:{type:'finish',target:'',value:'',reason:'end'};
    else{
      const specs=[['fill',e=>e.tag==='textarea','PCC anexo'],['upload',e=>e.type==='file','exemplo.ps1'],['click',e=>e.name==='Save',''],['finish',()=>false,'']];
      const [type,predicate,value]=specs[step++];action={type,target:observation.elements.find(predicate)?.id||'',value,reason:'scripted infrastructure validation'};
    }
    return {decision:action,usage:{input:0,cached_input:0,output:0},status:'synthetic-test-only'};
  };
  const testProtocol=structuredClone(p);if(mode==='action-limit')testProtocol.limits.actions=2;
  const row=plan(p).find(x=>x.case_id==='memos-5642'&&x.configuration==='C0');
  const r=await trial(testProtocol,row,dir,{report:p.cases[0].report,categories:[]},{decisionProvider:provider});results.push({mode,...r});console.log(JSON.stringify({mode,...r}));
  assert.equal(r.model_calls,0);
  if(mode==='provider-error'){assert.equal(r.valid,false);assert.equal(r.classification,null);}
  else {assert(r.valid);if(mode==='upload')assert.equal(r.classification,'complete');if(mode==='action-limit'){assert.equal(r.actions_attempted,2);assert.equal(r.termination,'action_limit');}if(mode==='invalid-target'){assert.equal(r.actions_attempted,1);assert.equal(r.classification,'unsuccessful');}}
}
await writeNew(path.join(base,'summary.json'),{inference_calls:0,results});
