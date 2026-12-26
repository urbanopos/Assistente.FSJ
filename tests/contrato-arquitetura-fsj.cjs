const fs=require('node:fs');
const assert=require('node:assert/strict');
const test=require('node:test');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('Desktop mantém contrato de inativação de grupos e histórico',()=>{
 const html=read('index.html');
 assert.match(html,/async function fsjExcluirGrupoNaPessoas\(\)/);
 assert.match(html,/async function delGroup\(id\)/);
 assert.match(html,/ativo:false,excluido_em/);
 assert.match(html,/S\.groups\.filter\(g=>g\.ativo!==false\)/);
 assert.doesNotMatch(html,/Exclusão bloqueada: existem tarefas vinculadas ao grupo/);
});
test('Interface celular e desktop existem independentemente',()=>{
 assert.ok(fs.existsSync(path.join(root,'index.html')));
 assert.ok(fs.existsSync(path.join(root,'celular','interface.min.js')));
 assert.ok(fs.existsSync(path.join(root,'celular','proprietario.min.js')));
});
test('Simulador visitante permanece separado',()=>{
 const html=read('visitante.html');
 assert.match(html,/simuladores\/index\.html\?origem=visitante/);
 const simulador=read('simuladores/index.html');
 assert.match(simulador,/fictíci/i);
 assert.doesNotMatch(simulador,/https?:\/\/[^'"\s]+\.supabase\.co/i);
});
test('Contrato de arquitetura está versionado',()=>{
 const c=read('docs/CONTRATO-ARQUITETURA-FSJ.md');
 for(const term of ['layouts independentes','PostgreSQL operacional da VM','histórica','Celular','Desktop'])assert.ok(c.includes(term),term);
});
