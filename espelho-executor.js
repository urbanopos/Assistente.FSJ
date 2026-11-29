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

 function render(data) {
  document.getElementById('responsavel').textContent = data.responsavel;
  document.getElementById('perfil').textContent = data.perfil + ' · Somente consulta · ' + data.dia.split('-').reverse().join('/');
  const list = document.getElementById('tarefas');
  list.replaceChildren();
  for (const task of data.tarefas) {
   const item = document.createElement('li');
   const details = document.createElement('details');
   const title = document.createElement('summary');
   title.textContent = [task.codigo_tarefa || 'Tarefa', task.situacao].filter(Boolean).join(' · ');
   const description = document.createElement('pre');
   description.textContent = task.descricao || 'Sem descrição';
   const meta = document.createElement('p');
   meta.className = 'meta';
   meta.textContent = [task.periodicidade, task.prioridade, task.grupo ? 'Grupo' : 'Individual'].filter(Boolean).join(' · ');
   details.append(title, description, meta);
   details.open = data.tarefas.length === 1;
   item.append(details);
   list.append(item);
  }
  result.hidden = false;
  status.textContent = data.tarefas.length ? '' : 'Nenhuma tarefa em aberto para este acesso.';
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
