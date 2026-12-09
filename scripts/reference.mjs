import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,protocol,unique,writeNew,sleep,sanitize} from './core.mjs';
import {launch,newContext,capture,observe} from './browser.mjs';
import {startMemos,loginPage,privateState} from './memos.mjs';
import {evaluate} from './oracle.mjs';

export async function referenceOne(p,caseId,dir,{variant='affected',control='positive'}={}){
  await fs.mkdir(dir,{recursive:true});let server,browser,context,monitor;const observations=[];let result;
  const started=performance.now();
  try{
    server=await startMemos(p,dir,variant);browser=await launch();const session=await newContext(browser,p,server.origin);context=session.context;const page=session.page;
    await loginPage(page,server.origin);
    monitor=capture(page);await page.reload();await page.getByText('PCC receita de teste',{exact:false}).waitFor();
    async function snap(label){await sleep(250);await monitor.flush();observations.push({label,t_ms:monitor.ms(),state:await privateState(page,server)});await page.screenshot({path:path.join(dir,label+'.png'),fullPage:true});}
    await snap('initial');
    const action=(type,target,value,fn)=>monitor.action(type,target,value,fn);
    if(caseId==='memos-5642'){
      await action('fill','Memo editor','PCC anexo',()=>page.locator('textarea').first().fill('PCC anexo'));
      const file=control==='negative'?'controle.txt':'exemplo.ps1';
      await action('upload','File input',file,()=>page.locator('input[type=file]').first().setInputFiles(path.join(ROOT,'fixtures',file)));
      const response=page.waitForResponse(r=>r.url().endsWith('/CreateAttachment'));
      await action('click','Save','',()=>page.getByRole('button',{name:'Save',exact:true}).click());
      await response;await snap('after-upload');
    }else{
      const search=page.getByPlaceholder('Search memos');
      const queries=control==='negative'?['alpha','Alpha']:control==='partial'?['блины']:['блины','Блины'];
      for(let i=0;i<queries.length;i++){
        if(i){await action('click','Home','',()=>page.locator('a[href="/"]').first().click());await sleep(400);}
        await action('fill','Search memos',queries[i],()=>search.fill(queries[i]));
        const response=page.waitForResponse(r=>r.url().endsWith('/ListMemos')&&r.request().postData()?.includes(queries[i]));
        await action('press','Search memos','Enter',()=>search.press('Enter'));
        await response;await sleep(500);await snap('search-'+i);
      }
    }
    const records=await monitor.flush();const oracle=evaluate(caseId,observations,records.B);
    let controlPassed=null;
    if(caseId==='memos-5642'&&(control==='negative'||variant==='fixed')){
      const expected=control==='negative'?'controle.txt':'exemplo.ps1';
      controlPassed=observations.at(-1).state.attachments?.attachments?.some(a=>a.filename===expected)&&records.B.some(r=>r.endpoint.endsWith('/CreateMemo')&&r.status===200);
    }
    if(caseId==='memos-5559'&&control==='negative')controlPassed=['alpha','Alpha'].every(q=>records.B.some(r=>r.endpoint.endsWith('/ListMemos')&&r.request_json?.filter?.includes(q)&&r.response_json?.memos?.some(m=>m.content?.includes('PCC controle ASCII'))));
    if(control==='partial')controlPassed=oracle.classification==='partial';
    result={case_id:caseId,variant,control,control_passed:controlPassed,valid:true,...oracle,duration_ms:Math.round(performance.now()-started),browser:browser.version(),model_calls:0};
    await writeNew(path.join(dir,'records.json'),records);await writeNew(path.join(dir,'observations.json'),observations);
    // Browser UI only, no authenticated HAR/trace payloads are persisted.
    const o=await observe(page);await writeNew(path.join(dir,'public-final.json'),o.public);await o.dispose();
  }catch(e){result={case_id:caseId,variant,control,valid:false,classification:null,infrastructure_error:sanitize(e.stack),model_calls:0};if(monitor)await writeNew(path.join(dir,'records.json'),await monitor.flush()).catch(()=>{});}
  finally{await context?.close();await browser?.close();await server?.close();}
  await writeNew(path.join(dir,'result.json'),result);return result;
}
if(process.argv[1]===new URL(import.meta.url).pathname.slice(process.platform==='win32'?1:0).replaceAll('/',path.sep)){
  const p=await protocol(),batch=path.join(ROOT,'evidence/reference',unique('validation'));await fs.mkdir(batch,{recursive:true});const results=[];
  for(const c of p.cases){
    for(let r=1;r<=3;r++){
      const item=await referenceOne(p,c.id,path.join(batch,`${c.id}-r${r}`));results.push(item);console.log(JSON.stringify(item));if(!item.valid)break;
    }
    for(const control of ['negative',...(c.id==='memos-5559'?['partial']:[])]){const item=await referenceOne(p,c.id,path.join(batch,`${c.id}-${control}`),{control});results.push(item);console.log(JSON.stringify(item));}
    if(c.id==='memos-5642'){const item=await referenceOne(p,c.id,path.join(batch,`${c.id}-fixed`),{variant:'fixed'});results.push(item);console.log(JSON.stringify(item));}
  }
  await writeNew(path.join(batch,'summary.json'),results);console.log('Evidence: '+batch);
  assert.equal(results.length,10);assert(results.every(r=>r.valid));
  assert(results.filter(r=>r.variant==='affected'&&r.control==='positive').every(r=>r.complete));
  assert(results.filter(r=>r.control==='negative'||r.variant==='fixed').every(r=>!r.complete));
  assert.equal(results.find(r=>r.control==='partial').classification,'partial');
}
