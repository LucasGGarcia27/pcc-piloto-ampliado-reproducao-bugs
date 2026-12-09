import fs from 'node:fs/promises';
import path from 'node:path';
import {ROOT,readJSON,writeNew,append,sanitize,sleep,validateAction} from './core.mjs';
import {launch,newContext,capture,observe,act} from './browser.mjs';
import {adapterFor} from './adapters.mjs';
import {evaluate} from './oracle.mjs';
import {decide} from './model.mjs';
import {collectionIdentity,compareIdentity} from './identity.mjs';

export async function trial(p,row,dir,packet,{decisionProvider=decide}={}){
  const setupStart=performance.now();let start,server,browser,context,monitor,lastIdentity;
  const observations=[],history=[],threads=new Set(),experimental=decisionProvider===decide;
  const result={...row,revision:p.revision,attempt_id:path.basename(dir),mode:experimental?'experimental':'deterministic-infrastructure-test',transport:p.transport,model_requested:p.model,reasoning_effort:p.reasoning_effort,resolved_model:null,identity_evidence:null,valid:false,classification:null,actions_attempted:0,decision_calls:0,cli_invocations:0,model_calls:experimental?null:0,observed_model_turns:0,completed_model_turns:0,provider_requests_observable:!experimental,tokens:{input:0,cached_input:0,output:0},raw_cli_usage:[],unmeasured_consumption:false,provider_request_count_unknown:experimental,time_to_oracle_ms:null,termination:null,infrastructure_failures:[]};
  const journal=path.join(dir,'journal.jsonl');let modelInFlight=false;
  const checkpoint=async(number,oracle)=>writeNew(path.join(dir,'checkpoint-'+number+'.json'),{classification:oracle.classification,oracle,time_to_oracle_ms:result.time_to_oracle_ms,metrics:result,observations,records:await monitor.flush()});
  try{
    await fs.mkdir(path.join(dir,'workspace'));await writeNew(path.join(dir,'workspace/packet.json'),packet);
    const adapter=adapterFor(p,row.case_id);server=await adapter.start(p,dir);browser=await launch();result.browser=browser.version();
    const session=await newContext(browser,p,server.origin);context=session.context;const page=session.page;
    await adapter.login(page,server.origin);monitor=capture(page);await page.reload();await page.getByText('PCC receita de teste',{exact:false}).waitFor();
    const instructions=await fs.readFile(path.join(ROOT,'config/instructions.txt'),'utf8');
    await monitor.flush();await writeNew(path.join(dir,'initial-state.json'),await adapter.state(page,server,monitor));
    start=performance.now();result.setup_ms=Math.round(start-setupStart);result.valid=true;
    await checkpoint(0,{classification:'unsuccessful'});await append(journal,{event:'ready',wall_time:new Date().toISOString(),setup_ms:result.setup_ms});process.send?.({event:'ready'});
    while(true){
      if(performance.now()-start>=p.limits.trial_ms){result.termination='time_limit';break;}
      if(result.actions_attempted>=p.limits.actions){result.termination='action_limit';break;}
      if(result.decision_calls>=p.limits.model_calls){result.termination='decision_limit';break;}
      const remainingOutput=p.limits.output_tokens_total-result.tokens.output;
      if(remainingOutput<=0){result.termination='soft_output_token_limit';break;}
      const observation=await observe(page);
      try{
        const prompt=JSON.stringify({packet,history,observation:observation.public});
        if(prompt.length>p.limits.input_characters){result.termination='input_limit';break;}
        const n=++result.decision_calls;
        await writeNew(path.join(dir,'prompt-'+n+'.json'),prompt);
        if(experimental)result.cli_invocations++;modelInFlight=experimental;
        await append(journal,{event:experimental?'model_started':'scripted_decision_started',n,transport:p.transport});
        const response=await decisionProvider(p,instructions,prompt,remainingOutput,Math.max(1,Math.floor(Math.min(p.limits.decision_ms,p.limits.trial_ms-(performance.now()-start)))),{dir:path.join(dir,'cli-'+n)});
        await writeNew(path.join(dir,'decision-'+n+'.json'),response);
        if(response.usage){for(const k of Object.keys(result.tokens))result.tokens[k]+=response.usage[k];}else if(experimental)result.unmeasured_consumption=true;
        result.raw_cli_usage.push(response.raw_usage??null);
        result.observed_model_turns+=response.observed_turns??0;result.completed_model_turns+=response.completed_turns??0;
        result.unmeasured_consumption||=!!response.unmeasured_consumption;
        await append(journal,{event:experimental?'model_completed':'scripted_decision_completed',n,usage:response.usage??null,raw_usage:response.raw_usage??null,observed_turns:response.observed_turns??0,completed_turns:response.completed_turns??0,thread_id:response.thread_id??null,identity:response.identity??null,unmeasured_consumption:!!response.unmeasured_consumption});
        modelInFlight=false;
        if(response.transport_error==='cli_timeout'){result.termination=performance.now()-start>=p.limits.trial_ms?'time_limit':'decision_time_limit';result.unmeasured_consumption=true;result.censored_last_action=true;break;}
        if(response.transport_error)throw Error(response.transport_error);
        if(experimental){
          if(!response.identity||!response.usage)throw Error('Required identity or usage not observable');
          if(lastIdentity)compareIdentity(lastIdentity,response.identity);
          await collectionIdentity(response.identity);lastIdentity=response.identity;
          result.resolved_model=response.resolved_model??null;result.identity_evidence=response.identity_evidence;
          if(threads.has(response.thread_id))throw Error('CLI thread reused within attempt');
          threads.add(response.thread_id);
          if(!/^[a-f0-9-]{20,}$/i.test(response.thread_id))throw Error('Missing or malformed CLI thread ID');
          await writeNew(path.join(ROOT,'collection-threads',response.thread_id+'.json'),{attempt_id:result.attempt_id,decision:n});
        }
        if(result.tokens.output>=p.limits.output_tokens_total){result.termination='soft_output_token_limit';break;}
        if(!response.decision){result.termination=response.invalid_reason??'invalid_model_action';break;}
        let a;try{a=validateAction(response.decision);}catch{result.termination='invalid_model_action';break;}
        if(a.type==='finish'){result.termination='agent_finish';break;}
        await monitor.flush();const before=await adapter.state(page,server,monitor);
        result.actions_attempted++;await append(journal,{event:'action_started',n:result.actions_attempted,action:a});
        let error=null;
        try{await monitor.action(a.type,observation.public.elements.find(e=>e.id===a.target)?.name||a.target,a.value,()=>act(page,observation,a));}
        catch(e){error=sanitize(e.message);}
        history.push({action:a,error:error?'Ação não executada: operação ou alvo indisponível.':null});
        await sleep(300);await monitor.flush();
        observations.push({action_number:result.actions_attempted,t_ms:monitor.ms(),before,state:await adapter.state(page,server,monitor)});
        const oracle=evaluate(row.case_id,observations,monitor.B);
        if(oracle.complete&&result.time_to_oracle_ms===null)result.time_to_oracle_ms=Math.round(performance.now()-start);
        await checkpoint(result.actions_attempted,oracle);await append(journal,{event:'action_completed',n:result.actions_attempted,error,oracle});
        if(oracle.ambiguous)throw Error('Oracle evidence unavailable or incomplete; attempt cannot be scored');
        await page.screenshot({path:path.join(dir,'action-'+result.actions_attempted+'.png')});
      }finally{await observation.dispose();}
    }
    const final=evaluate(row.case_id,observations,monitor.B);result.classification=final.classification;result.oracle=final;
    if(final.ambiguous)throw Error('Oracle evidence is ambiguous');
  }catch(e){
    result.valid=false;result.classification=null;result.termination='infrastructure_failure';result.infrastructure_failures.push(sanitize(e.stack));result.unmeasured_consumption||=modelInFlight;
    await append(journal,{event:'infrastructure_failure',message:sanitize(e.message),unmeasured_consumption:result.unmeasured_consumption});
  }finally{
    result.duration_ms=start?Math.round(performance.now()-start):null;
    try{
      if(monitor)await writeNew(path.join(dir,'records.json'),await monitor.flush());
      await writeNew(path.join(dir,'observations.json'),observations);
    }catch(e){result.valid=false;result.classification=null;result.termination='evidence_failure';result.infrastructure_failures.push(sanitize(e.message));}
    for(const cleanup of [()=>context?.close(),()=>browser?.close(),()=>server?.close()]){
      try{await cleanup();}catch(e){result.valid=false;result.classification=null;result.termination='cleanup_failure';result.infrastructure_failures.push(sanitize(e.message));}
    }
    result.total_wall_ms=Math.round(performance.now()-setupStart);
  }
  await writeNew(path.join(dir,'result.json'),result);return result;
}
if(process.argv.includes('--worker')){
  const dir=path.resolve(process.argv.at(-1));const job=await readJSON(path.join(dir,'job.json'));
  await trial(job.protocol,job.row,dir,job.packet);
}
