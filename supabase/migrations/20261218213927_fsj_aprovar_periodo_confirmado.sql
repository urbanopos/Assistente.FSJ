-- Gravação transacional de APROVADA. O endpoint autentica o titular ou o link
-- individual do Gestor; somente service_role pode invocar esta operação.
create or replace function public.fsj_aprovar_periodo_confirmado(
 p_actor text, p_task text, p_root text, p_inicio date, p_fim date,
 p_completion text, p_dia date
) returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
 t public.tarefas; root public.tarefas; r public.retornos; pessoa public.pessoas;
 v_ref date; v_at timestamptz; v_executor text; v_first date; v_start date;
 v_span integer; v_members text[]; seen text[] := array[]::text[]; v_row bigint;
begin
 -- Privilégio de edição vigente (consulta não concede aprovação).
 select * into pessoa from public.pessoas where id=p_actor and ativo for share;
 if not found then return false; end if;
 if not exists(select 1 from public.fsj_titularidade where id=true and pessoa_id=p_actor) then
  if lower(pessoa.tipo) <> 'gestor'
    or not coalesce((pessoa.gestor_permissoes->'consulta') ? 'Tarefas em Execução',false)
    or not coalesce((pessoa.gestor_permissoes->'edicao') ? 'Tarefas em Execução',false)
  then return false; end if;
 end if;

 select * into t from public.tarefas where id=p_task for update;
 if not found or t.diaria or t.periodicidade not in ('semanal','quinzenal','mensal','trimestral')
  or lower(t.situacao) like 'arquivad%' or lower(t.situacao) like 'cancelad%' then return false; end if;
 select coalesce(array_agg(distinct a.pessoa_id order by a.pessoa_id),array[]::text[]) into v_members
 from (select pessoa_id from public.tarefa_responsaveis where tarefa_id=t.id
       union select pessoa_id from public.grupo_membros where grupo_id=t.grupo_id) a;
 if lower(pessoa.tipo)='gestor' and not exists(select 1 from public.pessoas p
    where p.id=any(v_members) and p.ativo and lower(p.tipo)='funcionário')
 then return false; end if;

 root:=t;
 while root.ocorrencia_anterior_id is not null loop
  if root.id=any(seen) then return false; end if;
  seen:=array_append(seen,root.id);
  select * into root from public.tarefas where id=root.ocorrencia_anterior_id for update;
  if not found then return false; end if;
 end loop;
 if root.id is distinct from p_root then return false; end if;

 -- Revalidar a mesma evidência consultada, na mesma transação que arquiva.
 if p_completion like 'manual:%' then
  if t.situacao <> 'Concluída' or t.concluida_em is null or t.concluida_por is null
   or t.concluida_em is distinct from substring(p_completion from 8)::timestamptz
   or exists(select 1 from public.retornos where tarefa_id=t.id and tipo='sim' and cancelado_por_revisao is null)
  then return false; end if;
  v_at:=t.concluida_em; v_executor:=t.concluida_por; v_ref:=(v_at at time zone 'America/Recife')::date;
 else
  select * into r from public.retornos where id::text=p_completion and tarefa_id=t.id
   and tipo='sim' and cancelado_por_revisao is null for update;
  if not found then return false; end if;
  v_at:=r.criado_em; v_executor:=r.pessoa_id;
  v_ref:=coalesce(r.dia_previsto,(v_at at time zone 'America/Recife')::date);
 end if;
 if v_ref is null or v_ref>(now() at time zone 'America/Recife')::date
  or (t.interrompida_em is not null and v_ref>=t.interrompida_em) then return false; end if;

 v_span:=case t.periodicidade when 'semanal' then 7 when 'quinzenal' then 14 when 'mensal' then 30 when 'trimestral' then 90 end;
 v_first:=(root.criada_em at time zone 'America/Recife')::date;
 if v_ref < v_first then return false; end if;
 v_first:=v_first+case when v_span=7 then 7-extract(dow from v_first)::int
                else case when extract(isodow from v_first)::int=1 then 7 else 8-extract(isodow from v_first)::int end end;
 v_start:=v_first+floor((v_ref-v_first)::numeric/v_span)::int*v_span;
 if p_inicio is distinct from v_start or p_fim is distinct from v_start+v_span-1
  or p_dia is null or p_dia not between p_inicio and p_fim
  or (p_dia<>v_ref and p_dia<>(v_at at time zone 'America/Recife')::date)
 then return false; end if;

 -- Única chave do período, jamais atualiza tarefas, retornos, número ou recorrência.
 insert into public.fsj_evolucao_periodica(tarefa_id,periodo_inicio,periodo_fim,periodicidade,grupo_id,responsaveis,
   situacao,concluida_por,concluida_em,encerrada_em,encerrada_por,encerramento_tipo,encerramento_observacao)
 values(root.id,p_inicio,p_fim,t.periodicidade,t.grupo_id,v_members,'cumprida',v_executor,v_at,now(),p_actor,
  'arquivamento','Aprovado · '||t.id||' · '||p_completion)
 on conflict(tarefa_id,periodo_inicio,periodo_fim) do update
 set situacao='cumprida',concluida_por=excluded.concluida_por,concluida_em=excluded.concluida_em,
     encerrada_em=excluded.encerrada_em,encerrada_por=excluded.encerrada_por,
     encerramento_tipo=excluded.encerramento_tipo,encerramento_observacao=excluded.encerramento_observacao,atualizada_em=now()
 where fsj_evolucao_periodica.encerrada_em is null and fsj_evolucao_periodica.encerramento_tipo is null
   and fsj_evolucao_periodica.situacao<>'cancelada'
 returning id into v_row;
 return v_row is not null;
end
$$;
revoke all on function public.fsj_aprovar_periodo_confirmado(text,text,text,date,date,text,date) from public,anon,authenticated;
grant execute on function public.fsj_aprovar_periodo_confirmado(text,text,text,date,date,text,date) to service_role;
