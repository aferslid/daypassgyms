import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import ts from 'typescript';
const require=createRequire(import.meta.url);
const {NextRequest}=require('next/server');
process.env.ADMIN_SESSION_SECRET='test-only-'.repeat(5);
function load(path,overrides={}){
 const code=ts.transpileModule(readFileSync(new URL('../'+path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const mod={exports:{}};new Function('require','exports','module',code)(name=>name==='server-only'?{}:Object.hasOwn(overrides,name)?overrides[name]:require(name),mod.exports,mod);return mod.exports;
}
const chat=load('lib/visitorChat.ts');
const url='https://www.daypassgyms.com/api/chat';
const request=(headers={},body)=>new NextRequest(url,{headers,method:body===undefined?'GET':'POST',...(body===undefined?{}:{body})});
const token=chat.newChatToken();
assert.equal(token.length,108);assert.equal(chat.chatToken(request({cookie:`dpg_chat=${token}`})),token);
assert.equal(chat.chatToken(request({cookie:`dpg_chat=${token.slice(0,-1)}${token.endsWith('a')?'b':'a'}`})),null);
assert.equal(chat.chatToken(request({cookie:'dpg_chat=invalid'})),null);assert.match(chat.chatHash(token),/^[0-9a-f]{64}$/);
assert.equal(chat.safePath('/gym/runport-161618'),'/gym/runport-161618');for(const path of ['//bad.com','/admin/chat','/api/chat','/foo?secret=123','/../admin','https://example.com'])assert.equal(chat.safePath(path),'/');
assert.equal(chat.validEmail('a@example.com'),'a@example.com');assert.equal(chat.validEmail('bad email'),null);assert.equal(chat.validEmail(''), '');
assert.equal(chat.sameOrigin(request({origin:'https://www.daypassgyms.com'})),true);assert.equal(chat.sameOrigin(request({origin:'https://evil.example'})),false);assert.equal(chat.sameOrigin(request({origin:'https://www.daypassgyms.com','sec-fetch-site':'cross-site'})),false);
assert.match(chat.chatRateKey(request({'x-vercel-forwarded-for':'192.0.2.1'})),/^[0-9a-f]{64}$/);assert.notEqual(chat.chatRateKey(request({'x-vercel-forwarded-for':'192.0.2.1'})),chat.chatRateKey(request({'x-vercel-forwarded-for':'192.0.2.2'})));
assert.deepEqual(await chat.readChatBody(request({'content-type':'application/json'},'{"message":"hi"}')),{message:'hi'});
assert.equal(await chat.readChatBody(request({'content-type':'application/json'},JSON.stringify({message:'x'.repeat(13000)}))),null);
assert.equal(await chat.readChatBody(request({'content-type':'application/json'},'[]')),null);
// Guests cannot read an admin inbox or submit a reply. Spy throws if DB touched.
const neverDB={get from(){throw Error('unauthorized DB access');},get rpc(){throw Error('unauthorized DB access');}};
const admin=load('app/api/admin/chat/route.ts',{'@/lib/adminSession':{isAdminSession:async()=>false},'@/lib/supabaseAdmin':{supabaseAdmin:neverDB},'@/lib/visitorChat':chat});
assert.equal((await admin.GET(request())).status,401);assert.equal((await admin.POST(request({'content-type':'application/json'},'{}'))).status,401);
const guest=load('app/api/chat/route.ts',{'@/lib/supabaseAdmin':{supabaseAdmin:neverDB},'@/lib/visitorChat':chat});
assert.equal((await guest.GET(request({'sec-fetch-site':'cross-site'}))).status,403);
const empty=await guest.GET(request());assert.equal(empty.status,200);assert.deepEqual(await empty.json(),{messages:[],status:'open'});assert.match(empty.headers.get('set-cookie'),/HttpOnly/i);
assert.equal((await guest.POST(request({origin:'https://evil.example','content-type':'application/json'},'{}'))).status,403);
assert.equal((await guest.POST(request({origin:'https://www.daypassgyms.com','content-type':'application/json'},'{}'))).status,409);
console.log('Visitor chat: token, origin, context, email, body limits, no-cookie and unauthorized-admin tests passed.');
