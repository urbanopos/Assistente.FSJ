const base=Deno.env.get('SUPABASE_URL'), key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default;
const origin='https://urbanopos.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST,OPTIONS','Cache-Control':'no-store','Content-Type':'application/json'};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const enc=encodeURIComponent;
const day=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date(d));
const shift=(date,n)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10);
const eligible=f=>['semanal','quinzenal','mensal','trimestral'].includes(f);
const spans={semanal:7,quinzenal:14,mensal:30,trimestral:90,semestral:180,anual:365};
async function db(query,method='GET',body){
 const response=await fetch(base+'/rest/v1/'+query,{method,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(body)});
 if(!response.ok)throw Error('database');
 return response.json();
}
async function all(query){
 const rows=[];
 for(let offset=0;;offset+=500){
  const page=await db(query+'&order=id.asc&limit=500&offset='+offset);
  rows.push(...page);
  if(page.length<500)return rows;
 }
}
function rootOf(t,map){
 const seen=new Set();
 while(t?.ocorrencia_anterior_id){
  if(seen.has(t.id))return null;
  seen.add(t.id);t=map.get(t.ocorrencia_anterior_id);
 }
 return t;
}
function bounds(task,date){
 const span=spans[task.periodicidade];
 if(!Number.isInteger(span)||task.diaria)return null;
 const start=day(task.criada_em),weekday=new Date(start).getUTCDay();
 const first=shift(start,span===7?7-weekday:((8-weekday)%7||7));
 if(date<start)return null;
 const inicio=shift(first,Math.floor((Date.parse(date)-Date.parse(first))/(86400000*span))*span);
 return {inicio,fim:shift(inicio,span-1)};
}
async function actor(req,token,executor,board){
 if(token!==undefined){
  if(typeof token!=='string'||!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(token))return;
  let [link]=executor?[]:await db('quadros_do_dia?select=pessoa_id&token=eq.'+enc(token));
  if(!link)[link]=await db('links_resposta?select=pessoa_id,tarefa_id&token=eq.'+enc(token));
  if(!link)return;
  const [p]=await db('pessoas?select=id,tipo,gestor_permissoes&ativo=eq.true&id=eq.'+enc(link.pessoa_id));
  if(!p)return;
  if(board)return {board:true,id:p.id};
  if(executor){
   const [assigned]=await db('tarefa_responsaveis?select=tarefa_id&tarefa_id=eq.'+enc(link.tarefa_id)+'&pessoa_id=eq.'+enc(p.id));
   return assigned?{task:link.tarefa_id,id:p.id}:null;
  }
  const perms=p.gestor_permissoes;
  if(p.tipo?.toLowerCase()==='gestor'&&Array.isArray(perms?.consulta)&&perms.consulta.includes('Tarefas em Execução'))
   return {id:p.id,manager:true,approvePeriod:Array.isArray(perms.edicao)&&perms.edicao.includes('Tarefas em Execução')};
  return;
 }
 if(executor)return;
 const auth=req.headers.get('Authorization');
 if(!auth?.startsWith('Bearer '))return;
 const r=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:auth}});
 if(!r.ok)return;
 const user=await r.json();
 if(!user.id)return;
 const [owner]=await db('fsj_titularidade?select=pessoa_id&id=eq.true&auth_user_id=eq.'+enc(user.id));
 if(owner?.pessoa_id)return {id:owner.pessoa_id,approvePeriod:true};
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return reply({});
 const denied=()=>reply({erro:'Acesso não autorizado.'},403);
 if(req.method!=='POST'||req.headers.get('origin')!==origin)return denied();
 try{
  const input=await req.json(),{action,token}=input;
  if(!['calendario','pendentes','aprovados','aprovar','executor','numeros','numeros-quadro'].includes(action))return denied();
  const user=await actor(req,token,action==='executor',action==='numeros-quadro');
  if(!user||action==='numeros-quadro'&&!user.board||action==='aprovar'&&!user.approvePeriod)return denied();
  const tasks=await all('tarefas?select=id,ocorrencia_anterior_id,codigo_tarefa,periodicidade,criada_em,diaria,situacao,grupo_id,descricao,interrompida_em,concluida_em,concluida_por');
  const map=new Map(tasks.map(t=>[t.id,t]));
  const allowed=new Set(),staff=new Set();
  if(user.manager){
   const [assigned,members]=await Promise.all(['tarefa_responsaveis?select=tarefa_id,pessoa_id,pessoas!inner(ativo,tipo)','grupo_membros?select=grupo_id,pessoa_id,pessoas!inner(ativo,tipo)'].map(q=>db(q+'&pessoas.ativo=eq.true&pessoas.tipo=ilike.funcion%C3%A1rio&limit=1000')));
   for(const row of [...assigned,...members])staff.add(row.pessoa_id);
   const groups=new Set(members.map(m=>m.grupo_id));
   for(const a of assigned)allowed.add(a.tarefa_id);
   for(const t of tasks)if(t.grupo_id&&groups.has(t.grupo_id))allowed.add(t.id);
  }
  if(action==='executor'||action==='aprovados'){
   const t=map.get(action==='executor'?user.task:input.tarefa_id);
   if(!t||action==='aprovados'&&(t.diaria||user.manager&&!allowed.has(t.id)))return denied();
   const root=rootOf(t,map);
   if(!root||!Number.isInteger(spans[t.periodicidade]))return denied();
   const approved=await all('fsj_evolucao_periodica?select=periodo_inicio,periodo_fim,concluida_em&tarefa_id=eq.'+enc(root.id)+'&encerramento_tipo=eq.arquivamento&encerrada_em=not.is.null');
   return reply({codigo:root.codigo_tarefa,approved});
  }
  if(action==='calendario'){
   const {mes,pessoa}=input;
   if(typeof mes!=='string'||!/^20[0-9]{2}-(0[1-9]|1[012])$/.test(mes)||
      typeof pessoa!=='string'||!pessoa||user.manager&&!staff.has(pessoa))return denied();
   const inicio=mes+'-01',fim=new Date(Date.UTC(+mes.slice(0,4),+mes.slice(5),0)).toISOString().slice(0,10);
   const [off,feriados,personal]=await Promise.all([
    db('rpc/fsj_dias_dispensa_tarefa','POST',{p_pessoa:pessoa,p_inicio:inicio,p_fim:fim}),
    db('feriados_fsj?select=dia,nome&dia=gte.'+inicio+'&dia=lte.'+fim),
    db('pessoas?select=folgas_datas,folgas_motivos&id=eq.'+enc(pessoa))
   ]);
   if(personal.length!==1)return denied();
   const dates=(personal[0].folgas_datas||[]).filter(d=>d>=inicio&&d<=fim);
   return reply({indisponiveis:off.map(({dia,tipo,motivo})=>({dia,tipo,motivo})),feriados,folgas_datas:dates,folgas_motivos:Object.fromEntries(dates.map(d=>[d,personal[0].folgas_motivos?.[d]||'']))});
  }
  if(action==='numeros'||action==='numeros-quadro'){
   if(user.board){
    const links=await db('tarefa_responsaveis?select=tarefa_id&pessoa_id=eq.'+enc(user.id)+'&limit=1000');
    for(const link of links)allowed.add(link.tarefa_id);
   }
   const codes=[];
   for(const t of tasks){
    if((user.board||user.manager)&&!allowed.has(t.id))continue;
    if(!t.ocorrencia_anterior_id||t.diaria||!Number.isInteger(spans[t.periodicidade]))continue;
    const root=rootOf(t,map);
    if(root?.codigo_tarefa)codes.push([t.codigo_tarefa,root.codigo_tarefa]);
   }
   return reply({codes});
  }
  const [returns,closed,assigned,members]=await Promise.all([
   all('retornos?select=id,tarefa_id,pessoa_id,dia_previsto,criado_em&tipo=eq.sim&cancelado_por_revisao=is.null'),
   all('fsj_evolucao_periodica?select=id,tarefa_id,periodo_inicio,periodo_fim,encerrada_em,situacao,encerramento_tipo'),
   db('tarefa_responsaveis?select=tarefa_id,pessoa_id&limit=1000'),
   db('grupo_membros?select=grupo_id,pessoa_id&limit=1000')
  ]);
  const keyOf=(id,start,end)=>JSON.stringify([id,start,end]);
  const previous=new Map(closed.map(x=>[keyOf(x.tarefa_id,x.periodo_inicio,x.periodo_fim),x]));
  const queue=new Map(),today=day(Date.now());
  const answered=new Set(returns.map(r=>r.tarefa_id));
  for(const t of tasks)if(t.situacao==='Concluída'&&!answered.has(t.id)&&t.concluida_em&&t.concluida_por)
   returns.push({id:'manual:'+t.concluida_em,tarefa_id:t.id,pessoa_id:t.concluida_por,criado_em:t.concluida_em});
  for(const r of returns){
   const t=map.get(r.tarefa_id);
   if(!t||t.diaria||!eligible(t.periodicidade)||/^(arquivad|cancelad)/i.test(t.situacao)||user.manager&&!allowed.has(t.id))continue;
   const ref=r.dia_previsto||day(r.criado_em);
   if(ref>today||t.interrompida_em&&ref>=t.interrompida_em)continue;
   const root=rootOf(t,map);
   if(!root)continue;
   const range=bounds({...t,criada_em:root.criada_em},ref);
   if(!range)continue;
   const k=keyOf(root.id,range.inicio,range.fim);
   const old=previous.get(k);
   if(old&&(old.encerrada_em||old.encerramento_tipo||old.situacao==='cancelada'))continue;
   const item={...range,created:day(root.criada_em),interrupted:t.interrompida_em,reference:ref,root:root.id,code:root.codigo_tarefa,task:t.id,text:t.descricao,group:t.grupo_id,frequency:t.periodicidade,responsibles:[...new Set([...assigned.filter(a=>a.tarefa_id===t.id),...members.filter(m=>t.grupo_id&&m.grupo_id===t.grupo_id)].map(a=>a.pessoa_id))].filter(id=>!user.manager||staff.has(id)),completion:r.id,executor:r.pessoa_id,completedAt:r.criado_em};
   if(!queue.has(k)||queue.get(k).completedAt<item.completedAt)queue.set(k,item);
  }
  if(action==='pendentes')return reply({items:[...queue.values()],edit:user.approvePeriod});
  const k=keyOf(input.root,input.inicio,input.fim),item=queue.get(k);
  const stale=()=>reply({erro:'Conclusão alterada ou já aprovada. Atualize a lista.'},409);
  if(!item||item.completion!==input.completion||!/^\d{4}-\d\d-\d\d$/.test(input.dia)||input.dia<item.inicio||input.dia>item.fim)return stale();
  if(input.dia!==item.reference&&input.dia!==day(item.completedAt))return stale();
  const result=await db('rpc/fsj_aprovar_periodo_confirmado','POST',{
   p_actor:user.id,p_task:item.task,p_root:item.root,p_inicio:item.inicio,p_fim:item.fim,p_completion:item.completion,p_dia:input.dia
  });
  if(result!==true)return stale();
  return reply({approved:true});
 }catch{return reply({erro:'Não foi possível confirmar os períodos.'},503)}
});

