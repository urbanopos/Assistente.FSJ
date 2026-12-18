const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const read=path=>require('node:fs').readFileSync('celular/layouts/'+path,'utf8');
for(const perfil of ['executor','supervisor']){
const html=read(perfil+'/index.html');
test(perfil+' — Aviso de descanso usa a jornada do destinatário e preserva os controles',async()=>{
 const browser=await chromium.launch();
 try{
  for(const [jornada,expected] of [
   [{inicio:'07:00:00',almoco:'12:00:00',retorno:'13:40:00',fim:'17:00:00'},'das 7h às 12h e das 13h40 às 17h'],
   [{inicio:'08:30',fim:'13:15'},'das 8h30 às 13h15'],
   [{inicio:'08:30',almoco:'12:00',fim:'16:00'},''],
   [undefined,'']
  ]){
   const page=await browser.newPage(devices['Pixel 5']);
   await page.clock.install({time:new Date('2026-12-18T09:52:00Z')});
   const token='00000000-0000-4000-8000-000000000001';
   let sent;
   await page.route('**/*',route=>{
    const req=route.request();
    if(req.isNavigationRequest())return route.fulfill({contentType:'text/html',body:html});
    if(req.url().includes('/jornada.js?'))return route.fulfill({contentType:'application/javascript',body:read('jornada.js')});
    if(req.url().endsWith('/fsj-index-identidade')){
     sent=req.postDataJSON();
     return route.fulfill({json:{perfil:'Executor',supervisao:perfil==='supervisor',identificacao:'Teste',jornada},headers:{'Access-Control-Allow-Origin':'*'}});
    }
    return route.abort();
   });
   await page.goto('https://urbanopos.github.io/Assistente.FSJ/celular/layouts/'+perfil+'/index.html#token='+token);
   await page.waitForFunction(()=>document.querySelector('#person').textContent.includes('Teste'),null,{timeout:3000});
   assert.deepEqual(sent,{token,incluir_jornada:true});
   const text=await page.locator('#fsjAvisoDescanso').innerText();
   assert.equal(text,'Horário de descanso. '+(expected?'Horário de trabalho cadastrado: '+expected+'. ':'')+'TV FSJ permanece disponível.');
   assert.equal(await page.locator('#tv').isVisible(),true);
   assert.equal(await page.locator('#tasks').isVisible(),false);
   await page.close();
  }
 }finally{await browser.close()}
});
}
