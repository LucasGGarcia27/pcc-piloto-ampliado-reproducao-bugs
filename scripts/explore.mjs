import path from 'node:path';
import fs from 'node:fs/promises';
import {ROOT,protocol,unique,writeNew} from './core.mjs';
import {launch,newContext,observe} from './browser.mjs';
import {startMemos,loginPage} from './memos.mjs';
const p=await protocol(),dir=path.join(ROOT,'evidence/exploration',unique('ui'));await fs.mkdir(dir,{recursive:true});
let server,browser,context;
try{
  server=await startMemos(p,dir);browser=await launch();({context}=await newContext(browser,p,server.origin));const page=context.pages()[0];
  await loginPage(page,server.origin);const o=await observe(page);await writeNew(path.join(dir,'observation.json'),o.public);console.log(JSON.stringify(o.public));await page.screenshot({path:path.join(dir,'screen.png')});await o.dispose();
}finally{await context?.close();await browser?.close();await server?.close();}
