(() => {
 const root = 'https://awrxnzbfrsaurzpunuko.supabase.co';
 const form = document.getElementById('consulta');
 const executor = document.getElementById('executor');
 const gestor = document.getElementById('gestor');
 const status = document.getElementById('status');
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

 form.addEventListener('submit', async event => {
  event.preventDefault();
  const token = lerToken(executor.value);
  const informouGestor = !!gestor.value.trim();
  const gestorToken = informouGestor ? lerToken(gestor.value) : FSJEspelho.credencialGestor();
  if (!token || (informouGestor && !gestorToken)) {
   status.textContent = 'Confira o link do executor e o link do Gestor, se informado.';
   return;
  }
  button.disabled = true;
  result.hidden = true;
  status.textContent = 'Consultando tarefas…';
  try {
   const headers = { 'Content-Type': 'application/json' };
   const jwt = localStorage.getItem('fsj_access_token');
   if (jwt && !gestorToken) headers.Authorization = 'Bearer ' + jwt;
   const response = await fetch(root + '/functions/v1/resposta-tarefa', {
    method: 'POST', headers, cache: 'no-store',
    body: JSON.stringify({ action: 'espelho', token, gestor_token: gestorToken })
   });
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

 const token = new URLSearchParams(location.hash.slice(1)).get('token') || '';
 if (uuid.test(token)) {
  executor.value = token;
  if (FSJEspelho.temSessao()) form.requestSubmit();
 }
})();
