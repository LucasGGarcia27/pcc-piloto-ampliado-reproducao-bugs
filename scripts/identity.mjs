import path from 'node:path';
import {ROOT,readJSON,writeNew} from './core.mjs';
export const identityFields=['transport','requested_model','reasoning_effort','cli_version','cli_sha256','catalog_sha256','effective_model','resolved_model'];
export function compareIdentity(expected,actual){for(const key of identityFields)if((expected[key]??null)!==(actual[key]??null))throw Error('Model/transport identity changed: '+key);}
export async function collectionIdentity(actual,file=path.join(ROOT,'collection-identity.json')){
  try{compareIdentity(await readJSON(file),actual);}
  catch(e){if(e.code!=='ENOENT')throw e;try{await writeNew(file,actual);}catch(error){if(error.code!=='EEXIST')throw error;compareIdentity(await readJSON(file),actual);}}
}
