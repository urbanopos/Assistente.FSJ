const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('supabase/functions/fsj-aprovar-periodos/index.js','utf8');
const ui=fs.readFileSync('period-review.js','utf8');
const origin='https://urbanopos.github.io',token='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const date=new Date(),today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(date);
const shift=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const created=shift(today,-400)+'T12:00:00Z';
const fix=(periodicity,group=false)=>{
 const root={id:'root',codigo_tarefa:'Tar-001',periodicidade:periodicity,criada_em:created,diaria:periodicity==='diaria',situacao:'Em aberto',grupo_id:group?'g':null,descricao:'Teste'};
 const child={...root,id:'child',codigo_tarefa:'Tar-002',ocorrencia_anterior_id:'root'};
 const lengths={semanal:7,quinzenal:14,mensal:30,trimestral:90};
 const difference=lengths[periodicity]||1;
 const returns=[{id:'proof1',tarefa_id:'child',pessoa_id:'executor',dia_previsto:shift(today,-difference),criado_em:shift(today,-difference)+'T12:00:00Z'},{id:'proof2',tarefa_id:'child',pessoa_id:'executor',dia_previsto:today,criado_em:today+'T12:00:00Z'}];
 return {tasks:[root,child],returns,periods:[],writes:[],assigned:[{tarefa_id:'child',pessoa_id:'executor'},{tarefa_id:'root',pessoa_id:'executor'}],members:group?[{grupo_id:'g',pessoa_id:'executor'}]:[]};
}
function service(fixture,{manager=false,edit=false,active=true}={}){
 let handler;
 const response=x=>new Response(JSON.stringify(x),{status:200});
 const fetch=async(url,opts={})=>{
  const path=new URL(url).pathname.split('/').at(-1);
  const q=new URL(url).searchParams;
  if(path==='user')return response({id:'auth'});
  if(path==='fsj_titularidade')return response([{pessoa_id:'owner'}]);
  if(path==='quadros_do_dia')return response(active?[{pessoa_id:'manager'}]:[]);
  if(path==='links_resposta')return response([]);
  if(path==='pessoas'&&q.get('select')==='folgas_datas,folgas_motivos')return response(fixture.personal?[fixture.personal]:[]);
  if(path==='fsj_dias_dispensa_tarefa')return response(fixture.off||[]);
  if(path==='feriados_fsj')return response(fixture.holidays||[]);
  if(path==='pessoas')return response(active?[{id:'manager',tipo:manager?'Gestor':'Funcionário',gestor_permissoes:{consulta:['Tarefas em Execução'],edicao:edit?['Tarefas em Execução']:[]}}]:[]);
  if(path==='tarefas')return response(fixture.tasks);
  if(path==='tarefa_responsaveis')return response(fixture.assigned);
  if(path==='grupo_membros')return response(fixture.members);
  if(path==='retornos')return response(fixture.returns);
  if(path==='fsj_evolucao_periodica')return response(fixture.periods.filter(x=>!q.has('encerramento_tipo')||x.encerramento_tipo==='arquivamento'));
  if(path==='fsj_aprovar_periodo_confirmado'){
   const b=JSON.parse(opts.body);fixture.writes.push(b);
   if(fixture.periods.some(x=>x.tarefa_id===b.p_root&&x.periodo_inicio===b.p_inicio&&x.periodo_fim===b.p_fim))return response(false);
   fixture.periods.push({tarefa_id:b.p_root,periodo_inicio:b.p_inicio,periodo_fim:b.p_fim,encerramento_tipo:'arquivamento',encerrada_em:today,situacao:'cumprida'});return response(true)
  }
  throw Error(path);
 };
 vm.runInNewContext(source,{Deno:{env:{get:k=>k==='SUPABASE_URL'?'https://db.invalid':'test-service'},serve:f=>handler=f},fetch,Response,Intl,Date,URL,JSON,Set,Map,encodeURIComponent});
 return async (body,useToken=manager)=>{const req=new Request(origin,{method:'POST',headers:{origin,Authorization:'Bearer test'},body:JSON.stringify({...body,...(useToken?{token}:{})})});const res=await handler(req);return {status:res.status,...await res.json()}};
}
for(const f of ['semanal','quinzenal','mensal','trimestral'])for(const group of [false,true]){
 test(f+' '+(group?'grupo':'individual')+': duas competências, confirmar e manter seguinte',async()=>{
  const fixture=fix(f,group),invoke=service(fixture);
  const original=JSON.stringify([fixture.tasks,fixture.returns,fixture.assigned]);
  const initial=await invoke({action:'pendentes'});assert.equal(initial.status,200);assert.equal(initial.edit,true);assert.equal(initial.items.length,2);
  const p=initial.items.find(p=>p.completion==='proof1');assert.equal(p.code,'Tar-001');
  const approve={action:'aprovar',root:p.root,inicio:p.inicio,fim:p.fim,completion:p.completion,dia:p.reference};
  const invalid=await invoke({...approve,completion:'forjado'});assert.equal(invalid.status,409);assert.equal(fixture.writes.length,0);
  const confirmed=await invoke(approve);assert.equal(confirmed.approved,true);
  assert.equal(fixture.writes.length,1);assert.equal(fixture.writes[0].p_root,'root');assert.equal(fixture.writes[0].p_task,'child');
  assert.equal((await invoke(approve)).status,409);
  const left=await invoke({action:'pendentes'});assert.equal(left.items.length,1);assert.equal(left.items[0].completion,'proof2');
  const approved=await invoke({action:'aprovados',tarefa_id:'child'});assert.equal(approved.approved.length,1);
  assert.equal(JSON.stringify([fixture.tasks,fixture.returns,fixture.assigned]),original);
 });
}
test('diária e pontual nunca entram na aprovação',async()=>{
 for(const frequency of ['diaria','pontual','semestral','anual']){
  const f=fix(frequency),invoke=service(f);
  const r=await invoke({action:'pendentes'});assert.deepEqual(r.items,[]);assert.equal(f.writes.length,0);
 }
});
test('consulta Gestor não permite aprovação; edição expressa permite; funcionário e inativo negados',async()=>{
 for(const options of [{manager:true,edit:false},{manager:true,edit:true},{manager:false,edit:true},{manager:true,edit:true,active:false}]){
  const f=fix('semanal',true),invoke=service(f,options);
  const r=await invoke({action:'pendentes'},true);
  if(!options.manager||options.active===false){assert.equal(r.status,403);continue}
  assert.equal(r.edit,options.edit);
  const p=r.items[0];const result=await invoke({action:'aprovar',root:p.root,inicio:p.inicio,fim:p.fim,completion:p.completion,dia:p.reference},true);
  assert.equal(result.status,options.edit?200:403);assert.equal(f.writes.length,Number(options.edit));
 }
});
function cell(){
 const b={textContent:'15'},small={textContent:'CUMPRIDA'};
 return {style:{},querySelector:q=>q==='b'?b:small,setAttribute(){},removeAttribute(){},disabled:false,small};
}
test('todos os dias úteis roxos; folga, feriado, férias preservados; sem confirmação não escreve',async()=>{
 let allow=false,writes=0,done=0;
 const window={};vm.runInNewContext(ui,{window,Intl,Date,Map,Set,confirm:()=>allow});
 const P=window.FSJPeriodReview,period={periodo_inicio:'2026-12-13',periodo_fim:'2026-12-19'};
 const marks=P.marks({indisponiveis:[{dia:'2026-12-14',tipo:'leave'},{dia:'2026-12-15',tipo:'vacation'},{dia:'2026-12-16',tipo:'holiday'}],feriados:[{dia:'2026-12-16',nome:'Teste'}],folgas_datas:['2026-12-14','2026-12-15','2026-12-16'],folgas_motivos:{'2026-12-14':'Folga semanal','2026-12-15':'Férias','2026-12-16':'Feriado'}});
 for(let i=13;i<=19;i++){
  const c=cell(),mark=marks.get('2026-12-'+i);
  assert.equal(P.approvedDay(c,period,mark),!mark);
  assert.equal(c.style.background,mark?mark.color:'#6B21A8');assert.equal(c.small.textContent,mark?mark.label:'APROVADA');assert.equal(c.disabled,true);
 }
 const p={root:'r',task:'t',code:'Tar-001',inicio:'2026-12-13',fim:'2026-12-19',reference:'2026-12-15',completedAt:'2026-12-15T12:00:00Z',completion:'e'};
 const c=cell();P.bindApproval(c,p,p.reference,async()=>{writes++;return {approved:true}},async()=>{done++});
 await c.onclick();assert.equal(writes,0);allow=true;await c.onclick();assert.equal(writes,1);assert.equal(done,1);
});

test('agenda individual não mistura feriado trabalhado com folga compensatória; dispensa não marcada nunca fica roxa',()=>{
 const window={};vm.runInNewContext(ui,{window,Intl,Date,Map,Set});
 const P=window.FSJPeriodReview;
 const marks=P.marks({folgas_datas:['2026-12-10','2026-12-14'],folgas_motivos:{'2026-12-10':'Folga compensatória (feriado compensado: 2026-12-08)','2026-12-14':'Folga semanal'},feriados:[{dia:'2026-12-08',nome:'Feriado trabalhado'},{dia:'2026-12-25',nome:'Natal'}],indisponiveis:[{dia:'2026-12-10',tipo:'leave'},{dia:'2026-12-14',tipo:'leave'},{dia:'2026-12-25',tipo:'holiday',motivo:'Feriado — Natal'}]});
 assert.equal(marks.has('2026-12-08'),false);
 assert.equal(marks.get('2026-12-10').label,'Folga Compensatória');
 assert.equal(marks.get('2026-12-10').description,'Folga Compensatória — feriado compensado em 08/12/2026');
 assert.equal(marks.get('2026-12-14').color,'#d3ead9');
 assert.equal(marks.get('2026-12-14').border,'2px solid #197642');
 assert.equal(marks.get('2026-12-25').label,'');
 const c=cell();assert.equal(P.approvedDay(c,{periodo_inicio:'2026-12-20',periodo_fim:'2026-12-26'},marks.get('2026-12-25')),false);
 assert.notEqual(c.style.background,'#6B21A8');assert.equal(c.small.textContent,'');
});

test('serviço do calendário retorna somente marcações da pessoa e mês autorizados',async()=>{
 const f=fix('semanal');f.personal={folgas_datas:['2026-12-10','2027-01-04'],folgas_motivos:{'2026-12-10':'Folga compensatória (feriado compensado: 2026-12-08)','2027-01-04':'Folga semanal'}};
 f.off=[{dia:'2026-12-10',tipo:'leave',motivo:f.personal.folgas_motivos['2026-12-10']}];f.holidays=[{dia:'2026-12-08',nome:'Feriado trabalhado'}];
 for(const manager of [false,true]){
  const invoke=service(f,{manager,edit:false});
  const r=await invoke({action:'calendario',pessoa:'executor',mes:'2026-12'},manager);
  assert.equal(r.status,200);assert.deepEqual(r.folgas_datas,['2026-12-10']);assert.deepEqual(r.folgas_motivos,{'2026-12-10':f.personal.folgas_motivos['2026-12-10']});
  assert.equal((await invoke({action:'calendario',pessoa:'executor',mes:'wrong'},manager)).status,403);
  if(manager)assert.equal((await invoke({action:'calendario',pessoa:'alheio',mes:'2026-12'},true)).status,403);
 }
 assert.equal(f.writes.length,0);
});
