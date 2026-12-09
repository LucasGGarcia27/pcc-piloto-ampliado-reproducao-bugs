// The only model endpoint used here is a local unauthenticated HTTP stub.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,protocol,writeNew,unique,actionSchema} from './core.mjs';
import {decideCLI} from './model-cli.mjs';
const p=await protocol(),dir=path.join(ROOT,'evidence/cli-contract',unique('offline'));await fs.mkdir(dir,{recursive:true});
const requests=[];
const canary='PRIVATE_ORACLE_CANARY_'+unique('private');
const canaryParent=path.join(ROOT,'.cache/cli-workspaces');await fs.mkdir(canaryParent,{recursive:true});
await fs.writeFile(path.join(canaryParent,'AGENTS.md'),canary,{flag:'wx'}).catch(e=>{if(e.code!=='EEXIST')throw e;});
const existingCanary=await fs.readFile(path.join(canaryParent,'AGENTS.md'),'utf8');
const decision={type:'finish',target:'',value:'',reason:'offline contract fixture'};
const text=JSON.stringify(decision);
const server=http.createServer(async(req,res)=>{
  if(req.method!=='POST'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({models:[]}));return;}
  let data='';for await(const chunk of req)data+=chunk;
  const body=JSON.parse(data);requests.push(body);await writeNew(path.join(dir,`request-${requests.length}.json`),body);
  const item={id:'msg_offline',type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text,annotations:[]}]};
  const response={id:'resp_offline',object:'response',created_at:1,model:p.model,status:'completed',output:[item],usage:{input_tokens:100,input_tokens_details:{cached_tokens:40},output_tokens:20,output_tokens_details:{reasoning_tokens:0},total_tokens:120}};
  const events=[['response.created',{response:{...response,status:'in_progress',output:[],usage:null}}],['response.output_item.added',{output_index:0,item:{...item,status:'in_progress',content:[]}}],['response.content_part.added',{item_id:item.id,output_index:0,content_index:0,part:{type:'output_text',text:'',annotations:[]}}],['response.output_text.delta',{item_id:item.id,output_index:0,content_index:0,delta:text}],['response.output_text.done',{item_id:item.id,output_index:0,content_index:0,text}],['response.output_item.done',{output_index:0,item}],['response.completed',{response}]];
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'});
  for(const [type,value]of events)res.write(`event: ${type}\ndata: ${JSON.stringify({type,...value})}\n\n`);res.end();
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let result;
try{result=await decideCLI(p,await fs.readFile(path.join(ROOT,'config/instructions.txt'),'utf8'),'Teste local sem aplicação: devolva finish.',16000,60000,{dir:path.join(dir,'invocation'),provider:`http://127.0.0.1:${server.address().port}/v1`});}
finally{await new Promise(resolve=>server.close(resolve));}
const tools=requests.flatMap(r=>[...(r.tools??[]),...(r.input??[]).filter(x=>x.type==='additional_tools').flatMap(x=>x.tools??[])]);
const canary_absent=requests.every(r=>!JSON.stringify(r).includes(existingCanary));
const expected_model_and_effort=requests.every(r=>r.model===p.model&&r.reasoning?.effort===p.reasoning_effort);
const validation={passed:requests.length===1&&tools.length===0&&canary_absent&&expected_model_and_effort&&!result.transport_error&&result.decision?.type==='finish',external_model_calls:0,local_stub_requests:requests.length,canary_absent,expected_model_and_effort,tool_names:tools.map(t=>t.name??t.type),result};
await writeNew(path.join(dir,'validation.json'),validation);console.log(JSON.stringify({directory:dir,...validation}));
assert.equal(validation.passed,true,'CLI contract not satisfied; inspect local request/validation evidence');
