import {actionSchema,validateAction} from './core.mjs';
import {decideCLI} from './model-cli.mjs';
export function requestBody(p,instructions,prompt,remainingOutput){
  return {model:p.model,reasoning:{effort:p.reasoning_effort},instructions,input:prompt,tools:[],store:false,max_output_tokens:Math.min(p.limits.output_tokens_per_call,remainingOutput),text:{format:{type:'json_schema',name:'browser_action',strict:true,schema:actionSchema}}};
}
export function parseResponse(data){
  const usage=data.usage?{input:data.usage.input_tokens,cached_input:data.usage.input_tokens_details?.cached_tokens??0,output:data.usage.output_tokens}:null;
  if(!usage||Object.values(usage).some(x=>!Number.isInteger(x)||x<0))throw Error('Missing/invalid provider usage');
  if(data.output?.some(x=>!['message','reasoning'].includes(x.type)))throw Error('Unexpected provider tool output');
  const raw=data.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('');
  if(data.status!=='completed')return {decision:null,usage,response_id:data.id,resolved_model:data.model??null,status:data.status,invalid_reason:'incomplete_model_output'};
  try{return {decision:validateAction(JSON.parse(raw)),usage,response_id:data.id,resolved_model:data.model??null,status:data.status};}
  catch{return {decision:null,usage,response_id:data.id,resolved_model:data.model??null,status:data.status,invalid_reason:'invalid_model_action'};}
}
export async function decide(p,instructions,prompt,remainingOutput,timeout){
  return decideCLI(p,instructions,prompt,remainingOutput,timeout,arguments[5]??{});
}
export async function decideAPI(p,instructions,prompt,remainingOutput,timeout){
  if(!process.env.OPENAI_API_KEY)throw Error('OPENAI_API_KEY not configured; no model call made');
  const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify(requestBody(p,instructions,prompt,remainingOutput)),signal:AbortSignal.timeout(Math.max(1,Math.floor(timeout)))});
  if(!response.ok)throw Error(`Provider HTTP ${response.status}`);
  return parseResponse(await response.json());
}
