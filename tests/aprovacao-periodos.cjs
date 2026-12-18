const {test}=require('node:test'),assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const read=file=>require('node:fs').readFileSync(file,'utf8');
test('Proprietário aprova um período, preservando a próxima conclusão',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage(devices['Pixel 5']);
  page.setDefaultTimeout(2500);
  const html=read('index.html');
  await page.setContent('<meta name="viewport" content="width=device-width"><b id="kc"></b>'+html.slice(html.indexOf('<div id="tarefasPorSituacao"'),html.indexOf('<div id="tarefasEmExecucao"')));
  for(const path of ['period-review.js','task-periods.js','celular/conclusoes-proprietario.js'])await page.addScriptTag({path});
  await page.addScriptTag({content:html.slice(html.indexOf('function fsjTarefaElegivelConsulta('),html.indexOf('/* Consulta celular do Proprietário: escolher executor'))});
  await page.evaluate(async()=>{
   let items=['2026-11-29','2026-12-06'].map((inicio,i)=>({inicio,fim:i?'2026-12-12':'2026-12-05',root:'original',code:'Tar-000152',text:'Exemplo',task:'child',completion:String(i),executor:'p',completedAt:inicio+'T13:00:00Z'}));
   Object.assign(window,{currentPage:'tarefasPorSituacao',fsjOwnerVerified:true,fsjFonteOperacionalConfirmada:true,
    fsjResumoTipoSelecionado:'periodicas',fsjFiltroResumoSituacao:'Concluída',FSJ_PLATFORM:{platform:'celular'},
    S:{tasks:[{id:'child',frequency:'semanal',status:'Em aberto',personIds:['p'],text:'Exemplo'}],groups:[],people:[{id:'p',name:'Pessoa'}]},
    fsjTaskClass:()=>'',fsjPessoaAptaExecucao:()=>true,retornosDia:[],fsjDia:String,fsjDataHora:String,ids:t=>t.personIds,fsjFrequency:t=>t.frequency,
    confirm:()=>true,api:async(path,{body})=>{
     const b=JSON.parse(body);
     if(b.action==='calendario')return {indisponiveis:[{dia:'2026-11-30',tipo:'leave'},{dia:'2026-12-05',tipo:'holiday'}],feriados:[{dia:'2026-12-05',nome:'Feriado de teste'}],folgas_datas:['2026-11-30','2026-12-05'],folgas_motivos:{'2026-11-30':'Folga semanal','2026-12-05':'Feriado'}};
     if(b.action==='pendentes')return {items};
     window.sent=b;items=items.filter(p=>p.completion!==b.completion);return {approved:true};
    }});
   await fsjConsultarPendencias();
  });
  assert.equal(await page.locator('#kc').textContent(),'2');
  const cards=page.locator('article');
  assert.equal(await cards.count(),2);
  assert.match(await cards.first().textContent(),/Tar-000152.*06\/12\/2026 a 12\/12\/2026/);
  await cards.last().locator('button').tap();
  const cell=day=>page.locator('dialog button[title^="'+day+'"]');
  assert.equal(await cell('29/11').evaluate(el=>el.style.backgroundColor),'rgb(22, 112, 68)');
  assert.match(await cell('30/11').textContent(),/Folga semanal/);
  assert.match(await page.locator('dialog').textContent(),/Verde-escuro: dia da execução/);
  await page.locator('dialog').getByText('→',{exact:true}).filter({visible:true}).first().tap();
  assert.match(await cell('05/12').textContent(),/Feriado/);
  assert.equal(await cell('01/12').evaluate(el=>el.style.backgroundColor),'rgb(219, 234, 254)');
  assert.equal(await cell('05/12').evaluate(el=>el.style.backgroundColor),'rgb(211, 234, 217)');
  assert.equal(await cell('05/12').isEnabled(),false);
  await page.locator('dialog').getByText('←',{exact:true}).tap();
  await cell('29/11').tap();
  await page.locator('dialog').getByText('APROVADA',{exact:true}).first().waitFor();
  assert.equal(await page.locator('#kc').textContent(),'1');
  assert.equal(await page.evaluate(()=>window.sent.dia),'2026-11-29');
  assert.equal(await page.locator('dialog').getByText('APROVADA',{exact:true}).first().evaluate(el=>el.parentElement.style.backgroundColor),'rgb(107, 33, 168)');
  await page.locator('dialog').getByText('→',{exact:true}).tap();
  await page.locator('dialog').getByText('Feriado',{exact:true}).waitFor();
  assert.equal(await page.locator('dialog').getByText('APROVADA',{exact:true}).count(),4);
  await page.locator('dialog').getByText('Fechar',{exact:true}).tap();
  assert.match(await cards.first().textContent(),/06\/12\/2026 a 12\/12\/2026/);
 }finally{await browser.close()}
});
test('Executor vê cada dia aprovado bloqueado, inclusive na virada de mês',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage(devices['Pixel 5']);page.setDefaultTimeout(3000);
  await page.clock.install({time:new Date('2026-12-18T12:00:00Z')});
  await page.setContent('<div id="detail"></div><p id="message"></p>');
  await page.addScriptTag({path:'period-review.js'});
  const s=read('responder.html');
  await page.addScriptTag({content:`
   const detail=document.getElementById('detail'),status=document.getElementById('message'), token='fake',endpoint='https://example.invalid/resposta-tarefa';
   const post=async()=>({dias:[],feriados:[{dia:'2026-12-03',nome:'Teste'}],indisponiveis:[{dia:'2026-12-04',tipo:'leave'},{dia:'2026-12-03',tipo:'holiday'}],folgas_datas:['2026-12-03','2026-12-04'],folgas_motivos:{'2026-12-03':'Feriado','2026-12-04':'Folga semanal'}});
   window.fetch=async()=>({ok:true,json:async()=>({approved:[{periodo_inicio:'2026-11-29',periodo_fim:'2026-12-05',concluida_em:'2026-11-30T12:00:00Z'}]})});
  `+s.slice(s.indexOf('async function fsjConsultarAprovacoes('),s.indexOf('\nasync function load()',s.indexOf('function fsjCalendarioExecutor(')))+"\nfsjCalendarioExecutor({periodicidade:'semanal'});"});
  const marked=page.locator('button[data-situacao=aprovado]:disabled');
  await marked.first().waitFor();assert.equal(await marked.count(),3);
  await page.locator('button[title*="Feriado"]').waitFor();
  assert.equal(await marked.filter({hasText:'Folga semanal'}).count(),0);
  await page.getByText('←',{exact:true}).click();
  assert.equal(await marked.count(),2);
  assert.match(await marked.first().innerText(),/APROVADA/);
  assert.match(await marked.last().innerText(),/APROVADA/);
 }finally{await browser.close()}
});
test('Gestor consulta os períodos e só confirma com autorização do serviço',async()=>{
 const browser=await chromium.launch();
 try{
  for(const desktop of [false,true])for(const edit of [false,true]){
   const page=await browser.newPage(desktop?{viewport:{width:1280,height:800}}:devices['Pixel 5']);page.setDefaultTimeout(3000);
   let writes=0;
   await page.route('**/*',route=>{
    const r=route.request();
    if(r.isNavigationRequest())return route.fulfill({contentType:'text/html',body:read('celular/layouts/gestor/index.html')});
    if(r.url().includes('/period-review.js'))return route.fulfill({contentType:'application/javascript',body:read('period-review.js')});
    if(!r.url().includes('/functions/v1/'))return route.abort();
    const action=r.method()==='POST'?r.postDataJSON()?.action:null;
    if(action==='aprovar')writes++;
    const json=action==='calendario'?{indisponiveis:[{dia:'2026-11-30',tipo:'leave'}],feriados:[],folgas_datas:['2026-11-30'],folgas_motivos:{'2026-11-30':'Folga semanal'}}:action==='aprovar'?{approved:true}:action==='pendentes'?{edit,items:[{root:'r',inicio:'2026-11-29',fim:'2026-12-05',code:'Tar-000152',text:'Exemplo',completion:'c',executor:'p',reference:'2026-11-29',completedAt:'2026-11-29T12:00:00Z'}]}:r.url().endsWith('identidade')?{perfil:'Gestor',gestor_permissoes:{consulta:['Tarefas em Execução']}}:{registros:[],pessoas:[]};
    return route.fulfill({json,headers:{'Access-Control-Allow-Origin':'*'}});
   });
   page.on('dialog',d=>d.accept());
   await page.goto('https://urbanopos.github.io/Assistente.FSJ/celular/layouts/gestor/index.html?fsj_atualizacao=1#token=teste');
   await page.getByText('Tarefas em Execução',{exact:true}).first().click();
   await page.getByText('Concluídas por período',{exact:true}).first().click();
   await page.getByText(/Tar-000152/).first().click();
   const off=page.locator('dialog button[title^="30/11"]');
   assert.match(await off.textContent(),/Folga semanal/);assert.equal(await off.isEnabled(),false);
   const day=page.locator('dialog button[title^="29/11"]');
   assert.equal(await day.isEnabled(),edit);
   if(edit){await day.click();await page.locator('dialog').getByText('APROVADA',{exact:true}).first().waitFor()}
   assert.equal(writes,Number(edit));
   await page.close();
  }
 }finally{await browser.close()}
});
test('Número inicial atravessa várias ocorrências sem renumerar os registros',async()=>{
 const window={};
 require('node:vm').runInNewContext(read('period-review.js'),{window,AbortSignal,fetch:async()=>({ok:true,json:async()=>({codes:[['Tar-266','Tar-152']]})})});
 const series=new Map([['a','152'],['b','247','a'],['c','266','b']].map(([id,n,prev])=>[id,{id,periodicidade:'semanal',codigo_tarefa:'Tar-'+n,ocorrencia_anterior_id:prev}]));
 const task=series.get('c');
 assert.equal(window.FSJPeriodReview.original(task,series),'Tar-152');
 assert.equal(window.FSJPeriodReview.original({...task,diaria:true},series),'Tar-266');
 const cards=[{...task},{codigo_tarefa:'Tar-123'}];
 await window.FSJPeriodReview.numbers(cards,'fake');
 assert.deepEqual(cards.map(t=>t.codigo_tarefa),['Tar-152','Tar-123']);
 assert.equal(task.codigo_tarefa,'Tar-266');
});

test('Acompanhamento pinta todo o intervalo aprovado somente em dias de trabalho',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage(devices['Pixel 5']);
  page.setDefaultTimeout(3000);
  const html=read('index.html');
  for(const path of ['task-periods.js','period-review.js'])await page.addScriptTag({path});
  await page.addScriptTag({content:html.slice(html.indexOf('async function fsjCalendarioExecucaoDesktop('),html.indexOf('function fsjAcoesPontuaisProprietario('))});
  await page.evaluate(async()=>{
   Object.assign(window,{fsjDia:()=> '2026-12-18',fsjOwnerVerified:true,S:{people:[]},fsjTemposExecucoes:[],
    fsjFrequency:t=>t.frequency,fsjFrequencyLabel:t=>t.frequency,names:()=> 'Pessoa',
    fsjChamarPeriodos:async b=>({approved:b.action==='aprovados'&&b.tarefa_id==='child'?[
     {periodo_inicio:'2026-11-29',periodo_fim:'2026-12-05',concluida_em:'2026-11-30T12:00:00Z'},
     {periodo_inicio:'2026-12-13',periodo_fim:'2026-12-19',concluida_em:'2026-12-16T12:00:00Z'}]:[]}),
    api:async path=>path.includes('/functions/')?{indisponiveis:[{dia:'2026-12-15',tipo:'leave',motivo:'Folga semanal'},{dia:'2026-12-02',tipo:'holiday'}],feriados:[{dia:'2026-12-02',nome:'Teste'}],folgas_datas:['2026-12-15','2026-12-02'],folgas_motivos:{'2026-12-15':'Folga semanal','2026-12-02':'Feriado'}}:
     ['07','15'].map(d=>({tipo:'sim',dia_previsto:'2026-12-'+d,criado_em:'2026-12-'+d+'T12:00:00Z'}))
   });
   await fsjCalendarioExecucaoDesktop({id:'child',created:'2026-10-31T12:00:00Z',frequency:'semanal',personIds:['p'],status:'Em aberto'},'2026-12',undefined,true);
  });
  const cells=page.locator('[data-competencia]');
  await cells.first().waitFor();
  assert.equal(await page.locator('[data-competencia=approved]').count(),10);
  assert.equal(await cells.nth(14).locator('small').textContent(),'Folga semanal');
  assert.equal(await cells.nth(1).locator('small').textContent(),'Feriado');
  assert.equal(await cells.nth(15).locator('small').textContent(),'APROVADA');
  assert.equal(await cells.nth(16).locator('small').textContent(),'APROVADA');
  assert.equal(await cells.nth(16).evaluate(el=>el.style.backgroundColor),'rgb(107, 33, 168)');
  assert.equal(await cells.nth(6).locator('small').textContent(),'CONCLUÍDA');
 }finally{await browser.close()}
});

test('Clique real em CONCLUÍDA no calendário operacional do Proprietário, celular e desktop',async()=>{
 const browser=await chromium.launch();
 try{
  for(const desktop of [false,true]){
   const page=await browser.newPage(desktop?{viewport:{width:1280,height:800}}:devices['Pixel 5']);
   await page.setContent('<body></body>');
   const html=read('index.html');
   for(const path of ['task-periods.js','period-review.js'])await page.addScriptTag({path});
   await page.addScriptTag({content:html.slice(html.indexOf('async function fsjCalendarioExecucaoDesktop('),html.indexOf('function fsjAcoesPontuaisProprietario('))});
   await page.evaluate(async desktop=>{
    const p={root:'root',task:'task',code:'Tar-001',inicio:'2026-12-13',fim:'2026-12-19',reference:'2026-12-16',completedAt:'2026-12-16T12:00:00Z',completion:'proof'};
    let approved=false;window.writes=0;window.allow=false;
    Object.assign(window,{fsjDia:()=> '2026-12-18',fsjOwnerVerified:true,S:{people:[{id:'p',name:'Pessoa'}]},FSJ_PLATFORM:{platform:desktop?'desktop':'celular'},fsjFrequency:t=>t.frequency,fsjFrequencyLabel:t=>t.frequency,names:()=> 'Pessoa',
     confirm:()=>window.allow,
     fsjChamarPeriodos:async b=>{
      if(b.action==='pendentes')return {items:approved?[]:[p],edit:true};
      if(b.action==='aprovados')return {approved:approved?[{periodo_inicio:p.inicio,periodo_fim:p.fim,concluida_em:p.completedAt}]:[]};
      if(b.action==='aprovar'){window.writes++;approved=true;return {approved:true}}
     },
     api:async path=>path.includes('/functions/')?{indisponiveis:[{dia:'2026-12-15',tipo:'leave'},{dia:'2026-12-18',tipo:'vacation'},{dia:'2026-12-17',tipo:'holiday'}],feriados:[{dia:'2026-12-17',nome:'Teste'}],folgas_datas:['2026-12-15','2026-12-17','2026-12-18'],folgas_motivos:{'2026-12-15':'Folga semanal','2026-12-17':'Feriado','2026-12-18':'Férias'}}:[{tipo:'sim',dia_previsto:'2026-12-16',criado_em:'2026-12-16T12:00:00Z'}]});
    await fsjCalendarioExecucaoDesktop({id:'task',created:'2026-10-31T12:00:00Z',frequency:'semanal',personIds:['p'],status:'Em aberto'},'2026-12',desktop?undefined:'p');
   },desktop);
   const cell=page.locator('[data-competencia]').nth(15);
   await cell.getByText('CONCLUÍDA',{exact:true}).waitFor();
   await cell.click();assert.equal(await page.evaluate(()=>window.writes),0);
   await page.evaluate(()=>window.allow=true);await cell.click();
   await cell.getByText('APROVADA',{exact:true}).waitFor();
   assert.equal(await page.locator('[data-competencia=approved]').count(),4);
   assert.equal(await page.locator('[data-competencia]').nth(14).locator('small').textContent(),'Folga semanal');
   assert.equal(await page.locator('[data-competencia]').nth(16).locator('small').textContent(),'Feriado');
   assert.equal(await page.locator('[data-competencia]').nth(17).locator('small').textContent(),'Férias');
   assert.equal(await page.evaluate(()=>window.writes),1);
   await page.close();
  }
 }finally{await browser.close()}
});

test('Desktop Proprietário: consulta histórica da série semanal 000142 permite aprovar o dia concluído sem habilitar registro novo',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});page.setDefaultTimeout(4000);
  await page.clock.install({time:new Date('2026-12-18T15:00:00Z')});
  await page.setContent('<body></body>');
  const html=read('index.html');
  for(const path of ['task-periods.js','period-review.js'])await page.addScriptTag({path});
  await page.addScriptTag({content:html.slice(html.indexOf('async function fsjCalendarioExecucaoDesktop('),html.indexOf('function fsjAcoesPontuaisProprietario('))});
  await page.evaluate(async()=>{
   const p={root:'root',task:'child',code:'Tar-000142',inicio:'2026-12-06',fim:'2026-12-12',reference:'2026-12-12',completedAt:'2026-12-12T11:01:29Z',completion:'proof12'};
   let approved=false;window.writes=[];window.confirmed=false;window.confirmations=0;
   Object.assign(window,{fsjDia:()=> '2026-12-18',fsjOwnerVerified:true,S:{people:[{id:'p',name:'Executor'}]},FSJ_PLATFORM:{platform:'desktop'},fsjFrequency:t=>t.frequency,fsjFrequencyLabel:t=>t.frequency,names:()=> 'Executor',
    confirm:()=>{window.confirmations++;return window.confirmed},
    fsjChamarPeriodos:async b=>{
     if(b.action==='pendentes')return {items:approved?[]:[p],edit:true};
     if(b.action==='aprovados')return {approved:approved?[{periodo_inicio:p.inicio,periodo_fim:p.fim,concluida_em:p.completedAt}]:[]};
     if(b.action==='aprovar'){window.writes.push(b);approved=true;return {approved:true}}
    },
    api:async path=>path.includes('/functions/')?{indisponiveis:[{dia:'2026-12-08',tipo:'holiday',motivo:'Feriado'},{dia:'2026-12-11',tipo:'leave',motivo:'Folga semanal'}],feriados:[{dia:'2026-12-08',nome:'Feriado'}],folgas_datas:['2026-12-08','2026-12-11'],folgas_motivos:{'2026-12-08':'Feriado','2026-12-11':'Folga semanal'}}:[{tipo:'sim',dia_previsto:'2026-12-12',criado_em:'2026-12-12T11:01:29Z'}]});
   await fsjCalendarioExecucaoDesktop({id:'child',code:'Tar-000255',originalCode:'Tar-000142',created:'2026-11-26T03:00:00Z',frequency:'semanal',personIds:['p'],status:'Entregue'},'2026-12','p',true);
  });
  const cells=page.locator('[data-competencia]'),day=cells.nth(11);
  await day.getByText('CONCLUÍDA',{exact:true}).waitFor();
  assert.equal(await day.getAttribute('role'),'button','calendário em consulta também deve permitir confirmar');
  assert.equal(await cells.nth(12).getAttribute('role'),null,'consulta não registra execução nova');
  await day.click();
  assert.equal(await page.evaluate(()=>window.confirmations),1);
  assert.equal(await page.evaluate(()=>window.writes.length),0);
  await page.evaluate(()=>window.confirmed=true);
  await day.click();
  await day.getByText('APROVADA',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-competencia=approved]').count(),5);
  assert.equal(await cells.nth(7).locator('small').textContent(),'Feriado');
  assert.equal(await cells.nth(10).locator('small').textContent(),'Folga semanal');
  assert.notEqual(await cells.nth(12).locator('small').textContent(),'APROVADA');
  assert.equal(await day.evaluate(el=>el.style.backgroundColor),'rgb(107, 33, 168)');
  assert.deepEqual(await page.evaluate(()=>window.writes),[{action:'aprovar',root:'root',inicio:'2026-12-06',fim:'2026-12-12',completion:'proof12',dia:'2026-12-12'}]);
 }finally{await browser.close()}
});

test('Folgas e Feriados: datas, motivos e marcação por executor coincidem no calendário da tarefa (Desktop e Celular; diária e semanal)',async()=>{
 const browser=await chromium.launch();
 try{
  const html=read('index.html');
  for(const desktop of [true,false])for(const frequency of ['diaria','semanal']){
   const page=await browser.newPage(desktop?{viewport:{width:1280,height:800}}:devices['Pixel 5']);
   await page.clock.install({time:new Date('2026-12-18T15:00:00Z')});
   await page.setContent('<style>.fsj-dia-folga.marcado{background:#d3ead9!important;border:2px solid #197642!important}</style><div id="pdayoffdates"></div><div id="fsjCalendarioFolgas"></div><span id="fsjMesFolgasTitulo"></span><input id="folgasPessoaSelect" value="p"><div id="fsjFolgaMotivoEditor"></div>');
   for(const path of ['task-periods.js','period-review.js'])await page.addScriptTag({path});
   await page.addScriptTag({content:html.slice(html.indexOf('function renderPersonDatesOff(){'),html.indexOf('function addPersonDayOff('))});
   await page.addScriptTag({content:html.slice(html.indexOf('async function fsjCalendarioExecucaoDesktop('),html.indexOf('function fsjAcoesPontuaisProprietario('))});
   await page.evaluate(async({desktop,frequency})=>{
    const dates=['2026-12-06','2026-12-10','2026-12-14','2026-12-15','2026-12-25'];
    const reasons={'2026-12-06':'Folga semanal','2026-12-10':'Folga compensatória (feriado compensado: 2026-12-08)','2026-12-14':'Folga semanal','2026-12-15':'Folga semanal','2026-12-25':'Feriado'};
    const off=dates.map(d=>({dia:d,tipo:d==='2026-12-25'?'holiday':'leave',motivo:reasons[d]}));
    Object.assign(window,{fsjMesFolgas:'2026-12',fsjCalendarioDefaultConsulta:0,personDatesOff:dates,personDayReasons:reasons,esc:x=>String(x),fsjSelecionarDiaFolga:()=>{},fsjDia:()=> '2026-12-18',fsjOwnerVerified:true,FSJ_PLATFORM:{platform:desktop?'desktop':'celular'},S:{people:[{id:'p',name:'Executor'}]},fsjFrequency:t=>t.frequency,fsjFrequencyLabel:t=>t.frequency,names:()=> 'Executor',
     api:async path=>path.includes('/functions/')?{folgas_datas:dates,folgas_motivos:reasons,indisponiveis:off,feriados:[{dia:'2026-12-08',nome:'Feriado compensado'},{dia:'2026-12-25',nome:'Natal'}]}:[],
     fsjChamarPeriodos:async b=>b.action==='aprovados'?{approved:[{periodo_inicio:'2026-12-06',periodo_fim:'2026-12-12'}]}:{items:[],edit:true}});
    renderPersonDatesOff();
    await fsjCalendarioExecucaoDesktop({id:'task',frequency,created:'2026-10-31T12:00:00Z',personIds:['p'],status:'Em aberto'},'2026-12','p');
   },{desktop,frequency});
   const cells=page.locator('#fsjCalendarioExecucaoDesktop [data-competencia]');await cells.first().waitFor();
   for(const d of [6,10,14,15,25]){
    const official=page.locator('#fsjCalendarioFolgas [data-dia="2026-12-'+String(d).padStart(2,'0')+'"]');
    const task=cells.nth(d-1);
    assert.equal(await task.locator('small').textContent(),await official.locator('small').textContent());
    assert.equal(await task.evaluate(el=>getComputedStyle(el).backgroundColor),await official.evaluate(el=>getComputedStyle(el).backgroundColor));
    assert.equal(await task.evaluate(el=>getComputedStyle(el).borderTopColor),await official.evaluate(el=>getComputedStyle(el).borderTopColor));
    assert.equal(await task.getAttribute('role'),null);
   }
   assert.equal(await page.locator('#fsjCalendarioFolgas [data-dia="2026-12-08"] small').count(),0);
   assert.equal(await cells.nth(7).locator('small').textContent(),frequency==='semanal'?'APROVADA':'NÃO CONCLUÍDA');
   assert.match(await cells.nth(9).getAttribute('title'),/feriado compensado em 08\/12\/2026/);
   await page.close();
  }
 }finally{await browser.close()}
});
