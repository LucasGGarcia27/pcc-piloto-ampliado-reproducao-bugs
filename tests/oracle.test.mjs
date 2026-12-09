import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate} from '../scripts/oracle.mjs';
import {listShape} from '../scripts/rpc-shape.mjs';
import {searchFixture,uploadFixture} from './oracle-fixtures.mjs';
const check=(data,which='memos-5559')=>evaluate(which,data.observations,data.network);
test('positive search accepts complete protobuf JSON {}, exact queries, stable UI and same intact fixture',()=>assert.equal(check(searchFixture()).classification,'complete'));
test('search supports the actual Memos URI encoding exactly once beyond URLSearchParams decoding',()=>{const f=searchFixture();for(const [i,q]of ['блины','Блины'].entries())f.observations[i].state.url='http://127.0.0.1:5281/?filter='+encodeURIComponent('contentSearch:'+encodeURIComponent(q));assert.equal(check(f).classification,'complete');f.observations[0].state.url='http://127.0.0.1:5281/?filter=%';assert.equal(check(f).complete,false);});
test('partial search requires a proved lowercase empty result, not an absent response',()=>{const f=searchFixture();f.network.pop();f.observations.pop();assert.equal(check(f).classification,'partial');});
for(const [label,change]of [
  ['missing body',f=>{delete f.network[0].response_json;f.network[0].body_state='unavailable';}],
  ['JSON null',f=>{f.network[0].response_json=null;}],
  ['array instead of response',f=>{f.network[0].response_json=[];}],
  ['memos null',f=>{f.network[0].response_json={memos:null};}],
  ['memos not array',f=>{f.network[0].response_json={memos:'unavailable'};}],
  ['unexpected error envelope',f=>{f.network[0].response_json={error:'unavailable'};}],
  ['incomplete pagination',f=>{f.network[0].response_json={nextPageToken:'more'};}],
  ['pending body',f=>{f.network[0].body_state='pending';}],
  ['non-JSON',f=>{f.network[0].body_state='non_json';}],
  ['no successful status',f=>{f.network[0].status=503;}],
])test('ambiguous search: '+label,()=>{const f=searchFixture();change(f);const r=check(f);assert.equal(r.complete,false);assert.equal(r.classification,'unsuccessful');assert.equal(r.ambiguous,true);});
for(const [label,change]of [
  ['fixture deleted before query',f=>{f.observations[0].before.fixture.present=false;}],
  ['fixture deleted after query',f=>{f.observations[0].state.fixture.present=false;}],
  ['fixture content changed',f=>{f.observations[0].state.fixture.unchanged=false;}],
  ['different memo with same text',f=>{f.network[1].response_json.memos=[{...f.network[1].response_json.memos[0],name:'memos/recreated'}];}],
  ['extra false filter',f=>{f.network[0].request_json.filter+=' && false';}],
  ['unrelated request method',f=>{f.network[0].method='GET';}],
  ['stale mismatching URL',f=>{f.observations[0].state.url='http://127.0.0.1:5281/';}],
  ['UI contains reference in lowercase search',f=>{f.observations[0].state.text='PCC receita de teste';}],
  ['response later than UI snapshot',f=>{f.network[0].response_t_ms=70;}],
  ['UI not settled',f=>{f.observations[0].state.stable=false;}],
  ['pending competing search',f=>{f.observations[0].state.boundary_end.pending_search_orders=[3];}],
  ['request during snapshot',f=>{f.observations[0].state.boundary_end.last_business_order=3;}],
  ['superseding unrelated search',f=>{f.network.splice(1,0,{order:3,t_ms:51,method:'POST',endpoint:'/memos.api.v1.MemoService/ListMemos'});f.observations[0].state.boundary_start.last_business_order=3;f.observations[0].state.boundary_end.last_business_order=3;}],
])test('search rejects alternative trajectory: '+label,()=>{const f=searchFixture();change(f);assert.equal(check(f).complete,false);});
test('positive upload requires matched action, unchanged draft and available attachment list',()=>assert.equal(check(uploadFixture(),'memos-5642').classification,'complete'));
for(const [label,change]of [
 ['unavailable attachments',f=>{f.observations[0].state.attachments={available:false};}],
 ['persisted attachment',f=>{f.observations[0].state.attachments.items=[{name:'attachments/1',filename:'exemplo.ps1'}];}],
 ['draft replaced after failure',f=>{f.observations[0].state.inputs[0].value='new unrelated draft';}],
 ['old error followed by unrelated action',f=>{f.observations[0].action_number=4;}],
 ['response after UI',f=>{f.network[0].response_t_ms=31;}],
])test('upload rejects false full reproduction: '+label,()=>{const f=uploadFixture();change(f);assert.equal(check(f,'memos-5642').classification,'partial');});
test('unavailable upload body is ambiguous, never a qualifying native error',()=>{const f=uploadFixture();f.network[0].body_state='unavailable';const r=check(f,'memos-5642');assert.equal(r.classification,'unsuccessful');assert(r.ambiguous);});
test('different upload errors and MIME/filename changes do not prove this bug',()=>{for(const change of [f=>f.network[0].status=500,f=>f.network[0].request_json.attachment.type='text/plain',f=>f.network[0].request_json.attachment.filename='controle.txt']){const f=uploadFixture();change(f);assert.equal(check(f,'memos-5642').classification,'unsuccessful');}});
test('private list parsing accepts only complete typed protobuf JSON',()=>{assert(listShape({},'memos').ok);assert(listShape({memos:[]},'memos').ok);for(const value of [undefined,null,[],{memos:[{}]},{memos:[{name:'x'}]},{attachments:null},{error:'bad'}])assert.equal(listShape(value,'memos').ok,false);});
