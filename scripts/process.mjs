import {spawn} from 'node:child_process';
export async function stopTree(pid){
  if(!pid)return;
  if(process.platform==='win32')await new Promise(resolve=>{const p=spawn('taskkill',['/PID',String(pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});p.once('error',resolve);p.once('close',resolve);});
  else {try{process.kill(-pid,'SIGKILL');}catch{}}
}
export async function command(executable,args,{cwd,input,timeout=90000,onEvent,env}={}){
  const child=spawn(executable,args,{cwd,env,windowsHide:true,detached:process.platform!=='win32',stdio:['pipe','pipe','pipe']});
  child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');
  const start=performance.now();let stdout='',stderr='',pending='',killed=false,launchError=null,eventError=null,chain=Promise.resolve();
  child.stdout.on('data',d=>{
    stdout+=d;pending+=d;if(stdout.length>8000000){killed=true;stopTree(child.pid);}
    let end;while((end=pending.indexOf('\n'))>=0){const line=pending.slice(0,end);pending=pending.slice(end+1);if(onEvent&&line.trim())chain=chain.then(()=>onEvent(line)).catch(e=>{eventError=e.message;stopTree(child.pid);});}
  });
  child.stderr.on('data',d=>{stderr+=d;if(stderr.length>1000000){killed=true;stopTree(child.pid);}});
  child.stdin.on('error',()=>{});child.stdin.end(input??'');
  const timer=setTimeout(()=>{killed=true;stopTree(child.pid);},Math.max(1,Math.floor(timeout)));
  const code=await new Promise(resolve=>{child.once('error',e=>{launchError=e.message;resolve(null);});child.once('close',resolve);});
  clearTimeout(timer);await chain;return {code,stdout,stderr,killed,launchError,eventError,duration_ms:Math.round(performance.now()-start)};
}
