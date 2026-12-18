(()=>{
 'use strict';
 const date=d=>d.split('-').reverse().join('/');
 const range=p=>date(p.inicio)+' a '+date(p.fim);
 const key=p=>JSON.stringify([p.root,p.inicio,p.fim]);
 const node=(tag,label)=>{const el=document.createElement(tag);el.textContent=label;return el};
 const legend='Preto: cadastro ou interrupção • Verde-escuro: dia da execução • Azul: demais dias do período cumprido • Vermelho: período vencido sem execução • Verde-claro: período em andamento • Cinza: fora do período • Amarelo: feriado • Verde-claro com identificação: folga • Azul-claro: férias';
 function marks(data){
  const result=new Map();
  for(const row of data.indisponiveis||[]){
   const label=({holiday:'FERIADO',vacation:'FÉRIAS',leave:'FOLGA'})[row.tipo]||'FOLGA';
   result.set(row.dia,{label,color:({holiday:'#f9e3a9',vacation:'#c9dcfa',leave:'#bde7c9'})[row.tipo]||'#bde7c9',description:row.motivo||label});
  }
  for(const h of data.feriados||[]){
   const other=result.get(h.dia);
   const label=other&&other.label!=='FERIADO'?other.label+' · FERIADO':'FERIADO';
   result.set(h.dia,{label,color:'#f9e3a9',description:label+' — '+h.nome});
  }
  return result;
 }
 async function approvals(request,id){
  try{
   const {approved}=await request({action:'aprovados',tarefa_id:id});
   if(Array.isArray(approved))return day=>approved.find(p=>p.periodo_inicio<=day&&day<=p.periodo_fim);
  }catch{}
  return null;
 }
 function approvedDay(cell,period,mark,executed){
  const title=['APROVADO',date(period.periodo_inicio)+' a '+date(period.periodo_fim),mark?.description].filter(Boolean);
  cell.title=title.join(' · ');
  cell.setAttribute('aria-label',cell.querySelector('b').textContent+' · '+cell.title);
  cell.querySelector('small').textContent=['APROVADO',mark?.label].filter(Boolean).join(' · ');
  if(executed||!mark){
   cell.style.background=executed?'#167044':'#dbeafe';
   cell.style.color=executed?'white':'#185aa0';
  }
 }
 function display(cell,day,number,state,mark){
  const [color,label,ink]={
   execution:['#167044','CONCLUÍDA','white'],covered:['#dbeafe','CUMPRIDA','#185aa0'],
   registered:['#111111','CADASTRO','white'],interrupted:['#111111','INTERROMPIDA','white'],
   late:['#b91c1c','NÃO CONCLUÍDA','white'],active:['#def4e4','NO PRAZO'],outside:['#edf0ed','']
  }[state];
  const base=mark&&!['execution','registered','interrupted'].includes(state)?mark.color:color;
  cell.style.cssText='min-width:0;min-height:58px;padding:4px 1px;text-align:center;border-radius:7px;border:1px solid #ccd5cf;opacity:1;white-space:normal;background:'+base+';color:'+(base===color?ink||'#34483b':'#17382c');
  const caption=mark&&!['execution','registered','interrupted'].includes(state)?'':label;
  const small=node('small',[caption,mark?.label].filter(Boolean).join(' · '));
  small.style.cssText='display:block;font-size:clamp(7px,2.1vw,9px);line-height:1.2;overflow-wrap:anywhere';
  cell.replaceChildren(node('b',number),small);
  cell.title=[date(day),label,mark?.description].filter(Boolean).join(' · ');
  cell.setAttribute('aria-label',cell.title);
 }
 function calendar(p,submit,refresh,read=submit){
  const dialog=node('dialog','');
  dialog.setAttribute('aria-label','Conferir período concluído');
  dialog.style.cssText='width:min(94vw,450px);max-height:90dvh;overflow:auto;box-sizing:border-box;padding:14px;border:none;border-radius:14px;color:#163b29;background:white';
  const close=node('button','Fechar');
  close.onclick=()=>dialog.close();
  const message=node('p',submit?'Toque em qualquer dia destacado para aprovar o período.':'Consulta do período concluído.');
  message.setAttribute('role','status');
  const nav=node('div',''),prev=node('button','←'),next=node('button','→'),month=node('strong','');
  nav.style.cssText='display:flex;align-items:center;justify-content:space-between;margin:12px 0';
  nav.append(prev,month,next);
  const grid=node('div','');
  grid.style.cssText='display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;text-align:center';
  const info=node('p',''),keyText=node('p',legend);
  keyText.style.cssText='font-size:12px;line-height:1.4;margin:10px 0';
  info.style.cssText='font-size:12px;margin:5px 0';
  dialog.append(close,node('h3',p.code+' — '+p.text),node('strong','Período de execução: '+range(p)),message,nav,grid,info,keyText);
  const executed=p.completedAt?new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date(p.completedAt)):p.reference;
  let sequence=0;
  let cursor=new Date(p.inicio.slice(0,7)+'-01T12:00:00Z'),busy=false;
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  dialog.onclose=()=>dialog.remove();
  async function approve(day){
   if(busy||!submit||!confirm('Aprovar '+p.code+' de '+range(p)+' e arquivar somente este período?'))return;
   busy=true;close.disabled=true;message.textContent='Registrando aprovação…';
   try{
    const result=await submit({action:'aprovar',root:p.root,inicio:p.inicio,fim:p.fim,completion:p.completion,dia:day});
    if(result?.approved!==true)throw Error();
   }catch{
    busy=false;close.disabled=false;message.textContent='Aprovação não confirmada. Feche e atualize a consulta.';return;
   }
   dialog.close();refresh(p);
  }
  async function draw(){
   const request=++sequence;
   const prefix=cursor.toISOString().slice(0,7);
   prev.disabled=prefix<=p.inicio.slice(0,7);next.disabled=prefix>=p.fim.slice(0,7);
   month.textContent=cursor.toLocaleDateString('pt-BR',{timeZone:'UTC',month:'long',year:'numeric'});
   grid.replaceChildren();
   let off=new Map();
   info.textContent='Consultando folgas e feriados…';
   try{
    const data=await read({action:'calendario',mes:prefix,pessoa:p.executor});
    if(request!==sequence||!dialog.open)return;
    if(!Array.isArray(data?.indisponiveis)||!Array.isArray(data?.feriados))throw Error();
    off=marks(data);info.textContent='';
   }catch{
    if(request!==sequence||!dialog.open)return;
    info.textContent='Folgas e feriados indisponíveis. Reabra para consultar.';
   }
   for(const label of ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'])grid.append(node('b',label));
   for(let i=0;i<cursor.getUTCDay();i++)grid.append(node('span',''));
   for(let n=1;n<=new Date(Date.UTC(cursor.getUTCFullYear(),cursor.getUTCMonth()+1,0)).getUTCDate();n++){
    const day=prefix+'-'+String(n).padStart(2,'0'),b=node('button',String(n));
    const inside=day>=p.inicio&&day<=p.fim;
    b.disabled=!inside||!submit;
    const state=day===p.interrupted?'interrupted':day===p.created?'registered':day===executed?'execution':inside?'covered':'outside';
    display(b,day,n,state,off.get(day));
    if(inside){b.onclick=()=>approve(day);b.style.cursor=submit?'pointer':'default'}
    grid.append(b);
   }
  }
  prev.onclick=()=>{cursor.setUTCMonth(cursor.getUTCMonth()-1);draw()};
  next.onclick=()=>{cursor.setUTCMonth(cursor.getUTCMonth()+1);draw()};
  document.body.append(dialog);dialog.showModal();draw();
 }
 // A chave operacional permanece intacta. Somente a numeração exibida segue a série.
 function original(task,map){
  if(task.diaria||!['semanal','quinzenal','mensal','trimestral','semestral','anual'].includes(task.periodicidade))return task.codigo_tarefa;
  const visited=new Set();
  let row=task;
  while(row?.ocorrencia_anterior_id){
   if(visited.has(row.id))return task.codigo_tarefa;
   visited.add(row.id);
   row=map.get(row.ocorrencia_anterior_id);
  }
  return row?.codigo_tarefa||task.codigo_tarefa;
 }
 async function numbers(tasks,token,action='numeros-quadro'){
  if(!token||!tasks?.length)return;
  try{
   const response=await fetch('https://awrxnzbfrsaurzpunuko.supabase.co/functions/v1/fsj-aprovar-periodos',{
    method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
    body:JSON.stringify({action,token}),signal:AbortSignal.timeout(5000)
   });
   if(!response.ok)return;
   const codes=new Map((await response.json()).codes);
   for(const t of tasks)if(codes.has(t.codigo_tarefa))t.codigo_tarefa=codes.get(t.codigo_tarefa);
  }catch{ /* Uma falha de consulta não impede o acesso ao quadro. */ }
 }
 window.FSJPeriodReview={calendar,key,range,original,numbers,marks,display,legend,approvals,approvedDay};
})();
