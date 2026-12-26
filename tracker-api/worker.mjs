import {validState} from '../tracker-model.mjs';
const origin='https://wampadu.github.io', legacy='https://wendy-workspace-api.wendyampadu.workers.dev/life-tracker';
const max=16000000, encoder=new TextEncoder(), validToken=t=>typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t);
const cors={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, PUT, OPTIONS','Vary':'Origin','Cache-Control':'no-store'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json; charset=utf-8'}});
const digest=async t=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(t))),n=>n.toString(16).padStart(2,'0')).join('');
function randomToken(){return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
async function equal(a,b){if(typeof a!=='string'||a.length>1024)return false;const key=await crypto.subtle.importKey('raw',encoder.encode(b),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);return crypto.subtle.verify('HMAC',key,await crypto.subtle.sign('HMAC',key,encoder.encode(b)),encoder.encode(a));}
async function readLegacy(env,session){
 const options={method:'GET',headers:{Authorization:'Bearer '+session,Origin:origin},redirect:'manual'};
 // Prefer the same-account service binding; use the public worker endpoint if the binding is missing or unavailable.
 try{
  if(env.LEGACY_MIGRATION){
   const response=await env.LEGACY_MIGRATION.fetch(legacy,options);
   if(response.ok||[401,403].includes(response.status))return response;
   await response.body?.cancel();
  }
 }catch(e){console.error('Legacy binding unavailable:',e.name);}
 return fetch(legacy,{...options,signal:AbortSignal.timeout(25000)});
}
async function read(req,limit=max){if(!req.body)throw Error('missing body');const reader=req.body.getReader(),dec=new TextDecoder();let n=0,s='';try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>limit){await reader.cancel();throw Error('too large');}s+=dec.decode(value,{stream:true});}return JSON.parse(s+dec.decode());}finally{reader.releaseLock();}}
function validSnapshot(x){return x&&Number.isSafeInteger(x.revision)&&x.revision>=0&&x.revision<Number.MAX_SAFE_INTEGER&&validState(x.state);}
export class TrackerStore{
 constructor(ctx,env){this.ctx=ctx;this.env=env;this.sql=ctx.storage.sql;this.sql.exec('CREATE TABLE IF NOT EXISTS metadata(id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL)');this.sql.exec('CREATE TABLE IF NOT EXISTS chunks(i INTEGER PRIMARY KEY, value TEXT NOT NULL)');this.sql.exec('CREATE TABLE IF NOT EXISTS access(hash TEXT PRIMARY KEY, kind TEXT NOT NULL, expires INTEGER NOT NULL)');this.sql.exec('CREATE TABLE IF NOT EXISTS attempts(id INTEGER PRIMARY KEY CHECK(id=1), count INTEGER NOT NULL, expires INTEGER NOT NULL)');}
 revision(){return this.sql.exec('SELECT revision FROM metadata WHERE id=1').toArray()[0]?.revision??null;}
 save(snapshot){const str=JSON.stringify(snapshot.state);if(encoder.encode(str).length>max)throw Error('too large');this.sql.exec('DELETE FROM chunks');let start=0,i=0;while(start<str.length){let end=Math.min(start+64000,str.length);if(end<str.length&&/[\uD800-\uDBFF]/.test(str[end-1]))end--;this.sql.exec('INSERT INTO chunks VALUES (?,?)',i++,str.slice(start,end));start=end;}this.sql.exec('INSERT INTO metadata VALUES (1,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision',snapshot.revision);}
 snapshot(){const revision=this.revision();if(revision===null)return null;return {revision,state:JSON.parse(this.sql.exec('SELECT value FROM chunks ORDER BY i').toArray().map(x=>x.value).join(''))};}
 rate(){return this.ctx.storage.transactionSync(()=>{const now=Date.now(),r=this.sql.exec('SELECT count,expires FROM attempts WHERE id=1').toArray()[0];if(r&&r.expires>now&&r.count>=12)return false;if(!r||r.expires<=now)this.sql.exec('INSERT INTO attempts VALUES (1,1,?) ON CONFLICT(id) DO UPDATE SET count=1,expires=excluded.expires',now+600000);else this.sql.exec('UPDATE attempts SET count=count+1 WHERE id=1');return true;});}
 async mint(kind,ms){const token=randomToken();const hash=await digest(token);this.sql.exec('DELETE FROM access WHERE expires<=?',Date.now());this.sql.exec('INSERT INTO access VALUES (?,?,?)',hash,kind,Date.now()+ms);return token;}
 async fetch(req){const path=new URL(req.url).pathname,method=req.method,token=(req.headers.get('Authorization')||'').replace(/^Bearer /,'');try{
  if(path==='/login'&&method==='POST'){
   if(!this.rate())return json({error:'Too many attempts; retry in ten minutes.'},429);
   const body=await read(req,8192);
   if(!await equal(body.code,this.env.OWNER_ACCESS_CODE))return json({error:'Incorrect Life Tracker access code.'},401);
   return json({session:await this.mint('owner',365*86400000)});
  }
  if(path==='/migrate'&&method==='POST'){
   // Explicit legacy import only. Never invoked by login or device pairing.
   if(this.revision()!==null)return json({error:'Life Tracker has already been initialized. Sign in with your private access code.'},409);
   if(!this.rate())return json({error:'Too many attempts; retry in ten minutes.'},429);
   const body=await read(req,8192);
   if(!validToken(body.legacySession))return json({error:'Open your previously linked Life Tracker browser.'},401);
   let response;try{response=await readLegacy(this.env,body.legacySession);}catch(e){console.error('Legacy migration request failed:',e.name);return json({error:'Could not connect to existing cloud service. No data has been changed.'},503);}
   if(!response.ok)return json({error:'Existing session could not be verified. No data has been changed.'},401);
   const snapshot=await read(response,max);
   if(!validSnapshot(snapshot))return json({error:'Existing cloud snapshot could not be validated.'},409);
   const session=randomToken(),hash=await digest(session);
   const migrated=this.ctx.storage.transactionSync(()=>{if(this.revision()!==null)return false;this.save(snapshot);this.sql.exec('INSERT INTO access VALUES (?,?,?)',hash,'owner',Date.now()+365*86400000);return true;});
   return migrated?json({session}):json({error:'Migration already completed. Sign in with your private access code.'},409);
  }
  if(path==='/devices/redeem'&&method==='POST'){
   const body=await read(req,8192);if(!validToken(body.code))return json({error:'Invalid pairing code.'},400);
   const hash=await digest(body.code),session=randomToken(),sessionHash=await digest(session);
   const ok=this.ctx.storage.transactionSync(()=>{const row=this.sql.exec('SELECT kind,expires FROM access WHERE hash=?',hash).toArray()[0];if(!row||row.kind!=='pair'||row.expires<=Date.now())return false;this.sql.exec('DELETE FROM access WHERE hash=?',hash);this.sql.exec('INSERT INTO access VALUES (?,?,?)',sessionHash,'widget',Date.now()+365*86400000);return true;});
   return ok?json({session}):json({error:'Invalid or expired pairing code.'},401);
  }
  if(!validToken(token))return json({error:'Sign in to Life Tracker.'},401);
  const hash=await digest(token),row=this.sql.exec('SELECT kind,expires FROM access WHERE hash=?',hash).toArray()[0];
  if(!row||row.expires<=Date.now()||!['owner','widget'].includes(row.kind))return json({error:'Session expired.'},401);
  if(path==='/logout'&&method==='POST'){this.sql.exec('DELETE FROM access WHERE hash=?',hash);return json({ok:true});}
  if(path==='/devices/code'&&method==='POST'&&row.kind==='owner')return json({code:await this.mint('pair',300000)});
  if(path==='/auth/check'&&method==='GET')return row.kind==='owner'?json({ok:true}):json({error:'Owner session required.'},403);
  if(path==='/bootstrap'&&method==='POST'&&row.kind==='owner'){
   const body=await read(req,max*3+4096);
   if(!validState(body.state)||!validState(body.local)||!(body.previous===null||validSnapshot(body.previous)))return json({error:'Invalid initial tracker snapshot.'},400);
   const copies=[['local',body.local],...(body.previous?[['previous',body.previous]]:[])];
   if([body.state,...copies.map(x=>x[1])].some(x=>encoder.encode(JSON.stringify(x)).length>max))return json({error:'Initial backup exceeds storage limit.'},413);
   return this.ctx.storage.transactionSync(()=>{
    if(this.revision()!==null)return json({error:'Tracker already initialized.',revision:this.revision()},409);
    this.sql.exec('CREATE TABLE IF NOT EXISTS initial_backups(kind TEXT NOT NULL,i INTEGER NOT NULL,value TEXT NOT NULL,PRIMARY KEY(kind,i))');
    for(const [kind,value] of copies){const str=JSON.stringify(value);let start=0,i=0;while(start<str.length){let end=Math.min(start+64000,str.length);if(end<str.length&&/[\uD800-\uDBFF]/.test(str[end-1]))end--;this.sql.exec('INSERT INTO initial_backups VALUES (?,?,?)',kind,i++,str.slice(start,end));start=end;}}
    this.save({revision:1,state:body.state});return json({revision:1});
   });
  }
  if(path==='/bootstrap/backup'&&method==='GET'&&row.kind==='owner'){
   const kind=new URL(req.url).searchParams.get('kind');if(!['local','previous'].includes(kind))return json({error:'Choose local or previous.'},400);
   if(!this.sql.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='initial_backups'").toArray().length)return json({error:'Backup not found.'},404);
   const parts=this.sql.exec('SELECT value FROM initial_backups WHERE kind=? ORDER BY i',kind).toArray();return parts.length?json(JSON.parse(parts.map(x=>x.value).join(''))):json({error:'Backup not found.'},404);
  }
  if(path==='/life-tracker'&&method==='GET'){const s=this.snapshot();return s?json(s):json({revision:0,state:null});}
  if(path==='/life-tracker'&&method==='PUT'){
   const s=await read(req);if(!validSnapshot(s))return json({error:'Invalid tracker snapshot.'},400);
   return this.ctx.storage.transactionSync(()=>{const rev=this.revision();if(rev===null&&row.kind!=='owner')return json({error:'Life Tracker has not synced its data yet.'},409);if(s.revision!==(rev??0))return json({error:'Revision conflict.',revision:rev??0},409);const next=(rev??0)+1;this.save({revision:next,state:s.state});return json({revision:next});});
  }
  return json({error:'Not found.'},404);
 }catch(e){console.error('Life Tracker request failed:',path,e.name);return json({error:'Life Tracker request failed. Existing data has not been removed.'},503);}}
}
export default {async fetch(req,env){if(req.headers.get('Origin')&&req.headers.get('Origin')!==origin)return json({error:'Origin not allowed.'},403);if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});if(!env.OWNER_ACCESS_CODE||env.OWNER_ACCESS_CODE.length<12)return json({error:'Life Tracker owner setup required.'},503);return env.TRACKER_STORE.get(env.TRACKER_STORE.idFromName('owner')).fetch(req);}};
