import {startMemos,loginPage,privateState} from './memos.mjs';
const adapters={memos:{start:startMemos,login:loginPage,state:privateState}};
export function adapterFor(p,caseId){
  const c=p.cases.find(x=>x.id===caseId);const app=c&&p.applications[c.application];const adapter=app&&adapters[app.adapter];
  if(!adapter)throw Error('No validated application adapter for '+caseId);return adapter;
}
