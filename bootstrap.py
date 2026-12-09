import pathlib,json,hashlib,shutil
root=pathlib.Path(__file__).resolve().parent
old=root.parent.parent
cli=pathlib.Path('[USER_HOME]/.vscode/extensions/openai.chatgpt-26.1007.21434-win32-x64/bin/windows-x86_64/codex.exe')
catalog=json.loads(pathlib.Path('[USER_HOME]/.codex/models_cache.json').read_text(encoding='utf-8'))
model=next(m for m in catalog['models'] if m['slug']=='gpt-6-astra')
def write(p,value):
 with (root/p).open('x',encoding='utf-8') as f:json.dump(value,f,ensure_ascii=False,indent=2)
write('config/model-catalog.json',{'models':[model]})
write('config/cli.json',{'executable':str(cli),'sha256':hashlib.file_digest(cli.open('rb'),'sha256').hexdigest(),'version':'0.162.0-alpha.17.2'})
p=json.loads((old/'config/protocol.json').read_text(encoding='utf-8'))
p['revision']='revisao-2';p['transport']='codex-cli';p['limits']['output_tokens_per_call']=None
p['token_control']={'per_call_hard_limit':False,'cumulative_output_limit':'soft after CLI usage is returned; may overshoot on last decision','provider_requests_exactly_observable':False}
p['revision_changes']=['CLI transport via saved CLI authentication, no credential extraction','Private oracle validation of complete JSON, fixture identity and temporal correlation','Metrics and cross-attempt identity guard']
(root/'config/protocol.json').write_text(json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
shutil.copy2(old/'scripts/model.mjs',root/'scripts/model-api.mjs')
write('baseline.json',{'prior_manifest_sha256':hashlib.sha256((old/'frozen/manifest.json').read_bytes()).hexdigest(),'prior_manifest':'../../frozen/manifest.json','prior_protocol_sha256':hashlib.sha256((old/'config/protocol.json').read_bytes()).hexdigest(),'unchanged_design':['cases','configurations','repetitions','seed','version','browser','reference_packet']})
print(json.dumps({'model':model['slug'],'low_supported':any(x['effort']=='low' for x in model['supported_reasoning_levels']),'revision':p['revision']}))
