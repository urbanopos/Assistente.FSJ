const base=Deno.env.get('SUPABASE_URL')!;
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default;
const allowed='https://urbanopos.github.io';
function reply(data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':allowed,'Access-Control-Allow-Headers':'content-type,authorization,apikey','Access-Control-Allow-Methods':'POST,OPTIONS','Cache-Control':'no-store'}})}
async function db(path:string,opt:RequestInit={}){const r=await fetch(base+'/rest/v1/'+path,{...opt,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',...(opt.headers||{})}});if(!r.ok)throw new Error('Banco: '+r.status+' '+(await r.text()).slice(0,300));let s=await r.text();return s?JSON.parse(s):null}
function taskSituation(t:any,answers:any[],day:string){
 if(t.situacao==='Arquivado')return 'Arquivado';
 if(t.exige_supervisao)return t.situacao||'Em aberto';
 const start=new Date(day+'T03:00:00Z').getTime(),end=start+86400000;
 const relevant=answers.filter(a=>a.tarefa_id===t.id&&(!t.diaria||((a.dia_previsto?a.dia_previsto===day:new Date(a.criado_em).getTime()>=start&&new Date(a.criado_em).getTime()<end))));
 if(relevant.some(a=>a.tipo==='sim')||(!t.diaria&&t.situacao==='Concluída'))return 'Concluída';
 const last=relevant[0];return last?.tipo==='nao'?'Pendente':last?.tipo==='pergunta'?'Aguardando gestão':t.diaria?(t.reaberta_dia===day?'Pendente':'Em aberto'):t.situacao||'Em aberto';
}
async function fsjOwnerAccessToken(token,lookup){
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token))return false;
 const owners=await lookup('fsj_titularidade?id=eq.true&select=pessoa_id');
 if(owners.length!==1)return false;
 let rows=await lookup('quadros_do_dia?token=eq.'+encodeURIComponent(token)+'&select=pessoa_id,expira_em');
 if(!rows.length)rows=await lookup('links_resposta?token=eq.'+encodeURIComponent(token)+'&select=pessoa_id,expira_em');
 const identity=rows[0];
 if(!identity||identity.pessoa_id!==owners[0].pessoa_id)return false;
 const people=await lookup('pessoas?id=eq.'+encodeURIComponent(identity.pessoa_id)+'&ativo=eq.true&select=id');
 return people.length===1;
}

const fsjDiaRecife=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date());
const fsjBloqueioFolga={erro:'Acesso às tarefas bloqueado. Hoje há folga, férias ou feriado registrado no seu calendário.',codigo:'dia_de_folga'};
async function fsjAcessoEmFolga(pessoaId:string,tipo:unknown){
 if(/^(gestor|visitante)$/i.test(String(tipo||'').trim()))return false;
 const dia=fsjDiaRecife();
 const dispensas=await db('rpc/fsj_dias_dispensa_tarefa',{method:'POST',body:JSON.stringify({p_pessoa:pessoaId,p_inicio:dia,p_fim:dia})});
 if(!Array.isArray(dispensas))throw Error('Calendário de folgas indisponível.');
 return dispensas.length>0;
}
const fsjTokenEspelho=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function fsjVinculoEspelho(token:string){
 const filter='token=eq.'+encodeURIComponent(token);
 const [board]=await db('quadros_do_dia?'+filter+'&select=pessoa_id&limit=1');
 if(board)return board;
 const [link]=await db('links_resposta?'+filter+'&select=pessoa_id,tarefa_id&limit=1');
 return link;
}

async function fsjConsultarEspelho(token:string,gestorToken:unknown,owner:boolean){
 let perfil='Proprietário';
 if(!owner){
  if(typeof gestorToken!=='string'||gestorToken===token||!fsjTokenEspelho.test(gestorToken))
   return reply({erro:'Entre como Proprietário ou use seu acesso autorizado de Gestor.'},403);
  const identificacao=await fsjVinculoEspelho(gestorToken);
  if(!identificacao)return reply({erro:'Acesso de Gestor indisponível.'},403);
  const [gestor]=await db('pessoas?id=eq.'+encodeURIComponent(identificacao.pessoa_id)+'&ativo=eq.true&select=tipo,gestor_permissoes');
  if(String(gestor?.tipo||'').trim().toLowerCase()!=='gestor'||
     !Array.isArray(gestor.gestor_permissoes?.consulta)||
     !gestor.gestor_permissoes.consulta.includes('Tarefas em Execução'))
   return reply({erro:'Seu perfil de Gestor precisa da autorização de consulta Tarefas em Execução.'},403);
  perfil='Gestor';
 }
 const vinculo=await fsjVinculoEspelho(token);
 if(!vinculo)return reply({erro:'Link do executor não identificado.'},404);
 const pessoaId=encodeURIComponent(vinculo.pessoa_id);
 const [pessoa]=await db('pessoas?id=eq.'+pessoaId+'&ativo=eq.true&select=nome,identificacao,tipo');
 const tipo=String(pessoa?.tipo||'').trim().toLowerCase();
 const tipoPermitido=owner?/^(funcion[aá]ri[oa]|executor[a]?|participante|supervisor[a]?)$/:/^funcion[aá]ri[oa]$/;
 if(!pessoa||!tipoPermitido.test(tipo))return reply({erro:'Link fora das consultas autorizadas para este perfil.'},403);
 const recorte=vinculo.tarefa_id?'&tarefa_id=eq.'+encodeURIComponent(vinculo.tarefa_id):'';
 const ids:string[]=[];
 const lote=100;
 for(let offset=0;;offset+=lote){
  const pagina=await db('tarefa_responsaveis?pessoa_id=eq.'+pessoaId+recorte+'&select=tarefa_id&order=tarefa_id&limit='+lote+'&offset='+offset);
  ids.push(...pagina.map((row:any)=>String(row.tarefa_id)));
  if(pagina.length<lote)break;
 }
 if(vinculo.tarefa_id&&!ids.length)return reply({erro:'Tarefa sem vínculo com este executor.'},404);

 const hoje=fsjDiaRecife();
 const tarefas=[];
 const escapeFilter=(id:string)=>'"'+id.replaceAll('\\','\\\\').replaceAll('"','\\"')+'"';
 for(let start=0;start<ids.length;start+=lote){
  const filtro='in.('+encodeURIComponent(ids.slice(start,start+lote).map(escapeFilter).join(','))+')';
  const [rows,execucoes]=await Promise.all([
   db('tarefas?id='+filtro+'&select=id,codigo_tarefa,descricao,situacao,prioridade,periodicidade,grupo_id,diaria,criada_em'),
   db('execucoes_tarefa?pessoa_id=eq.'+pessoaId+'&dia=eq.'+hoje+'&tarefa_id='+filtro+'&select=tarefa_id,estado')
  ]);
  for(const t of rows){
   const situacao=String(t.situacao||'').toLowerCase();
   if(situacao.startsWith('arquivad')||situacao.startsWith('cancelad')||(!t.diaria&&/^conclu[ií]d/.test(situacao)))continue;
   if(Date.parse(t.criada_em)>Date.now())continue;
   const execucao=execucoes.find((row:any)=>row.tarefa_id===t.id);
   if(t.diaria&&execucao?.estado==='concluida')continue;
   tarefas.push({codigo_tarefa:t.codigo_tarefa,descricao:t.descricao,prioridade:t.prioridade,
    periodicidade:t.periodicidade,grupo:!!t.grupo_id,situacao:execucao?.estado==='em_andamento'?'Em andamento':t.situacao});
  }
 }
 const rank=(t:any)=>({urgente:0,prioritaria:1,'prioritária':1}[String(t.prioridade||'').toLowerCase()]??2);
 tarefas.sort((a,b)=>rank(a)-rank(b)||String(a.codigo_tarefa||'').localeCompare(String(b.codigo_tarefa||''),'pt-BR',{numeric:true}));
 return reply({perfil,responsavel:pessoa.identificacao||pessoa.nome,dia:hoje,tarefas});
}

Deno.serve(async req=>{
 let ownerScheduleAccess=false;
 const respond=(body,status=200)=>reply(body&&typeof body==='object'&&!Array.isArray(body)?{...body,proprietario_horario_livre:ownerScheduleAccess}:body,status);

 if(req.method==='OPTIONS')return respond({});
 if(req.method!=='POST')return respond({erro:'Método inválido'},405);
 if(req.headers.get('origin')!==allowed)return respond({erro:'Origem inválida'},403);
 if(!key)return respond({erro:'Serviço indisponível'},503);
 try{
  const ct=req.headers.get('content-type')||'';
  let data:any,files:File[]=[];
  if(ct.includes('multipart/form-data')){const f=await req.formData();data={token:f.get('token'),action:f.get('action'),resposta:f.get('resposta'),justificativa:f.get('justificativa'),itens_faltantes:f.get('itens_faltantes')};files=f.getAll('arquivo').filter(x=>x instanceof File) as File[]}
  else data=await req.json();
  const token=String(data.token||'');
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token))return respond({erro:'Link inválido'},400);
  const authHeader=req.headers.get('authorization')||'';
  let owner=false,ownerPersonId='';
  if(authHeader.startsWith('Bearer ')){
    const authResponse=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:authHeader}});
    if(!authResponse.ok)return respond({erro:'Autenticacao invalida'},401);
    const authUser=await authResponse.json();
    const ownership=await db('fsj_titularidade?id=eq.true&auth_user_id=eq.'+encodeURIComponent(authUser.id)+'&select=pessoa_id');
    owner=ownership.length>0;ownerPersonId=ownership[0]?.pessoa_id||'';
  }
  if(data.action==='espelho')return await fsjConsultarEspelho(token,data.gestor_token,owner);
  if(data.action==='diagnostic'){
    if(!owner)return respond({diagnostico:false});
    const boards=await db('quadros_do_dia?token=eq.'+token+'&select=pessoa_id,expira_em');
    const links=boards.length?[]:await db('links_resposta?token=eq.'+token+'&select=pessoa_id,expira_em');
    const target=boards[0]||links[0];
    if(!target)return respond({erro:'Link expirado'},404);
    const people=await db('pessoas?id=eq.'+encodeURIComponent(target.pessoa_id)+'&select=ativo');
    if(!people[0]?.ativo)return respond({erro:'Pessoa indisponivel'},404);
    return respond({diagnostico:true,propria_tarefa:target.pessoa_id===ownerPersonId});
  }
  const ownerTokenAccess=await fsjOwnerAccessToken(token,path=>db(path));
  ownerScheduleAccess=owner||ownerTokenAccess;
  if(data.action!=='board'&&data.action!=='folgas-consulta'&&!ownerScheduleAccess&&await db('rpc/fsj_horario_resposta',{method:'POST',body:JSON.stringify({p_instante:new Date().toISOString()})})!==true)return respond({erro:'A partir das 7:00h, disponível para consulta, exceto nos horários de descanso e após o expediente.',codigo:'fora_expediente'},403);
  if(owner&&(data.action==='start'||data.action==='suspend'||data.action==='submit'))return respond({erro:'Modo Diagnostico: registro bloqueado'},403);
  if(data.action==='folgas-consulta'){
   const boards=await db('quadros_do_dia?token=eq.'+token+'&select=pessoa_id,expira_em');
   const links=boards.length?[]:await db('links_resposta?token=eq.'+token+'&select=pessoa_id,expira_em');
   const identity=boards[0]||links[0];
   if(!identity)return respond({erro:'Acesso individual inválido.'},404);
   const people=await db('pessoas?id=eq.'+encodeURIComponent(identity.pessoa_id)+'&ativo=eq.true&select=id,nome,folgas_datas,folgas_motivos');
   if(people.length!==1)return respond({erro:'Usuário não encontrado ou inativo.'},404);
   return respond({pessoa:people[0].nome,folgas_datas:people[0].folgas_datas||[],folgas_motivos:people[0].folgas_motivos||{}});
  }
  if(data.action==='reminders'){
   const boards=await db('quadros_do_dia?token=eq.'+token+'&select=pessoa_id,dia,expira_em');
   const links=boards.length?[]:await db('links_resposta?token=eq.'+token+'&select=pessoa_id,dia,expira_em');
   const identity=boards[0]||links[0];
   if(!identity)return respond({erro:'Link expirado ou inválido'},404);
   const person=encodeURIComponent(identity.pessoa_id);
   const [people,assignments,executions]=await Promise.all([
    db('pessoas?id=eq.'+person+'&select=ativo,tipo'),
    db('tarefa_responsaveis?pessoa_id=eq.'+person+'&select=tarefa_id'),
    db('execucoes_tarefa?pessoa_id=eq.'+person+'&select=tarefa_id,dia,estado,iniciado_em,retomado_em,concluido_em&order=iniciado_em.desc')
   ]);
   if(!people[0]?.ativo)return respond({erro:'Pessoa indisponível'},404);
   if(!ownerScheduleAccess&&await fsjAcessoEmFolga(identity.pessoa_id,people[0].tipo))return respond(fsjBloqueioFolga,403);
   const ids=assignments.map((a:any)=>a.tarefa_id);
   const tasks=ids.length?await db('tarefas?id=in.('+ids.map(encodeURIComponent).join(',')+')&select=id,diaria,situacao'):[];
   const now=Date.now(),hour=3600000;
   const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Recife',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
   const start=new Date(today+'T07:00:00-03:00').getTime();
   const answers=ids.length?await db('retornos?cancelado_por_revisao=is.null&tarefa_id=in.('+ids.map(encodeURIComponent).join(',')+')&tipo=eq.sim&select=tarefa_id,criado_em,dia_previsto'):[];
   const done=(t:any,day:string)=>t.situacao==='Concluída'&&!t.diaria||answers.some((a:any)=>a.tarefa_id===t.id&&(!t.diaria||(a.dia_previsto||new Date(a.criado_em).toLocaleDateString('en-CA',{timeZone:'America/Recife'}))===day));
   const pending=tasks.filter((t:any)=>t.situacao!=='Arquivado'&&!done(t,today));
   const latest=Math.max(start,...executions.flatMap((e:any)=>[Date.parse(e.iniciado_em)||0,Date.parse(e.retomado_em)||0]));
   const stale=executions.filter((e:any)=>e.estado!=='concluida'&&!e.concluido_em&&tasks.some((t:any)=>t.id===e.tarefa_id&&t.situacao!=='Arquivado'&&!done(t,e.dia))&&now-Date.parse(e.iniciado_em)>=48*hour);
   const alerts=[];
   if(pending.length&&now-latest>=2*hour)alerts.push({kind:'start',anchor:latest,message:'NÃO ESQUEÇA REGISTRAR O INÍCIO DE TAREFA'});
   if(stale.length)alerts.push({kind:'finish',anchor:Math.min(...stale.map((e:any)=>Date.parse(e.iniciado_em)))+48*hour,message:'VERIFIQUE SE HÁ TAREFAS CONCLUÍDAS E NÃO INFORMADAS'});
   return respond({pessoa_id:identity.pessoa_id,alerts});
  }
  if(data.action==='board'){
   const boards=await db('quadros_do_dia?token=eq.'+token+'&select=*');
   const board=boards?.[0];
   if(!board)return respond({erro:'Quadro expirado ou inválido'},404);
   const people=await db('pessoas?id=eq.'+encodeURIComponent(board.pessoa_id)+'&select=identificacao,nome,ativo,tipo');
   if(!people?.length||!people[0].ativo)return respond({erro:'Quadro indisponível'},404);
   if(!ownerScheduleAccess&&await fsjAcessoEmFolga(board.pessoa_id,people[0].tipo))return respond(fsjBloqueioFolga,403);
   const [links,tasks,answers,assignments,executions]=await Promise.all([
    db('links_resposta?pessoa_id=eq.'+encodeURIComponent(board.pessoa_id)+'&select=token,tarefa_id,respondido_em,ordem&order=dia.desc'),
    db('tarefas?select=id,descricao,criada_em,diaria,situacao,exige_supervisao,reaberta_dia,reaberta_em,reabertura_motivo,prioridade,codigo_tarefa,periodicidade,grupo_id'),
    db('retornos?cancelado_por_revisao=is.null&select=tarefa_id,tipo,criado_em,dia_previsto&order=criado_em.desc'),
    db('tarefa_responsaveis?pessoa_id=eq.'+encodeURIComponent(board.pessoa_id)+'&select=tarefa_id'),
    db('execucoes_tarefa?pessoa_id=eq.'+encodeURIComponent(board.pessoa_id)+'&dia=eq.'+new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date())+'&select=tarefa_id,estado')
   ]);
   const [groups,groupMembers,allPeople]=await Promise.all([db('grupos?select=id,nome'),db('grupo_membros?select=grupo_id,pessoa_id'),db('pessoas?select=id,identificacao,nome')]);
   const groupInfo=(task:any)=>{const g=groups.find((x:any)=>x.id===task?.grupo_id);return {grupo_id:task?.grupo_id||null,grupo_nome:g?.nome||'',participantes:g?groupMembers.filter((m:any)=>m.grupo_id===g.id).map((m:any)=>{const p=allPeople.find((x:any)=>x.id===m.pessoa_id);return p?.identificacao||p?.nome||''}).filter(Boolean):[]};};
   const progress=await db('rpc/fsj_progresso_diario',{method:'POST',body:JSON.stringify({p_tarefas:assignments.map((a:any)=>a.tarefa_id),p_mes:new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date()).slice(0,7)+'-01',p_pessoa:board.pessoa_id})});
   if(data.situacao==='Arquivado'&&ownerTokenAccess){
    const history=tasks.filter((t:any)=>t.situacao==='Arquivado'&&assignments.some((a:any)=>a.tarefa_id===t.id)).map((t:any)=>({tarefa_id:t.id,tarefa:t.descricao,codigo_tarefa:t.codigo_tarefa,periodicidade:t.periodicidade,prioridade:'normal',situacao:'Arquivado',somente_leitura:true,...groupInfo(t),progresso_mensal:progress[t.id]||null}));
    return respond({responsavel:people[0].identificacao||people[0].nome,visitante:!ownerTokenAccess&&String(people[0].tipo||'').toLowerCase()==='visitante',dia:board.dia,tarefas:history});
   }
   const currentDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date());
   const done=(t:any)=>answers.some((a:any)=>a.tarefa_id===t.id&&a.tipo==='sim'&&(!t.diaria||(a.dia_previsto||new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date(a.criado_em)))===currentDay));
   const available=(t:any)=>!!t&&t.situacao!=='Arquivado'&&(t.diaria||t.situacao!=='Concluída')&&!done(t)&&assignments.some((a:any)=>a.tarefa_id===t.id);
   const missing=tasks.filter((t:any)=>available(t)&&!links.some((l:any)=>l.tarefa_id===t.id)&&new Date(t.criada_em).getTime()<=Date.now());
   for(const t of missing){const created=await db('links_resposta?select=token,tarefa_id,respondido_em,ordem',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({token:crypto.randomUUID(),tarefa_id:t.id,pessoa_id:board.pessoa_id,dia:currentDay,expira_em:new Date(Math.max(Date.now()+365*86400000,new Date(board.expira_em).getTime())).toISOString(),ordem:links.length+1})});links.push(created[0])}
   const uniqueLinks=links.filter((l:any,i:number)=>links.findIndex((x:any)=>x.tarefa_id===l.tarefa_id)===i);
   const items=uniqueLinks.map((l:any)=>({token:l.token,...groupInfo(tasks.find((t:any)=>t.id===l.tarefa_id)),tarefa_id:l.tarefa_id,progresso_mensal:progress[l.tarefa_id]||null,tarefa:tasks.find((t:any)=>t.id===l.tarefa_id)?.descricao||'',codigo_tarefa:tasks.find((t:any)=>t.id===l.tarefa_id)?.codigo_tarefa||'',periodicidade:tasks.find((t:any)=>t.id===l.tarefa_id)?.periodicidade||'pontual',prioridade:tasks.find((t:any)=>t.id===l.tarefa_id)?.prioridade||'normal',situacao:taskSituation(tasks.find((t:any)=>t.id===l.tarefa_id)||{},answers,currentDay),execucao:executions.find((e:any)=>e.tarefa_id===l.tarefa_id)||null,ordem:l.ordem||999,respondido:!!l.respondido_em,concluida:!available(tasks.find((t:any)=>t.id===l.tarefa_id))})).filter((x:any)=>x.tarefa&&!x.concluida).sort((a:any,b:any)=>{const rank=(x:any)=>{const p=String(x.prioridade||'').toLowerCase();return p.includes('urgent')?0:p.includes('priorit')?1:2};return rank(a)-rank(b)||a.ordem-b.ordem||String(a.codigo_tarefa).localeCompare(String(b.codigo_tarefa),'pt-BR',{numeric:true})});
   return respond({responsavel:people[0].identificacao||people[0].nome,visitante:String(people[0].tipo||'').toLowerCase()==='visitante',dia:currentDay,criado_em:board.criado_em,tarefas:items});
  }
  const links=await db('links_resposta?token=eq.'+token+'&select=*');
  const link=links?.[0];
  if(!link||!(await db('rpc/fsj_link_resposta_vigente',{method:'POST',body:JSON.stringify({p_token:token})})))return respond({erro:'Link expirado ou inválido'},404);
  const [tasks,people,assign]=await Promise.all([db('tarefas?id=eq.'+encodeURIComponent(link.tarefa_id)+'&select=id,descricao,situacao,exige_supervisao,reaberta_dia,reaberta_em,reabertura_motivo,prioridade,diaria,codigo_tarefa,periodicidade,criada_em,grupo_id,concluida_em'),db('pessoas?id=eq.'+encodeURIComponent(link.pessoa_id)+'&select=identificacao,nome,ativo,tipo'),db('tarefa_responsaveis?tarefa_id=eq.'+encodeURIComponent(link.tarefa_id)+'&pessoa_id=eq.'+encodeURIComponent(link.pessoa_id)+'&select=tarefa_id')]);
  if(!tasks?.length||!people?.length||!people[0].ativo||!assign?.length)return respond({erro:'Tarefa indisponível'},404);
  if(!ownerScheduleAccess&&await fsjAcessoEmFolga(link.pessoa_id,people[0].tipo))return respond(fsjBloqueioFolga,403);
  if(!ownerTokenAccess&&(tasks[0].situacao==='Arquivado'||(tasks[0].situacao==='Concluída'&&!tasks[0].diaria&&(tasks[0].periodicidade==='pontual'||!['calendar','calendar-complete','detail'].includes(data.action)))))return respond({erro:'Tarefa não disponível para este perfil'},403);
  // Calendário periódico: registros por ocorrência, com autorização especial do titular.
  const visitante=!ownerTokenAccess&&String(people[0].tipo||'').trim().toLowerCase()==='visitante';
  const periodic=['diaria','semanal','quinzenal','mensal','trimestral','semestral','anual'].includes(String(tasks[0].periodicidade||'').toLowerCase());
  const todayLocal=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date());
  const month=String(data.mes||todayLocal.slice(0,7));
  if(['calendar','calendar-complete'].includes(data.action)){
   if(!periodic)return respond({erro:'Tarefa não periódica'},400);
   const task=tasks[0];
   if(data.action==='calendar-complete'){
    const day=String(data.dia||'');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day+'T12:00:00Z'))||new Date(day+'T12:00:00Z').toISOString().slice(0,10)!==day||day>todayLocal)return respond({erro:'Data inválida ou futura'},400);
    if(visitante)return respond({erro:'Perfil de consulta não pode concluir tarefas'},403);
    try {
     return respond(await db('rpc/fsj_concluir_calendario_periodico',{method:'POST',body:JSON.stringify({
      p_tarefa:link.tarefa_id,p_pessoa:link.pessoa_id,p_dia:day,p_proprietario:owner
     })}));
    } catch(error) {
     return respond({erro:(error as Error).message},409);
    }
   }
   if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return respond({erro:'Mês inválido'},400);
   const start=month+'-01',end=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),1)).toISOString().slice(0,10);
   const format=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'});
   const localDate=(value:string)=>value?format.format(new Date(value)):'';
   const daysAfter=(value:string,days:number)=>new Date(Date.parse(value+'T12:00:00Z')+days*86400000).toISOString().slice(0,10);
   const created=localDate(task.criada_em);
   const span=({semanal:7,quinzenal:14,mensal:30,trimestral:90,semestral:180,anual:365} as Record<string,number>)[task.periodicidade]||0;
   const deadline=span?daysAfter(created,span):'';
   let archivedOn='';
   if(task.situacao==='Arquivado'){
    const audit=await db('tarefas_arquivamentos?tarefa_id=eq.'+encodeURIComponent(task.id)+'&order=aprovado_em.asc&limit=1&select=aprovado_em');
    archivedOn=localDate(audit[0]?.aprovado_em);
   }
   const from=span?created:start,limit=span?daysAfter(deadline,1):end;
   const personFilter=!span&&!task.grupo_id?'&pessoa_id=eq.'+encodeURIComponent(link.pessoa_id):'';
   const records=await db('retornos?tarefa_id=eq.'+encodeURIComponent(task.id)+personFilter
    +'&or=(and(dia_previsto.gte.'+from+',dia_previsto.lt.'+limit+'),and(dia_previsto.is.null,criado_em.gte.'+from+'T03:00:00Z,criado_em.lt.'+limit+'T03:00:00Z))'
    +'&tipo=in.(sim,sim_devolvido)&select=dia_previsto,tipo,criado_em,cancelado_por_revisao&order=criado_em.asc,id.asc&limit=1000');
   const valid=records.filter((row:any)=>row.tipo==='sim'&&!row.cancelado_por_revisao);
   const validDays=new Set(valid.map((row:any)=>row.dia_previsto||localDate(row.criado_em)));
   const completion=span?(valid.map((row:any)=>localDate(row.criado_em)).find((d:string)=>d>=created&&d<=deadline)
    ||(!records.some((row:any)=>row.cancelado_por_revisao||row.tipo==='sim_devolvido')?localDate(task.concluida_em):'')):'';
   const onTime=!!completion&&completion>=created&&completion<=deadline;
   const hidden=span>30&&onTime&&month>completion.slice(0,7);
   const indisponiveis=await db('rpc/fsj_dias_dispensa_tarefa',{method:'POST',body:JSON.stringify({
    p_pessoa:link.pessoa_id,p_inicio:start,p_fim:daysAfter(end,-1)
   })});
   const offDays=new Set(indisponiveis.map((row:any)=>row.dia));
   const days=[];
   for(let day=start;day<end;day=daysAfter(day,1)){
    if(day<created||(span&&day>deadline)||(archivedOn&&day>archivedOn)||hidden)continue;
    if(offDays.has(day)&&!(span?onTime:validDays.has(day))){days.push({dia:day,situacao:'dispensada'});continue;}
    if(span&&day===created){days.push({dia:day,situacao:'registro'});continue;}
    if(span&&onTime) days.push({dia:day,situacao:'cumprida'});
    else if(!span&&validDays.has(day)) days.push({dia:day,situacao:'cumprida'});
    else if(task.situacao!=='Arquivado'||(archivedOn&&(!span||archivedOn>=deadline))){
     const overdue=span?todayLocal>deadline:day<todayLocal;
     days.push({dia:day,situacao:overdue?'nao_cumprida':'prevista'});
    }
   }
   return respond({mes:month,dias:days,indisponiveis,proprietario:owner,periodo:span?{inicio:created,fim:deadline,
    concluido:onTime,registrado:valid.length>0,oculto:hidden}:null});
  }
  const progress=await db('rpc/fsj_progresso_diario',{method:'POST',body:JSON.stringify({p_tarefas:[link.tarefa_id],p_mes:new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date()).slice(0,7)+'-01',p_pessoa:link.pessoa_id})});
  const calendarPerson=await db('pessoas?id=eq.'+encodeURIComponent(link.pessoa_id)+'&select=folgas_datas,folgas_motivos,ferias_inicio,ferias_fim');
  const personOff=calendarPerson[0]||{};
  const detail={visitante,folgas_calendario:personOff.folgas_datas||[],motivos_folgas:personOff.folgas_motivos||{},ferias_inicio:personOff.ferias_inicio||null,ferias_fim:personOff.ferias_fim||null,revisao:tasks[0].reaberta_em?{dia:tasks[0].reaberta_dia,em:tasks[0].reaberta_em,motivo:tasks[0].reabertura_motivo}:null,progresso_mensal:progress[link.tarefa_id]||null,tarefa:tasks[0].descricao,codigo_tarefa:tasks[0].codigo_tarefa,periodicidade:tasks[0].periodicidade||'pontual',prioridade:tasks[0].prioridade||'normal',responsavel:people[0].identificacao||people[0].nome,dia:new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date()),respondido:!!link.respondido_em||tasks[0].situacao==='Arquivado'};
  if(data.action==='detail'){const [executions,answers,gestorReplies]=await Promise.all([db('execucoes_tarefa?pessoa_id=eq.'+encodeURIComponent(link.pessoa_id)+'&tarefa_id=eq.'+encodeURIComponent(link.tarefa_id)+'&dia=eq.'+new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date())+'&select=estado,iniciado_em,retomado_em,suspenso_em,concluido_em'),db('retornos?cancelado_por_revisao=is.null&tarefa_id=eq.'+encodeURIComponent(link.tarefa_id)+'&select=tarefa_id,tipo,criado_em,dia_previsto&order=criado_em.desc'),db('respostas_perguntas_gestor?pessoa_id=eq.'+encodeURIComponent(link.pessoa_id)+'&tarefa_id=eq.'+encodeURIComponent(link.tarefa_id)+'&select=pergunta_id,resposta,respondida_em&order=respondida_em.desc')]);return respond({...detail,situacao:taskSituation(tasks[0],answers,new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date())),execucao:executions[0]||null, respostas_gestor:gestorReplies});}
  if(visitante)return respond({erro:'Perfil Visitante: acesso demonstrativo, sem registro de ações.'},403);
  if(tasks[0].situacao==='Arquivado')return respond({erro:'Tarefa arquivada: disponível somente para consulta.'},403);
  if(data.action==='start'){try{return respond(await db('rpc/fsj_iniciar_tarefa',{method:'POST',body:JSON.stringify({p_token:token})}));}catch(e){if(String(e).includes('FOLGA_SEMANAL_PENDENTE'))return respond({erro:'FOLGA SEMANAL NÃO REGISTRADA. Para iniciar esta tarefa, registre primeiro pelo menos um dia de folga desta semana.',codigo:'folga_semanal_pendente'},409);console.error('Falha ao iniciar tarefa',String(e));return respond({erro:'Não foi possível iniciar: confira se o link está vigente e a tarefa disponível.'},409);}}
  if(data.action==='suspend'){
   try{return respond(await db('rpc/fsj_suspender_tarefa',{method:'POST',body:JSON.stringify({p_token:token})}));}
   catch(e){console.error('Falha ao suspender tarefa',String(e));return respond({erro:'Não foi possível suspender: confira se a tarefa está em andamento e o link está vigente.'},409);}
  }
  if(data.action!=='submit')return respond({erro:'Ação inválida'},400);
  if(link.respondido_em)return respond({erro:'Esta tarefa já recebeu resposta.'},409);
  const resposta=String(data.resposta||'').toLowerCase(),justificativa=String(data.justificativa||'').trim(),itens=String(data.itens_faltantes||'').trim();
  if(itens.length>2000||(resposta!=='nao'&&itens))return respond({erro:'Itens Faltantes só pode ser informado na resposta NÃO, com até 2000 caracteres.'},400);
  if(!['sim','nao'].includes(resposta)||justificativa.length>2000||(resposta==='nao'&&!justificativa))return respond({erro:'Informe SIM ou NÃO e a justificativa quando escolher NÃO.'},400);
  if(files.length>3||files.some(f=>f.size>10485760||!['image/jpeg','image/png','image/webp','video/mp4','video/webm','audio/mpeg','audio/mp4','audio/ogg','audio/webm'].includes(f.type)))return respond({erro:'Envie até 3 arquivos de foto, vídeo ou áudio, com até 10 MB cada.'},400);
  let saved:any;
  try{saved=await db('rpc/fsj_registrar_resposta',{method:'POST',body:JSON.stringify({p_token:token,p_resposta:resposta,p_justificativa:justificativa,p_itens_faltantes:itens})});}catch(e){if(String(e).includes('FOLGA_SEMANAL_PENDENTE'))return respond({erro:'FOLGA SEMANAL NÃO REGISTRADA. Registre pelo menos um dia de folga desta semana no quadro inicial antes de responder.',codigo:'folga_semanal_pendente'},409);if(String(e).includes('FSJ_FORA_EXPEDIENTE'))return respond({erro:'As tarefas só podem ser respondidas no horário de expediente: das 7h às 12h e das 14h às 16h20, no horário de Pernambuco. Envio bloqueado.',codigo:'fora_expediente'},403);if(String(e).includes('23505'))return respond({erro:'Esta tarefa já recebeu resposta.'},409);if(String(e).includes('22023'))return respond({erro:'Resposta inválida ou link indisponível.'},400);throw e;}
  const id=saved.id,errors:string[]=[];
  for(const file of files){
   const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-80);
   const path=link.dia+'/'+link.pessoa_id+'/'+id+'/'+crypto.randomUUID()+'-'+safe;
   const up=await fetch(base+'/storage/v1/object/respostas-tarefas/'+path,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':file.type,'x-upsert':'false'},body:file});
   if(!up.ok){errors.push(file.name);continue}
   await db('anexos',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({retorno_id:id,nome:file.name,tipo_mime:file.type,url:path})});
  }
  return respond({ok:true,tarefa_proprietario_id:saved.tarefa_proprietario_id,anexos_nao_salvos:errors});
 }catch(e){console.error('form error',String(e));return respond({erro:'Não foi possível registrar a resposta. Tente novamente.'},500)}
});

