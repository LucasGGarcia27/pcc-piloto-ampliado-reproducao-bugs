const memo={name:'memos/reference-id',content:'Блины\nPCC receita de teste'};
export function searchFixture(){
  const fixture={...memo,present:true,unchanged:true};
  const request=(order,q,items)=>({order,action_id:order,t_ms:order*40,endpoint:'/memos.api.v1.MemoService/ListMemos',method:'POST',request_json:{filter:`creator_id == 1 && content.contains(${JSON.stringify(q)})`},status:200,body_state:'parsed',response_t_ms:order*40+10,response_json:items.length?{memos:items}:{}});
  const network=[request(1,'блины',[]),request(2,'Блины',[memo])];
  const observations=network.map((r,i)=>({action_number:i+1,before:{fixture:{...fixture}},state:{url:'http://127.0.0.1:5281/?filter='+encodeURIComponent('contentSearch:'+(i?'Блины':'блины')),text:i?memo.content:'No memos',fixture:{...fixture},stable:true,snapshot_start_ms:r.response_t_ms+2,ui_captured_ms:r.response_t_ms+4,boundary_start:{last_business_order:r.order,pending_search_orders:[]},boundary_end:{last_business_order:r.order,pending_search_orders:[]}}}));
  return {network,observations};
}
export function uploadFixture(){
  return {network:[{order:1,action_id:3,t_ms:12,endpoint:'/memos.api.v1.AttachmentService/CreateAttachment',method:'POST',request_json:{attachment:{filename:'exemplo.ps1'}},status:400,body_state:'parsed',response_t_ms:20,response_json:{code:'invalid_argument',message:'rpc error: code = InvalidArgument desc = type is required'}}],observations:[{action_number:3,before:{ui_captured_ms:10,inputs:[{type:'textarea',value:'draft'}]},state:{stable:true,snapshot_start_ms:25,ui_captured_ms:30,inputs:[{type:'textarea',value:'draft'}],attachments:{available:true,items:[]}}}]};
}
