import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {ROOT,protocol,plan,packet,sanitize,validateAction,writeNew,unique,acquireLock} from '../scripts/core.mjs';
import {requestBody,parseResponse,decide} from '../scripts/model-api.mjs';
import {resumeDecision} from '../scripts/run.mjs';
import {evaluate} from '../scripts/oracle.mjs';
import {uploadFixture} from './oracle-fixtures.mjs';
const p=await protocol();
test('48 unique cells, balanced repetitions, reproducible seed and shuffled blocks',()=>{
  const rows=plan(p);assert.equal(rows.length,48);assert.equal(new Set(rows.map(x=>x.cell_id)).size,48);assert.deepEqual(rows,plan(p));
  for(const c of p.cases)for(let r=1;r<=3;r++){const block=rows.filter(x=>x.case_id===c.id&&x.repetition===r);assert.equal(block.length,8);assert.equal(new Set(block.map(x=>x.configuration)).size,8);}
  assert.notDeepEqual(rows.map(x=>x.configuration),plan({...p,seed:'different'}).map(x=>x.configuration));
});
test('all eight packets contain exactly authorized categories, no researcher notes',()=>{
  const records={A:[{marker:'A'}],B:[{marker:'B'}],C:[{marker:'C'}],notes:'PRIVATE_ORACLE'};
  for(const config in p.configurations){const data=packet(p,p.cases[0],config,records);assert.deepEqual(data.categories.map(x=>x.category),p.configurations[config]);assert(!JSON.stringify(data).includes('PRIVATE_ORACLE'));assert.deepEqual(Object.keys(data),['report','categories']);for(const k of ['A','B','C'])assert.equal(JSON.stringify(data).includes(`"marker":"${k}"`),p.configurations[config].includes(k));}
});
test('sensitive records are recursively redacted',()=>{
  const out=JSON.stringify(sanitize({authorization:'Bearer abc',nested:[{accessToken:'abc',password:'abc',message:'Bearer abc test@example.org eyJabc.abc.abc'}]}));assert(!out.includes('abc'));assert(!out.includes('test@example.org'));
});
test('broker rejects script, path traversal, arbitrary keys and unknown action types',()=>{
  for(const a of [{type:'evaluate',target:'1',value:'alert(1)',reason:''},{type:'upload',target:'1',value:'../oracle.mjs',reason:''},{type:'press',target:'1',value:'Control+L',reason:''},{type:'click',target:'1',value:'',reason:'',url:'file:///secret'}])assert.throws(()=>validateAction(a));
});
test('model transport exposes no tools, file IDs, prior responses or internal case configuration',()=>{
  const apiProtocol=structuredClone(p);apiProtocol.limits.output_tokens_per_call=2000;
  const body=requestBody(apiProtocol,'constant instructions','only public text',15);assert.deepEqual(body.tools,[]);assert.equal(body.store,false);assert.equal(body.max_output_tokens,15);assert.equal(body.reasoning.effort,'low');assert(!('previous_response_id'in body));assert(!('attachments'in body));assert(!JSON.stringify(body).includes('github.com'));
});
test('provider usage keeps cached input as a subset and rejects hidden tool calls',()=>{
  const value={status:'completed',id:'synthetic-test-only',usage:{input_tokens:100,input_tokens_details:{cached_tokens:60},output_tokens:10},output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({type:'finish',target:'',value:'',reason:''})}]}]};
  assert.deepEqual(parseResponse(value).usage,{input:100,cached_input:60,output:10});assert.throws(()=>parseResponse({...value,output:[{type:'function_call'}]}));assert.throws(()=>parseResponse({...value,usage:null}));
});
test('fractional remaining deadline works with an offline provider stub',async()=>{
  const previousFetch=globalThis.fetch,previousKey=process.env.OPENAI_API_KEY;
  try{
    process.env.OPENAI_API_KEY='synthetic-offline-test';
    globalThis.fetch=async(url,options)=>{assert.equal(url,'https://api.openai.com/v1/responses');assert(options.signal instanceof AbortSignal);return {ok:true,json:async()=>({status:'completed',id:'offline',model:p.model,usage:{input_tokens:1,output_tokens:1},output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({type:'finish',target:'',value:'',reason:''})}]}]})};};
    const result=await decide(p,'test','test',100,1500.625);assert.equal(result.decision.type,'finish');
  }finally{globalThis.fetch=previousFetch;if(previousKey===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=previousKey;}
});
test('evidence is write-once and concurrent run lock excludes another runner',async()=>{
  const dir=path.join(ROOT,'.cache/tests',unique('append-only'));await fs.mkdir(dir,{recursive:true});const file=path.join(dir,'evidence.json');await writeNew(file,{first:1});await assert.rejects(()=>writeNew(file,{second:2}));assert.deepEqual(JSON.parse(await fs.readFile(file)),{first:1});const release=await acquireLock(path.join(dir,'lock'));await assert.rejects(()=>acquireLock(path.join(dir,'lock')));await release();
});
test('resume never reruns valid failures; invalid attempts need explicit replacement',()=>{
  assert.equal(resumeDecision([{result:{valid:true,classification:'unsuccessful'}}],true),'skip');assert.throws(()=>resumeDecision([{result:null}],false));assert.equal(resumeDecision([{result:{valid:false}}],true),'run');assert.equal(resumeDecision([],false),'run');
});
test('oracle cannot declare success from agent text or unrelated HTTP error',()=>{
  for(const c of p.cases){assert.equal(evaluate(c.id,[],[]).classification,'unsuccessful');assert.equal(evaluate(c.id,[],[{endpoint:'/Other/Error',status:400,response_json:{message:'type is required'}}]).classification,'unsuccessful');}
});
test('upload oracle recognizes actual RPC envelope and distinguishes missing UI evidence',()=>{
  const {network:[request],observations}=uploadFixture();
  assert.equal(evaluate('memos-5642',observations,[request]).classification,'complete');
  assert.equal(evaluate('memos-5642',[],[request]).classification,'partial');
  assert.equal(evaluate('memos-5642',observations,[{...request,status:500}]).classification,'unsuccessful');
  assert.equal(evaluate('memos-5642',observations,[{...request,response_json:{code:'internal',message:'type is required'}}]).classification,'unsuccessful');
});
