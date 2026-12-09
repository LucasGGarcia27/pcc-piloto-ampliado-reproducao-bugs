import fs from 'node:fs/promises';
import path from 'node:path';
import {ROOT,protocol,readJSON,writeNew,unique,hash} from './core.mjs';
import {command} from './process.mjs';
export async function preflight(){
  const p=await protocol(),cli=await readJSON(path.join(ROOT,'config/cli.json'));
  const version=await command(cli.executable,['--version'],{timeout:15000});
  const login=await command(cli.executable,['login','status'],{timeout:15000});
  const catalog=await readJSON(path.join(ROOT,'config/model-catalog.json'));
  const model=catalog.models.find(x=>x.slug===p.model);
  const binary_ok=hash(await fs.readFile(cli.executable))===cli.sha256;
  const version_ok=version.code===0&&version.stdout.trim()==='codex-cli '+cli.version;
  const authenticated=login.code===0&&/Logged in using ChatGPT/i.test(login.stdout+login.stderr);
  const low_supported=model?.supported_reasoning_levels?.some(x=>x.effort===p.reasoning_effort)===true;
  const result={checked_at:new Date().toISOString(),ready:binary_ok&&version_ok&&authenticated&&low_supported,transport:p.transport,model:p.model,reasoning_effort:p.reasoning_effort,binary_ok,version_ok,authenticated_with_chatgpt:authenticated,low_supported,inference_calls:0,credentials_read_or_copied:false,api_key_required:false,note:'Uses normal CLI auth status only; no credential contents collected.'};
  await writeNew(path.join(ROOT,'evidence/preflight',unique('cli-status')+'.json'),result);
  return result;
}
if(process.argv[1]===path.join(ROOT,'scripts/preflight.mjs'))preflight().then(r=>{console.log(JSON.stringify(r));process.exitCode=r.ready?0:1;}).catch(e=>{console.error(e.message);process.exitCode=1;});
