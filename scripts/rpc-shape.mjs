// Protobuf JSON may omit a repeated field for an empty list. Only a parsed,
// successful, complete response with the expected shape can mean "empty".
export function listShape(value,field){
  if(!value||typeof value!=='object'||Array.isArray(value))return {ok:false,reason:'not_object'};
  const allowed=new Set([field,'nextPageToken']);
  if(Object.keys(value).some(k=>!allowed.has(k)))return {ok:false,reason:'unexpected_fields'};
  if('nextPageToken'in value&&(typeof value.nextPageToken!=='string'||value.nextPageToken!==''))return {ok:false,reason:'incomplete_pagination'};
  if(field in value&&!Array.isArray(value[field]))return {ok:false,reason:'not_array'};
  const items=value[field]??[];
  if(items.some(x=>!x||typeof x!=='object'||Array.isArray(x)||typeof x.name!=='string'||!x.name))return {ok:false,reason:'invalid_item'};
  if(field==='memos'&&items.some(x=>typeof x.content!=='string'))return {ok:false,reason:'invalid_memo'};
  if(field==='attachments'&&items.some(x=>typeof x.filename!=='string'))return {ok:false,reason:'invalid_attachment'};
  return {ok:true,items};
}
export function capturedList(record,field){
  if(record.status!==200||record.body_state!=='parsed'||!Number.isFinite(record.response_t_ms)||record.response_t_ms<record.t_ms)return {ok:false,reason:'unavailable_response'};
  return listShape(record.response_json,field);
}
