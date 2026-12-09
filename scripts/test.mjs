import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {ROOT,unique,writeNew} from './core.mjs';
const name=unique('tests')+'.log';let output='';
const tests=(await fs.readdir(path.join(ROOT,'tests'))).filter(x=>x.endsWith('.test.mjs')).sort().map(x=>path.join(ROOT,'tests',x));
const child=spawn(process.execPath,['--test',...tests],{windowsHide:true});
child.stdout.on('data',d=>{output+=d;process.stdout.write(d);});child.stderr.on('data',d=>{output+=d;process.stderr.write(d);});
const code=await new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',resolve);});
await writeNew(path.join(ROOT,'evidence/tests',name),output);
// Only an index is mutable; each test log remains append-only. Forbidden after protocol freeze.
if(!await fs.stat(path.join(ROOT,'frozen/manifest.json')).catch(()=>null))await fs.writeFile(path.join(ROOT,'evidence/tests/latest.json'),JSON.stringify({exit_code:code,log:name,experimental_model_calls:0},null,2));
process.exitCode=code;
