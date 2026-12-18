const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const html=require('node:fs').readFileSync('index.html','utf8');
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
 .filter(([tag])=>/fsjCompactOwnerPersonSelector20261118|__fsjPagedSelectInstalled|fsjDemandasSelectFix20261121/.test(tag))
 .map(([tag])=>tag).join('\n');

test('Seletores do Proprietário no celular',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage(devices['Pixel 5']);
  page.setDefaultTimeout(3000);
  await page.setContent(`<meta name="viewport" content="width=device-width">
   <script>window.FSJ_PLATFORM={platform:'celular'};window.fsjOwnerVerified=true;
    const S={people:[{id:'7',active:false}]};window.events=[];
    for(const name of ['input','change'])document.addEventListener(name,e=>events.push(name+e.target.value));
   </script>
   <select id="demandaFuncionario"></select>${scripts}`);
  const choices=page.locator('.fsj-choices button');
  const labels=['Ana','Bruno','Carlos','Dora','Érica'];
  for(const id of ['personSelect','taskPersonPicker','fsjReportPerson','fsjReportDailyPerson','folgasPessoaSelect','msgTarget','fsjEmergenciaPessoa','fsjResumoPessoaFiltro','fsjArquivoPessoa','demandaFuncionario','taskPriority']){
   await page.evaluate(id=>{
    let el=document.getElementById(id);
    if(!el){el=document.createElement('select');el.id=id;document.body.append(el)}
    if(id==='personSelect'||id==='taskPersonPicker')el.add(new Option('Selecione uma pessoa…',''));
    ['Dora','Érica','Ana','Zélia','Bruno','Carlos','Beto'].forEach((name,i)=>el.add(new Option(name,String(i+1))));
    if(id==='fsjArquivoPessoa')fsjCompactOwnerPersonSelector(el);
    window.events=[];
   },id);
   const trigger=page.locator(id==='fsjArquivoPessoa'?'.fsj-compact-person-trigger':id==='demandaFuncionario'?'#demandaFuncionarioFSJButton':'#'+id);
   await trigger.tap();
   assert.deepEqual(await choices.allTextContents(),id==='taskPriority'?['Ana','Beto','Bruno','Carlos','Dora']:labels);
   await page.getByText('Fechar',{exact:true}).tap();
   assert.deepEqual(await page.evaluate(()=>events),[]);
   await trigger.tap();
   await page.getByText('→',{exact:true}).tap();
   assert.equal(await page.locator('.fsj-choice-nav span').textContent(),'2 / 2');
   if(id!=='taskPriority')assert.deepEqual(await choices.allTextContents(),['Zélia']);
   await choices.last().tap();
   await trigger.tap();
   assert.equal(await page.locator('.fsj-choice-nav span').textContent(),'1 / 2');
   await page.getByText('Fechar',{exact:true}).tap();
   assert.equal(await page.locator('#'+id).inputValue(),'4');
   assert.deepEqual(await page.evaluate(()=>events),id==='demandaFuncionario'?['change4']:['input4','change4']);
  }
  await page.evaluate(()=>window.fsjOwnerVerified=false);
  await page.locator('#taskPriority').tap();
  assert.equal(await page.locator('#fsjPagedSelectBackdrop').count(),1);
 }finally{await browser.close()}
});
