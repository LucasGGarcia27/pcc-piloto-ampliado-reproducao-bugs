import fs from 'node:fs/promises';
import path from 'node:path';
import {ROOT,readJSON,writeNew,unique} from './core.mjs';
import {PREVIOUS} from './runtime.mjs';
if(!process.argv.includes('--release-stale'))throw Error('Use --release-stale only after inspecting interrupted evidence');
const file=path.join(PREVIOUS,'experiment.lock'),lock=await readJSON(file);
let alive=true;try{process.kill(lock.pid,0);}catch(e){if(e.code==='ESRCH')alive=false;else throw e;}
if(alive)throw Error('Lock owner is alive; refusing to release');
await writeNew(path.join(ROOT,'evidence/recovery',unique('stale-lock')+'.json'),{old_lock:lock,action:'release_stale_lock',at:new Date().toISOString()});
await fs.unlink(file);console.log('Stale lock archived and released');
