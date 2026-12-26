process.chdir(require('node:path').resolve(__dirname,'..'));
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function endpoint(email){let handler;vm.runInNewContext(fs.readFileSync('supabase/functions/envio-manual/index.ts','utf8'),{Deno:{env:{get:()=> 'test'},serve:f=>handler=f},Response,AbortSignal,console,fetch:async url=>{if(url.endsWith('/auth/v1/user'))return Response.json({email});if(url.includes('fsj_envios_emergencia?'))return Response.json([]);if(url.includes('fsj_executor_emergencia?'))return Response.json([]);throw Error('Unexpected call');}});return handler;}
const request=()=>new Request('https://test.invalid',{method:'POST',headers:{origin:'https://urbanopos.github.io',authorization:'Bearer test'},body:JSON.stringify({action:'status'})});
test('apenas proprietário pode consultar e solicitar',async()=>assert.equal((await endpoint('other@example.com')(request())).status,403));
test('sem executor não informa disponibilidade falsa',async()=>{const r=await endpoint('urbanopos@yahoo.com.br')(request());assert.equal(r.status,200);assert.equal((await r.json()).executor_online,false);});
