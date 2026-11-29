(() => {
 const pagina = new URL('espelho-executor.html', document.currentScript.src);
 pagina.searchParams.set('v', '20261129-05');
 const chaveGestor = 'fsj_espelho_gestor';

 function guardarGestor(token) {
  try { sessionStorage.setItem(chaveGestor, token); } catch {}
 }

 function credencialGestor() {
  try { return sessionStorage.getItem(chaveGestor) || ''; } catch { return ''; }
 }

 function temSessao() {
  try { return !!(credencialGestor() || localStorage.getItem('fsj_access_token')); }
  catch { return false; }
 }

 function link(local, token = '') {
  if (!local || local.querySelector('[data-fsj-espelho]')) return;
  const url = new URL(pagina);
  if (token) url.hash = new URLSearchParams({ token }).toString();
  const atalho = document.createElement('a');
  atalho.href = url.href;
  atalho.dataset.fsjEspelho = '';
  atalho.textContent = 'Consultar espelho do executor';
  local.append(document.createElement('br'), atalho);
 }

 window.FSJEspelho = { link, guardarGestor, credencialGestor, temSessao };
})();
