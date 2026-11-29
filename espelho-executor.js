(() => {
 const root = 'https://awrxnzbfrsaurzpunuko.supabase.co';
 const chavePublica = 'sb_publishable_IU8K4qN5LLWSmr8Z4vYxMA_NiEY9gu3';
 const form = document.getElementById('consulta');
 const executor = document.getElementById('executor');
 const gestor = document.getElementById('gestor');
 const status = document.getElementById('status');
 const acessoProprietario = document.getElementById('acesso-proprietario');
 let sessaoAoReabrir;
 const result = document.getElementById('resultado');
 const button = document.getElementById('abrir');
 const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

 function lerToken(valor) {
  const text = valor.trim();
  if (uuid.test(text)) return text;
  try {
   const url = new URL(text);
   if (url.origin !== location.origin) return '';
   const token = new URLSearchParams(url.hash.slice(1)).get('token') || url.searchParams.get('token') || '';
   return uuid.test(token) ? token : '';
  } catch { return ''; }
 }

 const detalhe = document.getElementById('detalhe');
 const texto = document.getElementById('texto-detalhe');
 const colunas = document.getElementById('colunas-detalhe');
 const lista = document.getElementById('tarefas');
 const responsavel = document.getElementById('responsavel');
 const paginador = document.getElementById('paginador');
 const anterior = document.getElementById('anterior');
 const seguinte = document.getElementById('seguinte');
 const pagina = document.getElementById('pagina');
 let paginaLista = 0;
 let paginaDetalhe = 0;
 let ultimoBotao = null;
 let tarefas = [];

 function paginarDetalhe() {
  if (detalhe.hidden || !texto.clientWidth || !texto.clientHeight) return;
  const largura = texto.getBoundingClientRect().width;
  colunas.style.setProperty('--largura-pagina', largura + 'px');
  const total = Math.max(1, Math.round(texto.scrollWidth / largura));
  paginaDetalhe = Math.max(0, Math.min(paginaDetalhe, total - 1));
  texto.scrollLeft = paginaDetalhe * largura;
  pagina.textContent = (paginaDetalhe + 1) + ' / ' + total;
  anterior.disabled = paginaDetalhe === 0;
  seguinte.disabled = paginaDetalhe >= total - 1;
 }

 new ResizeObserver(paginarDetalhe).observe(texto);

 function mostrarDetalhe(tarefa, origem) {
  FSJMobileTaskPages.clear(lista);
  ultimoBotao = origem;
  paginaDetalhe = 0;
  result.hidden = true;
  detalhe.hidden = false;
  const titulo = document.getElementById('codigo-detalhe');
  titulo.textContent = tarefa.codigo_tarefa || 'Tarefa';
  document.getElementById('meta-detalhe').textContent = [
   tarefa.situacao, tarefa.periodicidade, tarefa.prioridade, tarefa.grupo ? 'Grupo' : 'Individual'
  ].filter(Boolean).join(' · ');
  colunas.textContent = tarefa.descricao || 'Sem descrição';
  anterior.onclick = () => { paginaDetalhe--; paginarDetalhe(); };
  seguinte.onclick = () => { paginaDetalhe++; paginarDetalhe(); };
  paginarDetalhe();
  titulo.focus({ preventScroll: true });
 }

 function mostrarLista() {
  detalhe.hidden = true;
  result.hidden = false;
  paginador.hidden = tarefas.length === 0;
  status.textContent = tarefas.length ? '' : 'Nenhuma tarefa em aberto para este acesso.';
  if (!tarefas.length) return;
  FSJMobileTaskPages.bind({
   key: lista, list: lista, pager: paginador, cards: [...lista.children], page: paginaLista,
   afterPage(index) {
    paginaLista = index;
    if (!ultimoBotao) return;
    (ultimoBotao.getClientRects().length ? ultimoBotao : responsavel).focus({ preventScroll: true });
    ultimoBotao = null;
   }
  });
 }

 function render(data) {
  responsavel.textContent = data.responsavel;
  document.getElementById('perfil').textContent = data.perfil + ' · Somente consulta · ' + data.dia.split('-').reverse().join('/');
  tarefas = data.tarefas;
  paginaLista = 0;
  lista.replaceChildren();
  for (const tarefa of tarefas) {
   const item = document.createElement('li');
   const link = document.createElement('button');
   link.type = 'button';
   link.className = 'tarefa';
   const codigo = document.createElement('strong');
   codigo.textContent = tarefa.codigo_tarefa || 'Tarefa';
   const situacao = document.createElement('small');
   situacao.textContent = tarefa.situacao || '';
   link.append(codigo, situacao);
   link.addEventListener('click', () => mostrarDetalhe(tarefa, link));
   item.append(link);
   lista.append(item);
  }
  form.hidden = true;
  mostrarLista();
  responsavel.focus({ preventScroll: true });
 }

 document.getElementById('voltar-tarefas').addEventListener('click', mostrarLista);
 document.getElementById('nova-consulta').addEventListener('click', () => {
  FSJMobileTaskPages.clear(lista);
  result.hidden = true;
  paginador.hidden = true;
  status.textContent = '';
  form.hidden = false;
  executor.focus({ preventScroll: true });
  executor.select();
 });

 async function renovarSessao(jwtAnterior) {
  const jwtSalvo = localStorage.getItem('fsj_access_token');
  if (jwtSalvo && jwtSalvo !== jwtAnterior) return jwtSalvo;

  const refresh = localStorage.getItem('fsj_refresh_token');
  if (!refresh) return null;
  const response = await fetch(root + '/auth/v1/token?grant_type=refresh_token', {
   method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(10000),
   headers: { apikey: chavePublica, 'Content-Type': 'application/json' },
   body: JSON.stringify({ refresh_token: refresh })
  });

  const nova = response.ok ? await response.json() : null;
  // Se outra aba renovou ou encerrou a sessão, preservar a decisão mais recente.
  if (jwtSalvo !== localStorage.getItem('fsj_access_token') ||
      refresh !== localStorage.getItem('fsj_refresh_token')) {
   return localStorage.getItem('fsj_access_token');
  }
  if (response.status === 400 || response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw Error('Não foi possível renovar a sessão agora. Tente novamente.');
  if (!nova?.access_token || !nova.refresh_token) return null;
  localStorage.setItem('fsj_access_token', nova.access_token);
  localStorage.setItem('fsj_refresh_token', nova.refresh_token);
  return nova.access_token;
 }

 function consultarEspelho(token, gestorToken, jwt) {
  const headers = { 'Content-Type': 'application/json' };
  if (jwt) headers.Authorization = 'Bearer ' + jwt;
  return fetch(root + '/functions/v1/resposta-tarefa', {
   method: 'POST', headers, cache: 'no-store',
   body: JSON.stringify({ action: 'espelho', token, gestor_token: gestorToken })
  });
 }

 async function consultarComoProprietario(token) {
  const jwtAtual = localStorage.getItem('fsj_access_token');
  let response = jwtAtual ? await consultarEspelho(token, '', jwtAtual) : null;
  if (response && response.status !== 401) return response;
  const jwtNovo = await renovarSessao(jwtAtual);
  if (jwtNovo) response = await consultarEspelho(token, '', jwtNovo);
  if (!response || response.status === 401) {
   acessoProprietario.hidden = false;
   throw Error('A sessão do Proprietário precisa ser reaberta. Depois, volte a esta aba e toque em Consultar tarefas.');
  }
  return response;
 }

 form.addEventListener('submit', async event => {
  event.preventDefault();
  const token = lerToken(executor.value);
  const informouGestor = !!gestor.value.trim();
  const gestorToken = informouGestor ? lerToken(gestor.value) : FSJEspelho.credencialGestor();
  if (!token || (informouGestor && !gestorToken)) {
   status.textContent = 'Confira o link do executor e o link do Gestor, se informado.';
   return;
  }
  sessaoAoReabrir = undefined;
  button.disabled = true;
  result.hidden = true;
  acessoProprietario.hidden = true;
  status.textContent = 'Consultando tarefas…';
  try {
   const response = gestorToken
    ? await consultarEspelho(token, gestorToken)
    : await consultarComoProprietario(token);
   const data = await response.json();
   if (!response.ok) throw Error(data.erro || 'Consulta indisponível.');
   if (data.perfil === 'Gestor' && informouGestor) FSJEspelho.guardarGestor(gestorToken);
   gestor.value = '';
   document.getElementById('credencial').open = false;
   render(data);
  } catch (error) {
   status.textContent = error.message || 'Consulta indisponível.';
  } finally {
   button.disabled = false;
  }
 });

 acessoProprietario.addEventListener('click', () => {
  sessaoAoReabrir = localStorage.getItem('fsj_access_token');
 });

 function retomarConsulta() {
  if (document.hidden || button.disabled || sessaoAoReabrir === undefined) return;
  const jwt = localStorage.getItem('fsj_access_token');
  if (jwt && jwt !== sessaoAoReabrir) form.requestSubmit();
 }

 window.addEventListener('storage', event => {
  if (event.key === 'fsj_access_token') retomarConsulta();
 });
 document.addEventListener('visibilitychange', retomarConsulta);
 window.addEventListener('pageshow', retomarConsulta);

 const token = new URLSearchParams(location.hash.slice(1)).get('token') || '';
 if (uuid.test(token)) {
  executor.value = token;
  if (FSJEspelho.temSessao() || localStorage.getItem('fsj_refresh_token')) form.requestSubmit();
 }
})();
