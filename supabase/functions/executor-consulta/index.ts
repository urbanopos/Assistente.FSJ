/* Read-only executor consultation. Existing ownership and supervisor scopes remain authoritative. */
const base=Deno.env.get('SUPABASE_URL')!;
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default;
const headers={'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'https://urbanopos.github.io','Access-Control-Allow-Headers':'content-type,authorization,apikey','Access-Control-Allow-Methods':'POST,OPTIONS'};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
async function db(path:string,body?:unknown){
 const r=await fetch(base+'/rest/v1/'+path,{method:body===undefined?'GET':'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error('Consulta indisponível');return r.json();
}
const field=(value:unknown)=>typeof value==='string'&&value.length>0&&value.length<=200?value:null;
const active=(value:unknown)=>!/(conclu|arquivad)/i.test(String(value||''));
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers});
 if(req.method!=='POST')return reply({erro:'Método não permitido'},405);
 try{
  const body=await req.json(),pid=field(body.pessoa_id),tid=field(body.tarefa_id);
  if(!pid||!tid)return reply({erro:'Selecione o executor e a tarefa'},400);
  if(body.action&&body.action!=='detail')return reply({erro:'Esta consulta não permite alterações'},403);
  // A supplied individual token never falls back to a saved administrative session.
  if(Object.hasOwn(body,'token')){
   const token=field(body.token);if(!token||!/^[0-9a-f-]{36}$/i.test(token))return reply({erro:'Acesso indisponível'},403);
   const f='token=eq.'+encodeURIComponent(token)+'&select=pessoa_id,expira_em';
   let identities=await db('quadros_do_dia?'+f);if(!identities.length)identities=await db('links_resposta?'+f);
   const identity=identities[0];if(!identity)return reply({erro:'Acesso indisponível'},403);
   const who=(await db('pessoas?id=eq.'+encodeURIComponent(identity.pessoa_id)+'&ativo=eq.true&select=id,tipo'))[0];
   if(!who||who.tipo==='visitante')return reply({erro:'Acesso indisponível'},403);
   if(!/^gestor$/i.test(String(who.tipo||'').trim())){
    const [owner]=await db('fsj_titularidade?id=eq.true&select=pessoa_id');
    if(owner?.pessoa_id!==identity.pessoa_id){
     const dia=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date());
     const dispensas=await db('rpc/fsj_dias_dispensa_tarefa',{p_pessoa:identity.pessoa_id,p_inicio:dia,p_fim:dia});
     if(!Array.isArray(dispensas))throw Error('Calendário de folgas indisponível.');
     if(dispensas.length)return reply({erro:'Acesso às tarefas bloqueado. Hoje há folga, férias ou feriado registrado no seu calendário.',codigo:'dia_de_folga'},403);
    }
   }
   const scope=await db('rpc/fsj_supervisor_demandas',{p_token:token});
   const task=(scope.tarefas||[]).find((t:any)=>t.id===tid);
   if(!(scope.pessoas||[]).some((p:any)=>p.id===pid)||!task||(task.responsaveis||[]).every((p:any)=>p.id!==pid))return reply({erro:'Executor ou tarefa fora da sua gestão'},403);
  }else{
   const auth=req.headers.get('Authorization')||'';if(!/^Bearer\s+\S+$/i.test(auth))return reply({erro:'Autenticação necessária'},401);
   const userResponse=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:auth},signal:AbortSignal.timeout(20000)});
   if(!userResponse.ok)return reply({erro:'Autenticação necessária'},401);
   const user=await userResponse.json();if(!user.id)return reply({erro:'Autenticação necessária'},401);
   const owners=await db('fsj_titularidade?id=eq.true&auth_user_id=eq.'+encodeURIComponent(user.id)+'&select=pessoa_id');
   if(owners.length!==1||!(await db('pessoas?id=eq.'+encodeURIComponent(owners[0].pessoa_id)+'&ativo=eq.true&select=id')).length)return reply({erro:'Gestão não autorizada'},403);
  }
  const person=(await db('pessoas?id=eq.'+encodeURIComponent(pid)+'&ativo=eq.true&select=id,nome,identificacao,tipo'))[0];
  const task=(await db('tarefas?id=eq.'+encodeURIComponent(tid)+'&select=id,codigo_tarefa,descricao,situacao,grupo_id,diaria,periodicidade'))[0];
  if(!person||person.tipo==='visitante'||!task||!active(task.situacao))return reply({erro:'Tarefa em aberto indisponível'},403);
  let assigned=(await db('tarefa_responsaveis?tarefa_id=eq.'+encodeURIComponent(tid)+'&pessoa_id=eq.'+encodeURIComponent(pid)+'&select=pessoa_id')).length>0;
  if(!assigned&&task.grupo_id)assigned=(await db('grupo_membros?grupo_id=eq.'+encodeURIComponent(task.grupo_id)+'&pessoa_id=eq.'+encodeURIComponent(pid)+'&select=pessoa_id')).length>0;
  if(!assigned)return reply({erro:'Executor não vinculado à tarefa'},403);
  const filter='tarefa_id=eq.'+encodeURIComponent(tid)+'&pessoa_id=eq.'+encodeURIComponent(pid);
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Recife',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const [executions,responses,history,questions]=await Promise.all([
   db('execucoes_tarefa?'+filter+(task.diaria?'&dia=eq.'+day:'')+'&select=estado,iniciado_em,retomado_em,suspenso_em,concluido_em&order=iniciado_em.desc&limit=1'),
   db('retornos?'+filter+'&select=tipo,conteudo,itens_faltantes,criado_em,dia_previsto,cancelado_por_revisao&order=criado_em.desc&limit=100'),
   db('execucoes_historico?'+filter+'&select=acao,criado_em&order=criado_em.desc&limit=100'),
   db('sugestoes_tarefas?tipo=eq.duvida&tarefa_origem_id=eq.'+encodeURIComponent(tid)+'&pessoa_id=eq.'+encodeURIComponent(pid)+'&select=descricao,observacoes,estado,criado_em,decidido_em&order=criado_em.desc&limit=100')
  ]);
  return reply({somente_leitura:true,code:task.codigo_tarefa,description:task.descricao,person:person.identificacao||person.nome,state:task.situacao,execution:executions[0]||null,reply:responses.find((r:any)=>!r.cancelado_por_revisao&&['sim','nao'].includes(r.tipo)&&(!task.diaria||r.dia_previsto===day))||null,history,questions,atualizado_em:new Date().toISOString(),limite_registros:100});
 }catch{return reply({erro:'Não foi possível consultar os registros autorizados'},403);}
});
