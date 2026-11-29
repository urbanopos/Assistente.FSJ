/* Paginação visual das listas de tarefas no celular. */
(function(){
 const active=new WeakMap();
 const outerHeight=element=>{
  const style=getComputedStyle(element);
  return element.getBoundingClientRect().height+(parseFloat(style.marginTop)||0)+(parseFloat(style.marginBottom)||0);
 };
 function clear(key){active.get(key)?.();active.delete(key);}
 function bind({key,list,pager,cards,boundary,page=0,fallback=2,grouped=false,afterPage,adaptive=true,separator=' / '}){
  clear(key);
  const [previous,counter,next]=pager.children;
  const groups=grouped?[...new Set(cards.map(card=>card.parentElement))]:[];
  const lifetime=new AbortController();
  const options={signal:lifetime.signal,passive:true};
  let starts=[],frame=0,availableElement,measured=false;
  const observer=new ResizeObserver(schedule);
  const setVisible=(element,visible)=>{
   if(visible){if(element.hidden){element.hidden=false;element.style.removeProperty('display');}}
   else if(!element.hidden){element.hidden=true;element.style.setProperty('display','none','important');}
  };
  function show(notify=true){
   page=Math.max(0,Math.min(page,starts.length-1));
   const first=starts[page],end=starts[page+1]??cards.length;
   const visible=cards.slice(first,end);
   const visibleGroups=new Set(visible.map(card=>card.parentElement));
   cards.forEach((card,index)=>setVisible(card,index>=first&&index<end));
   for(const group of groups)setVisible(group,visibleGroups.has(group));
   counter.textContent=(page+1)+separator+starts.length;
   previous.disabled=page===0;next.disabled=page>=starts.length-1;
   if(notify)afterPage?.(page,visible);
  }
  function measure(){
   const viewport=boundary||list.closest('.fsj-page-viewport');
   if((viewport||list)!==availableElement){
    observer.disconnect();availableElement=viewport||list;
    // O contêiner, quando presente, encolhe ao mostrar os filtros e o rodapé.
    if(viewport)observer.observe(viewport);
   }
   if(!cards.length||!list.getClientRects().length||!pager.getClientRects().length)return;
   const visual=window.visualViewport;
   let bottom=(visual?.height||innerHeight)+(visual?.offsetTop||0)-8;
   if(viewport)bottom=Math.min(bottom,viewport.getBoundingClientRect().bottom);
   if(getComputedStyle(pager).position==='fixed')bottom=Math.min(bottom,pager.getBoundingClientRect().top);
   else if(!viewport||viewport.contains(pager))bottom-=outerHeight(pager);
   const top=list.getBoundingClientRect().top+(viewport?.scrollTop||0);
   const room=bottom-top-4;
   if(!Number.isFinite(room))return;
   for(const group of groups)setVisible(group,true);
   for(const card of cards)setVisible(card,true);
   const headings=new Map(groups.map(group=>[group,outerHeight(group.firstElementChild)]));
   const anchor=measured?starts[page]:undefined;
   measured=true;
   starts=[0];
   let used=0,lastGroup;
   cards.forEach((card,index)=>{
    const group=card.parentElement;
    const height=outerHeight(card),heading=headings.get(group)||0;
    if(index>starts[starts.length-1]&&used+height+(group===lastGroup?0:heading)>room){
     starts.push(index);used=0;lastGroup=undefined;
    }
    used+=height+(group===lastGroup?0:heading);
    lastGroup=group;
   });
   if(anchor!==undefined){
    const following=starts.findIndex(start=>start>anchor);
    page=following<0?starts.length-1:following-1;
   }
   show();
  }
  function schedule(){
   if(lifetime.signal.aborted||!adaptive)return;
   cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);
  }
  function move(delta){
   const destination=page+delta;
   if(destination<0||destination>=starts.length)return;
   page=destination;
   const viewport=list.closest('.fsj-page-viewport');
   if(viewport)viewport.scrollTop=0;
   show();
  }
  previous.onclick=()=>move(-1);next.onclick=()=>move(1);
  window.addEventListener('resize',schedule,options);
  window.visualViewport?.addEventListener('resize',schedule,options);
  document.fonts?.ready.then(()=>{if(!lifetime.signal.aborted)schedule();});
  active.set(key,()=>{lifetime.abort();observer.disconnect();cancelAnimationFrame(frame);});
  starts=Array.from({length:Math.max(1,Math.ceil(cards.length/fallback))},(_,i)=>i*fallback);
  // Calcular no primeiro quadro, após o layout móvel posicionar os filtros.
  const requested=page;
  show(!adaptive||!cards.length);
  if(adaptive&&cards.length){page=requested;schedule();}
  return schedule;
 }
 window.FSJMobileTaskPages={bind,clear};
})();
