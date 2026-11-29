import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';

const source = readFileSync(process.env.FSJ_ESPELHO_TEST_SOURCE || new URL('../supabase/functions/resposta-tarefa/index.ts', import.meta.url), 'utf8');
const script = stripTypeScriptTypes(source);
const executorToken = '10000000-0000-4000-8000-000000000001';
const gestorToken = '10000000-0000-4000-8000-000000000002';
const taskToken = '10000000-0000-4000-8000-000000000003';
const origin = 'https://urbanopos.github.io';

function fixture({ gestorAutorizado = true, titularAtivo = true, vinculoAtivo = true } = {}) {
 let handler;
 const calls = [];
 const fetch = async (href, options = {}) => {
  const url = new URL(href);
  const query = url.searchParams;
  const matches = (field, value) => query.get(field) === 'eq.' + value;
  const token = query.get('token')?.slice(3);
  calls.push({ path: url.pathname, method: options.method || 'GET' });
  let rows = [];
  if (url.pathname.endsWith('/auth/v1/user')) {
   if (options.headers.Authorization !== 'Bearer titular-verificado') return new Response('{}', { status: 401 });
   rows = { id: 'titular-auth' };
  } else if (url.pathname.endsWith('/fsj_titularidade')) {
   rows = matches('auth_user_id','titular-auth') && titularAtivo ? [{ pessoa_id: 'titular' }] : [];
  } else if (url.pathname.endsWith('/quadros_do_dia')) {
   if (token === executorToken) rows = [{ pessoa_id: 'exec', dia: '2026-10-25', expira_em: '2026-10-26' }];
   if (token === gestorToken) rows = [{ pessoa_id: 'gestor', dia: '2026-10-25', expira_em: '2026-10-26' }];
  } else if (url.pathname.endsWith('/links_resposta') && token === taskToken) {
   rows = [{ pessoa_id: 'exec', tarefa_id: 'tarefa-1' }];
  } else if (url.pathname.endsWith('/pessoas')) {
   if (matches('id','gestor')) rows = [{ tipo: 'Gestor', gestor_permissoes: { consulta: gestorAutorizado ? ['Tarefas em Execução'] : [] } }];
   if (matches('id','exec')) rows = [{ tipo: 'Funcionário', nome: 'Carlos fictício', ativo: true }];
  } else if (url.pathname.endsWith('/tarefa_responsaveis') && matches('pessoa_id','exec') && vinculoAtivo) {
   rows = [{ tarefa_id: 'tarefa-1' }];
  } else if (url.pathname.endsWith('/tarefas')) {
   assert.equal(query.get('id'), 'in.("tarefa-1")');
   rows = [{ id: 'tarefa-1', codigo_tarefa: 'Tar-1', descricao: 'Conferir a cerca', situacao: 'Em aberto', prioridade: 'normal' }];
  } else if (url.pathname.endsWith('/rpc/fsj_dias_dispensa_tarefa')) {
   rows = [{ tipo: 'leave' }];
  }
  return Response.json(rows);
 };
 runInNewContext(script, {
  Deno: { env: { get: key => key === 'SUPABASE_URL' ? 'https://example.invalid' : 'ficticio' }, serve: fn => { handler = fn; } },
  fetch, Request, Response, console
 });
 return {
  calls,
  async consultar(data, authorization) {
   const headers = { 'Content-Type': 'application/json', Origin: origin };
   if (authorization) headers.Authorization = authorization;
   return handler(new Request('https://example.invalid', { method: 'POST', body: JSON.stringify(data), headers }));
  }
 };
}

test('executor em folga continua bloqueado no quadro normal e não obtém o espelho só com seu link', async () => {
 const api = fixture();
 const comum = await api.consultar({ action: 'board', token: executorToken });
 assert.equal(comum.status, 403);
 assert.equal((await comum.json()).codigo, 'dia_de_folga');
 for (const dados of [{}, { gestor_token: executorToken }, { perfil: 'Proprietário' }]) {
  const espelho = await api.consultar({ action: 'espelho', token: executorToken, ...dados });
  assert.equal(espelho.status, 403);
 }
});

test('Proprietário autenticado consulta pelo link anterior sem consultar a folga do executor nem gravar dados', async () => {
 const api = fixture();
 const r = await api.consultar({ action: 'espelho', token: executorToken }, 'Bearer titular-verificado');
 assert.equal(r.status, 200);
 const data = await r.json();
 assert.equal(data.perfil, 'Proprietário');
 assert.equal(data.responsavel, 'Carlos fictício');
 assert.equal(data.tarefas[0].codigo_tarefa, 'Tar-1');
 assert.equal(data.tarefas[0].token, undefined);
 assert.ok(api.calls.every(call => call.method === 'GET'));
 assert.ok(!api.calls.some(call => call.path.endsWith('fsj_dias_dispensa_tarefa')));
});

test('Gestor usa a própria credencial com autorização atual de consulta', async () => {
 for (const gestorAutorizado of [true, false]) {
  const api = fixture({ gestorAutorizado });
  const r = await api.consultar({ action: 'espelho', token: taskToken, gestor_token: gestorToken });
  assert.equal(r.status, gestorAutorizado ? 200 : 403);
  if (gestorAutorizado) assert.equal((await r.json()).perfil, 'Gestor');
  assert.ok(api.calls.every(call => call.method === 'GET'));
 }
});

test('uma sessão titular revogada ou um vínculo removido impedem a consulta', async () => {
 const semTitular = await fixture({ titularAtivo: false }).consultar(
  { action: 'espelho', token: executorToken }, 'Bearer titular-verificado'
 );
 assert.equal(semTitular.status, 403);
 const semVinculo = await fixture({ vinculoAtivo: false }).consultar(
  { action: 'espelho', token: taskToken, gestor_token: gestorToken }
 );
 assert.equal(semVinculo.status, 404);
});
