import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {ROOT,protocol,unique,writeNew,plan,readJSON} from './core.mjs';import {PREVIOUS} from './runtime.mjs';import {trial} from './worker.mjs';
const p=await protocol(),base=path.join(ROOT,'evidence/integration',unique('revision'));await fs.mkdir(base,{recursive:true});const results=[];
const modes=['upload','invalid-target','provider-error','action-limit','search-complete','search-partial','search-negative','output-limit','decision-timeout'];
const requested=process.argv.find(x=>x.startsWith('--modes='))?.slice(8).split(',')??modes;assert(requested.every(m=>modes.includes(m)));
for(const mode of requested){
  const search=mode.startsWith('search-'),caseId=search?'memos-5559':'memos-5642';
  const dir=path.join(base,mode);await fs.mkdir(dir);let step=0;
  const provider=async(_p,_instructions,prompt)=>{
    const payload=JSON.parse(prompt),{observation}=payload;
    assert.deepEqual(Object.keys(payload).sort(),['history','observation','packet']);
    assert(!/snapshot_start_ms|fixture_identity|initial_attachments|private-canary|oracle-review\.json|github\.com\/usememos/.test(prompt));
    assert.deepEqual(payload.packet.categories,[]);
    let action;
    if(mode==='provider-error')throw Error('INJECTED_INFRASTRUCTURE_TEST: provider unavailable');
    if(mode==='decision-timeout')return {decision:null,usage:null,transport_error:'cli_timeout',unmeasured_consumption:true};
    if(mode==='output-limit')return {decision:{type:'wait',target:'',value:'',reason:'synthetic output budget test'},usage:{input:100,cached_input:0,output:17000}};
    if(mode==='action-limit')action={type:'wait',target:'',value:'',reason:'scripted budget test'};
    else if(mode==='invalid-target')action=step++===0?{type:'click',target:'missing',value:'',reason:'scripted invalid target'}:{type:'finish',target:'',value:'',reason:'end'};
    else{
      let specs;
      if(!search)specs=[['fill',e=>e.tag==='textarea','PCC anexo'],['upload',e=>e.type==='file','exemplo.ps1'],['click',e=>e.name==='Save',''],['finish',()=>false,'']];
      else{
        const queries=mode==='search-negative'?['alpha','Alpha']:['блины','Блины'];
        specs=[['fill',e=>e.tag==='input'&&e.name==='Search memos...',queries[0]],['press',e=>e.tag==='input'&&e.name==='Search memos...','Enter']];
        if(mode!=='search-partial')specs.push(['click',e=>e.tag==='a'&&e.name==='',''],['fill',e=>e.tag==='input'&&e.name==='Search memos...',queries[1]],['press',e=>e.tag==='input'&&e.name==='Search memos...','Enter']);
        specs.push(['finish',()=>false,'']);
      }
      const [type,predicate,value]=specs[step++];const target=observation.elements.find(predicate)?.id??'';
      if(type!=='finish')assert(target,'Public control missing in scripted integration');
      action={type,target,value,reason:'deterministic public-observation integration'};
    }
    return {decision:action,usage:{input:0,cached_input:0,output:0},status:'scripted-infrastructure-test'};
  };
  const local=structuredClone(p);if(mode==='action-limit')local.limits.actions=2;
  const row=plan(p).find(x=>x.case_id===caseId&&x.configuration==='C0');const packet=await readJSON(path.join(PREVIOUS,'frozen/packets',caseId,'C0.json'));
  const result=await trial(local,row,dir,packet,{decisionProvider:provider});
  const expected=mode==='upload'||mode==='search-complete'?'complete':mode==='search-partial'?'partial':mode==='provider-error'?null:'unsuccessful';
  const passed=result.classification===expected&&result.valid===(mode!=='provider-error')&&result.model_calls===0&&(mode!=='action-limit'||result.actions_attempted===2&&result.termination==='action_limit')&&(mode!=='output-limit'||result.actions_attempted===0&&result.termination==='soft_output_token_limit'&&result.tokens.output===17000)&&(mode!=='decision-timeout'||result.actions_attempted===0&&result.termination==='decision_time_limit'&&result.unmeasured_consumption);
  results.push({mode,passed,expected,...result});console.log(JSON.stringify({mode,passed,expected,classification:result.classification,valid:result.valid,actions:result.actions_attempted,termination:result.termination}));
}
const summary={inference_calls:0,passed:results.every(x=>x.passed),results};await writeNew(path.join(base,'summary.json'),summary);console.log(JSON.stringify({directory:base,passed:summary.passed}));assert(summary.passed);
