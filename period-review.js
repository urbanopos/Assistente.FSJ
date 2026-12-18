(()=>{
 'use strict';
 const supported=f=>['semanal','quinzenal','mensal','trimestral'].includes(String(f||'').toLowerCase());
 const date=d=>d.split('-').reverse().join('/');
 const executionDay=p=>{const actual=p.completedAt?new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date(p.completedAt)):p.reference;return actual>=p.inicio&&actual<=p.fim?actual:p.reference};
 const forDay=(items,t,day)=>items.find(p=>(p.task===t.id||p.root===t.id||p.code===(t.originalCode||t.codigo_tarefa))&&p.inicio<=day&&day<=p.fim&&(executionDay(p)===day||p.reference===day));
 const range=p=>date(p.inicio)+' a '+date(p.fim);
 const key=p=>JSON.stringify([p.root,p.inicio,p.fim]);
 const node=(tag,label)=>{const el=document.createElement(tag);el.textContent=label;return el};
 const legend='Preto: cadastro ou interrupção • Verde-escuro: dia da execução • Azul: demais dias do período cumprido • Vermelho: período vencido sem execução • Verde-claro: período em andamento • Cinza: fora do período • Marcações verdes: mesmas datas e motivos de Folgas e Feriados do executor • Roxo: período aprovado (dias de trabalho)';
 // A agenda individual é a fonte da apresentação. A RPC de dispensas mantém as
 // restrições operacionais, inclusive quando uma dispensa não foi marcada no cadastro.
 function marks(data){
  const result=new Map(),personal=Array.isArray(data.folgas_datas);
  const official=(raw,tipo)=>{
   const reason=String(raw||''),comp=reason.startsWith('Folga compensatória');
   const holiday=comp?reason.match(/feriado compensado: (\d{4}-\d{2}-\d{2})/i)?.[1]:null;
   const label=comp?'Folga Compensatória':reason;
   const description=comp?(holiday?'Folga Compensatória — feriado compensado em '+date(holiday):'Folga Compensatória'):reason;
   return {label,description:description||'Data marcada no calendário individual',tipo:tipo||(/^feriado/i.test(reason)?'holiday':/^férias/i.test(reason)?'vacation':'leave'),color:'#d3ead9',border:'2px solid #197642',official:true};
  };
  for(const row of data.indisponiveis||[]){
   if(!row?.dia)continue;
   const reason=String(row.motivo||({holiday:'Feriado',vacation:'Férias',leave:'Folga semanal'})[row.tipo]||'Dispensa');
   if(!personal){
    const label=row.tipo==='holiday'?'Feriado':row.tipo==='vacation'?'Férias':reason;
    result.set(row.dia,{...official(label,row.tipo),description:reason});
   }else{
    // Não inventar marcação na agenda pessoal (ex.: feriado padrão sem registro).
    // Mesmo sem marca visual, a dispensa não é dia de trabalho nem recebe APROVADA.
    result.set(row.dia,{label:row.tipo==='vacation'?'Férias':'',description:reason,tipo:row.tipo,color:row.tipo==='vacation'?'#c9dcfa':'#f5faf8',border:'1px solid #bdcec9',official:false});
   }
  }
  if(personal)for(const d of data.folgas_datas){
   if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))continue;
   result.set(d,official(data.folgas_motivos?.[d]||'',result.get(d)?.tipo));
  }
  return result;
 }
 function paintMark(cell,mark){
  if(!mark)return;
  cell.style.background=mark.color;
  cell.style.color='#17382c';
  if(mark.border)cell.style.border=mark.border;
  cell.style.opacity='1';
 }
 async function approvals(request,id){
  try{
   const {approved}=await request({action:'aprovados',tarefa_id:id});
   if(Array.isArray(approved))return day=>approved.find(p=>p.periodo_inicio<=day&&day<=p.periodo_fim);
  }catch{}
  return null;
 }
 function approvedDay(cell,period,mark){
  const title=mark?mark.description:'APROVADA · '+date(period.periodo_inicio)+' a '+date(period.periodo_fim);
  cell.title=title;
  cell.setAttribute('aria-label',cell.querySelector('b').textContent+' · '+title);
  cell.querySelector('small').textContent=mark?mark.label:'APROVADA';
  cell.style.background=mark?mark.color:'#6B21A8';
  cell.style.color=mark?'#17382c':'#FFFFFF';
  if(mark)paintMark(cell,mark);
  cell.style.cursor='default';
  cell.removeAttribute('role');cell.removeAttribute('tabindex');cell.onclick=null;cell.onkeydown=null;
  if('disabled' in cell)cell.disabled=true;
  return !mark;
 }
 async function approve(p,day,submit){
  if(!submit||!confirm('Confirma a aprovação de '+p.code+' de '+range(p)+'? Somente este período será arquivado.'))return false;
  const result=await submit({action:'aprovar',root:p.root,inicio:p.inicio,fim:p.fim,completion:p.completion,dia:day});
  if(result?.approved!==true)throw Error('Aprovação não confirmada');
  return true;
 }
 function bindApproval(cell,p,day,submit,after,onError){
  if(!p||!submit)return;
  let busy=false;
  cell.setAttribute('role','button');cell.tabIndex=0;cell.style.cursor='pointer';
  const run=async()=>{if(busy)return;busy=true;try{if(await approve(p,day,submit))await after(p);}catch(e){onError?.(e)}finally{busy=false}};
  cell.onclick=run;cell.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();run()}};
 }
 function display(cell,day,number,state,mark){
  const [color,label,ink]={
   execution:['#167044','CONCLUÍDA','white'],covered:['#dbeafe','CUMPRIDA','#185aa0'],
   registered:['#111111','CADASTRO','white'],interrupted:['#111111','INTERROMPIDA','white'],
   late:['#b91c1c','NÃO CONCLUÍDA','white'],active:['#def4e4','NO PRAZO'],outside:['#edf0ed','']
  }[state];
  const base=mark?mark.color:color;
  cell.style.cssText='min-width:0;min-height:58px;padding:4px 1px;text-align:center;border-radius:7px;border:1px solid #ccd5cf;opacity:1;white-space:normal;background:'+base+';color:'+(base===color?ink||'#34483b':'#17382c');
  if(mark)paintMark(cell,mark);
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
  const message=node('p',submit?'Toque em CONCLUÍDA para aprovar o período.':'Consulta do período concluído.');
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
  const executed=executionDay(p);let approved=false;
  let sequence=0;
  let cursor=new Date((executed||p.inicio).slice(0,7)+'-01T12:00:00Z'),busy=false;
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  dialog.onclose=()=>dialog.remove();
  async function approveSelected(day){
   if(busy||approved||!submit)return;
   busy=true;close.disabled=true;
   try{
    if(!await approve(p,day,submit))return;
    approved=true;message.textContent='Período aprovado. Somente este período foi arquivado.';
    refresh(p);await draw();
   }catch{message.textContent='Aprovação não confirmada. Atualize a consulta.'}
   finally{busy=false;close.disabled=false}
  }
  async function draw(){
   const request=++sequence;
   const prefix=cursor.toISOString().slice(0,7);
   prev.disabled=prefix<=p.inicio.slice(0,7);next.disabled=prefix>=p.fim.slice(0,7);
   month.textContent=cursor.toLocaleDateString('pt-BR',{timeZone:'UTC',month:'long',year:'numeric'});
   grid.replaceChildren();
   let off=new Map(),calendarReady=false;
   info.textContent='Consultando folgas e feriados…';
   try{
    const people=(p.responsibles?.length?p.responsibles:[p.executor]).filter(Boolean);
    if(!people.length)throw Error();
    const calendars=await Promise.all(people.map(pessoa=>read({action:'calendario',mes:prefix,pessoa})));
    if(request!==sequence||!dialog.open)return;
    if(calendars.some(data=>!Array.isArray(data?.indisponiveis)||!Array.isArray(data?.feriados)))throw Error();
    const all=calendars.map(marks);
    for(const [day,mark] of all[0])if(all.every(m=>m.has(day)))off.set(day,mark);
    calendarReady=true;info.textContent='';
   }catch{
    if(request!==sequence||!dialog.open)return;
    info.textContent='Folgas e feriados indisponíveis. Reabra para consultar.';
   }
   for(const label of ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'])grid.append(node('b',label));
   for(let i=0;i<cursor.getUTCDay();i++)grid.append(node('span',''));
   for(let n=1;n<=new Date(Date.UTC(cursor.getUTCFullYear(),cursor.getUTCMonth()+1,0)).getUTCDate();n++){
    const day=prefix+'-'+String(n).padStart(2,'0'),b=node('button',String(n));
    const inside=day>=p.inicio&&day<=p.fim;
    b.disabled=!inside||!submit||day!==executed||!calendarReady||approved||day===p.created||day===p.interrupted;
    const state=day===p.interrupted?'interrupted':day===p.created?'registered':day===executed?'execution':inside?'covered':'outside';
    display(b,day,n,state,off.get(day));
    if(approved&&inside&&calendarReady&&state!=='registered'&&state!=='interrupted')approvedDay(b,{periodo_inicio:p.inicio,periodo_fim:p.fim},off.get(day));
    else if(!b.disabled){b.onclick=()=>approveSelected(day);b.style.cursor='pointer'}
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
 window.FSJPeriodReview={calendar,key,range,original,numbers,marks,paintMark,display,legend,approvals,approvedDay,supported,forDay,bindApproval,executionDay};
})();
