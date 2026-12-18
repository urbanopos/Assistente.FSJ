(()=>{
 'use strict';
 const date=d=>d.split('-').reverse().join('/');
 const range=p=>date(p.inicio)+' a '+date(p.fim);
 const key=p=>JSON.stringify([p.root,p.inicio,p.fim]);
 const node=(tag,label)=>{const el=document.createElement(tag);el.textContent=label;return el};
 function calendar(p,submit,refresh){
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
  dialog.append(close,node('h3',p.code+' — '+p.text),node('strong',range(p)),message,nav,grid);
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
  function draw(){
   const prefix=cursor.toISOString().slice(0,7);
   prev.disabled=prefix<=p.inicio.slice(0,7);next.disabled=prefix>=p.fim.slice(0,7);
   month.textContent=cursor.toLocaleDateString('pt-BR',{timeZone:'UTC',month:'long',year:'numeric'});
   grid.replaceChildren();
   for(const label of ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'])grid.append(node('b',label));
   for(let i=0;i<cursor.getUTCDay();i++)grid.append(node('span',''));
   for(let n=1;n<=new Date(Date.UTC(cursor.getUTCFullYear(),cursor.getUTCMonth()+1,0)).getUTCDate();n++){
    const day=prefix+'-'+String(n).padStart(2,'0'),b=node('button',String(n));
    const inside=day>=p.inicio&&day<=p.fim;
    b.disabled=!inside||!submit;
    b.style.cssText='min-width:0;min-height:42px;padding:2px;border-radius:6px;border:0;background:'+(inside?'#176341;color:white':'#edf1ef;color:#64726c');
    if(inside){b.title=date(day)+' · Concluída';b.onclick=()=>approve(day)}
    grid.append(b);
   }
  }
  prev.onclick=()=>{cursor.setUTCMonth(cursor.getUTCMonth()-1);draw()};
  next.onclick=()=>{cursor.setUTCMonth(cursor.getUTCMonth()+1);draw()};
  draw();document.body.append(dialog);dialog.showModal();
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
 window.FSJPeriodReview={calendar,key,range,original,numbers};
})();
