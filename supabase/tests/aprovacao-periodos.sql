do $test$
declare p record; owner_id text; manager_id text; before_count bigint; before_task jsonb; before_return jsonb;
begin
 select pessoa_id into owner_id from public.fsj_titularidade where id=true;
 select id into manager_id from public.pessoas where ativo and lower(tipo)='gestor' and not coalesce((gestor_permissoes->'edicao') ? 'Tarefas em Execução',false) limit 1;
 select count(*) into before_count from public.fsj_evolucao_periodica;
 with recursive lineage as (
 select id task,id root,ocorrencia_anterior_id prev,criada_em from public.tarefas where periodicidade='semanal'
 union all select l.task,t.id,t.ocorrencia_anterior_id,t.criada_em from lineage l join public.tarefas t on t.id=l.prev
 ), candidate as (
 select l.root,t.id task,r.id proof,coalesce(r.dia_previsto,(r.criado_em at time zone 'America/Recife')::date) ref,
 (l.criada_em at time zone 'America/Recife')::date + 7-extract(dow from l.criada_em at time zone 'America/Recife')::int first
 from lineage l join public.tarefas t on t.id=l.task join public.retornos r on r.tarefa_id=t.id
 where l.prev is null and r.tipo='sim' and r.cancelado_por_revisao is null and lower(t.situacao) not like 'arquivad%' and (t.interrompida_em is null or r.dia_previsto<t.interrompida_em)
 ), bounds as (select *,first+floor((ref-first)::numeric/7)::int*7 inicio from candidate)
 select * into p from bounds b where b.ref>=b.first and not exists(select 1 from public.fsj_evolucao_periodica e where e.tarefa_id=b.root and e.periodo_inicio=b.inicio and e.periodo_fim=b.inicio+6 and (e.encerrada_em is not null or e.encerramento_tipo is not null or e.situacao='cancelada')) order by ref desc limit 1;
 if not found or owner_id is null or manager_id is null then raise exception 'Fixture indisponível';end if;
 select to_jsonb(t) into before_task from public.tarefas t where t.id=p.task;
 select to_jsonb(r) into before_return from public.retornos r where r.id=p.proof;
 begin
  if public.fsj_aprovar_periodo_confirmado(manager_id,p.task,p.root,p.inicio,p.inicio+6,p.proof::text,p.ref) is distinct from false then raise exception 'Gestor sem edição aprovou';end if;
  if public.fsj_aprovar_periodo_confirmado(owner_id,p.task,p.root,p.inicio,p.inicio+7,p.proof::text,p.ref) is distinct from false then raise exception 'Intervalo inválido aprovado';end if;
  if public.fsj_aprovar_periodo_confirmado(owner_id,p.task,p.root,p.inicio,p.inicio+6,p.proof::text,p.ref) is distinct from true then raise exception 'Aprovação válida falhou';end if;
  if public.fsj_aprovar_periodo_confirmado(owner_id,p.task,p.root,p.inicio,p.inicio+6,p.proof::text,p.ref) is distinct from false then raise exception 'Duplicidade aceita';end if;
  if not exists(select 1 from public.fsj_evolucao_periodica where tarefa_id=p.root and periodo_inicio=p.inicio and periodo_fim=p.inicio+6 and encerrada_por=owner_id and encerramento_tipo='arquivamento') then raise exception 'Auditoria ausente';end if;
  if before_task is distinct from (select to_jsonb(t) from public.tarefas t where t.id=p.task) or before_return is distinct from (select to_jsonb(r) from public.retornos r where r.id=p.proof) then raise exception 'Registro original alterado';end if;
  raise exception using errcode='P0001',message='FSJ_TEST_ROLLBACK_OK';
 exception when raise_exception then
  if sqlerrm<>'FSJ_TEST_ROLLBACK_OK' then raise; end if;
 end;
 if before_count<>(select count(*) from public.fsj_evolucao_periodica) then raise exception 'Rollback falhou';end if;
end $test$;
select count(*) filter(where encerramento_tipo='arquivamento') approved_count,count(*) total_evolution,
 has_function_privilege('anon','public.fsj_aprovar_periodo_confirmado(text,text,text,date,date,text,date)','execute') anon_allowed,
 has_function_privilege('authenticated','public.fsj_aprovar_periodo_confirmado(text,text,text,date,date,text,date)','execute') authenticated_allowed,
 has_function_privilege('service_role','public.fsj_aprovar_periodo_confirmado(text,text,text,date,date,text,date)','execute') service_allowed
 from public.fsj_evolucao_periodica;