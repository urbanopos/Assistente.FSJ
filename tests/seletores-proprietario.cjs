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

test('Consulta por supervisor, categoria e situação após voltar da edição',async()=>{
 const browser=await chromium.launch();
 try{
  for(const platform of ['desktop','celular']){
   const page=await browser.newPage(platform==='celular'?devices['Pixel 5']:{});
   await page.setContent('<meta name="viewport" content="width=device-width"><div id="tarefasEmExecucao"><div id="fsjExecucaoLista"></div></div>'+scripts);
   const block=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
   await page.addScriptTag({content:[
    block('function fsjRestaurarFiltroExecucao(', 'async function fsjMobileOpenPeriods('),
    block('function fsjRenderTarefasEmExecucao(', 'async function fsjInterromperTarefaProprietario('),
    block('function fsjTarefaElegivelConsulta(', 'function fsjContextoConsultaTarefas('),
    ...['fsjPessoaAptaExecucao','renderListaSupervisao','fsjTarefaPeriodica'].map(name=>html.split('\n').find(line=>line.startsWith('function '+name+'(')))
   ].join('\n')});
   const result=await page.evaluate(platform=>{
    Object.assign(window,{FSJ_PLATFORM:{platform},fsjOwnerVerified:true,currentPage:'tarefasEmExecucao',
     fsjSupervisorsReady:false,fsjSupervisors:new Map([['a',{pessoa_id:'a',ativo:true,pessoas:['b']}]]),
     S:{people:['a','b','c'].map(id=>({id,name:id,active:true})),groups:[],tasks:[]},
     fsjTemposExecucoes:[],ids:t=>t.personIds,fsjTaskClass:()=>'fsj-task-open',names:()=>'',fsjFrequency:()=> 'pontual',fsjFrequencyLabel:()=> 'Pontual'});
    fsjRenderTarefasEmExecucao();
    window.fsjSupervisorsReady=true;
    renderListaSupervisao();
    const options=Array.from(document.querySelector('#fsjArquivoPessoa').options,o=>o.value);
    S.tasks=['b','c','b'].map((id,i)=>({id:i,code:'T'+i,personIds:[id],status:i===2?'Em aberto':'Pendente'}));
    fsjRestaurarFiltroExecucao({pessoa:'supervisor:a',grupo:'',categoria:'pontuais',situacao:'Pendente',pagina:0,filtro:''});
    return {options,category:document.querySelector('#fsjExecucaoLista').dataset.fsjCategory,
     codes:Array.from(document.querySelectorAll('.fsj-task-number'),el=>el.textContent.split(' ')[0])};
   },platform);
   assert.deepEqual(result,{options:['','a','b','c','supervisor:a'],category:'pontuais',codes:['T0']},platform);
  }
 }finally{await browser.close()}
});

test('Cadastro e responsáveis ocultam inativos sem alterar os registros',async()=>{
 const browser=await chromium.launch();
 try{
  for(const platform of ['desktop','celular']){
   const page=await browser.newPage(platform==='celular'?devices['Pixel 5']:{});
   await page.setContent('<input id="pid" value="b"><select id="personSelect"></select><div id="targetBox"><select id="taskPersonPicker"></select><div id="taskPeopleChosen"></div></div>'+scripts);
   await page.addScriptTag({content:html.slice(html.indexOf('function fsjPessoaVisivelNaSelecao('),html.indexOf('function selectPerson(id)'))+
    html.slice(html.indexOf('function fsjTargetSelectionSync('),html.indexOf('function fsjLimparSelecaoResponsaveis('))});
   const result=await page.evaluate(platform=>{
    Object.assign(window,{FSJ_PLATFORM:{platform},fsjOwnerVerified:false,esc:String,
      S:{people:[{id:'a',name:'Ana',active:false},{id:'b',name:'Ana',active:true}]}});
    renderPersonSelect();
    fsjTargetSelectionSync();
    const values=()=>[...document.querySelectorAll('select')].map(el=>Array.from(el.options,o=>o.value));
    const before=values();
    window.fsjOwnerVerified=true;
    document.dispatchEvent(new Event('fsj:ownership-updated'));
    const after=values();
    renderPersonSelect();
    fsjTargetSelectionSync();
    return {before,after,updated:values(),value:personSelect.value,count:S.people.length};
   },platform);
   assert.deepEqual(result,{before:[['','a','b'],['','a','b']],after:[['','b'],['','b']],updated:[['','b'],['','b']],value:'b',count:2});
  }
 }finally{await browser.close()}
});
