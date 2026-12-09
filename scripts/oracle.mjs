import {capturedList} from './rpc-shape.mjs';
const SEARCH='/memos.api.v1.MemoService/ListMemos',UPLOAD='/memos.api.v1.AttachmentService/CreateAttachment';
const queryOf=r=>r.request_json?.filter;
const exactQuery=q=>`creator_id == 1 && content.contains(${JSON.stringify(q)})`;
function intact(s){return s?.fixture?.present===true&&s.fixture.unchanged===true&&typeof s.fixture.name==='string'&&s.fixture.content==='Блины\nPCC receita de teste';}
function settled(o,r,network){
  const s=o.state;
  if(!s?.stable||!Number.isFinite(s.snapshot_start_ms)||!Number.isFinite(s.ui_captured_ms)||r.response_t_ms>s.snapshot_start_ms)return false;
  if(s.boundary_start?.last_business_order!==s.boundary_end?.last_business_order||s.boundary_start?.pending_search_orders?.length||s.boundary_end?.pending_search_orders?.length)return false;
  const started=network.filter(x=>x.endpoint===SEARCH&&x.method==='POST'&&x.order<=s.boundary_end.last_business_order&&x.t_ms<=s.ui_captured_ms);
  return started.at(-1)?.order===r.order;
}
function hasQuery(s,q){try{const raw=new URL(s.url).searchParams.get('filter'),expected=`contentSearch:${q}`;return raw===expected||decodeURIComponent(raw)===expected;}catch{return false;}}
export function evaluate(caseId,observations,network){
  const ambiguity=[];let complete=false,partial=false,matched=[];
  if(caseId==='memos-5559'){
    const searches=network.filter(r=>r.endpoint===SEARCH&&r.method==='POST'&&['блины','Блины'].some(q=>queryOf(r)===exactQuery(q)));
    const evidence={lower:[],upper:[]};
    for(const r of searches){
      const parsed=capturedList(r,'memos');if(!parsed.ok){ambiguity.push({request:r.order,reason:parsed.reason});continue;}
      const lower=queryOf(r)===exactQuery('блины'),q=lower?'блины':'Блины';
      for(const o of observations){
        const s=o.state;
        if(!intact(o.before)||!intact(s)||o.before.fixture.name!==s.fixture.name||!settled(o,r,network)||!hasQuery(s,q))continue;
        if(lower&&parsed.items.length===0&&!s.text.includes('PCC receita de teste'))evidence.lower.push({request:r.order,memo:s.fixture.name});
        if(!lower&&parsed.items.some(m=>m.name===s.fixture.name&&m.content===s.fixture.content)&&s.text.includes('PCC receita de teste'))evidence.upper.push({request:r.order,memo:s.fixture.name});
      }
    }
    complete=evidence.lower.some(l=>evidence.upper.some(u=>u.memo===l.memo));partial=!complete&&evidence.lower.length>0;matched=evidence;
  }else if(caseId==='memos-5642'){
    const candidates=network.filter(r=>r.endpoint===UPLOAD&&r.method==='POST'&&r.request_json?.attachment?.filename==='exemplo.ps1'&&(r.request_json.attachment.type===undefined||r.request_json.attachment.type===''));
    const failures=[];
    for(const r of candidates){
      if(r.body_state!=='parsed'||!Number.isFinite(r.response_t_ms)){ambiguity.push({request:r.order,reason:'unavailable_response'});continue;}
      if(r.status===400&&r.response_json?.code==='invalid_argument'&&/^(?:rpc error: code = InvalidArgument desc = )?type is required$/.test(r.response_json.message))failures.push(r);
    }
    complete=observations.some(o=>{
      const s=o.state,b=o.before;
      if(!s?.stable||s.attachments?.available!==true||!Array.isArray(s.attachments.items)||!Array.isArray(b?.inputs)||!Array.isArray(s.inputs))return false;
      if(s.attachments.items.some(a=>a.filename==='exemplo.ps1'))return false;
      const draft=b.inputs.find(i=>i.type==='textarea'&&typeof i.value==='string'&&i.value.trim());
      if(!draft||!s.inputs.some(i=>i.type==='textarea'&&i.value===draft.value))return false;
      return failures.some(r=>r.action_id===o.action_number&&r.t_ms>=b.ui_captured_ms&&r.response_t_ms<=s.snapshot_start_ms);
    });
    partial=!complete&&failures.length>0;matched=failures.map(r=>r.order);
  }else throw Error('Unknown oracle: '+caseId);
  return {classification:complete?'complete':partial?'partial':'unsuccessful',complete,partial,ambiguous:ambiguity.length>0,ambiguity,matched,reason:complete?'Correlated native failure and verified private/UI state':partial?'Qualifying partial symptom only':ambiguity.length?'Evidence unavailable; never interpreted as empty':'No qualifying reproduction'};
}
