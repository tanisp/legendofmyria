// Presentation only: follow the transformed label without changing map layout or focus.
export function attachCampfireReminder(root) {
  const reminder=root.querySelector('.campfire-reminder');
  const campfire=root.querySelector('main.map .map-campfire');
  const label=campfire?.querySelector('.campfire-label');
  const map=campfire?.closest('[data-map-scroll="route"]');
  if (!reminder||!label||!map) return ()=>{};
  let frame=0;
  const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function position() {
    frame=0;
    if (!reminder.isConnected||!campfire.isConnected) return;
    if (root.inert) {reminder.hidden=true;campfire.classList.remove('campfire-low-hp');return;}
    const viewport=window.visualViewport;
    const styles=getComputedStyle(reminder);
    const edge=name=>8+(parseFloat(styles.getPropertyValue('--safe-'+name))||0);
    const bounds={left:(viewport?.offsetLeft??0)+edge('left'),top:(viewport?.offsetTop??0)+edge('top'),
      right:(viewport?.offsetLeft??0)+(viewport?.width??innerWidth)-edge('right'),
      bottom:(viewport?.offsetTop??0)+(viewport?.height??innerHeight)-edge('bottom')};
    const anchor=label.getBoundingClientRect(),view=map.getBoundingClientRect();
    reminder.hidden=false;
    const width=reminder.offsetWidth,height=reminder.offsetHeight;
    const center=anchor.left+anchor.width/2,top=anchor.bottom+9;
    const initial=clamp(center-width/2,bounds.left,bounds.right-width);
    const obstacles=[...root.querySelectorAll('main.map [data-act="travel"]:not(:disabled),main.map .map-zoom,.top-party')]
      .map(node=>node.getBoundingClientRect()).filter(box=>box.width&&box.height);
    const candidates=[initial,...obstacles.flatMap(box=>[box.right+8,box.left-width-8])]
      .filter(left=>left>=bounds.left&&left+width<=bounds.right)
      .sort((a,b)=>Math.abs(a-initial)-Math.abs(b-initial));
    const left=candidates.find(left=>!obstacles.some(box=>overlaps({left,right:left+width,top,bottom:top+height},box)));
    // An off-screen anchor must not leave a floating prompt over another hex.
    const visible=left!==undefined&&anchor.bottom>=Math.max(view.top,bounds.top)&&anchor.top<Math.min(view.bottom,bounds.bottom)&&
      anchor.right>Math.max(view.left,bounds.left)&&anchor.left<Math.min(view.right,bounds.right)&&
      top>=bounds.top&&top+height<=bounds.bottom;
    reminder.hidden=!visible;
    campfire.classList.toggle('campfire-low-hp',visible);
    if (!visible) return;
    reminder.style.left=left+'px';reminder.style.top=top+'px';
    reminder.style.setProperty('--campfire-pointer',clamp(center-left,12,width-12)+'px');
    reminder.dataset.positioned='';
  }
  const schedule=()=>{if (!frame) frame=requestAnimationFrame(position);};
  const observer=new ResizeObserver(schedule);
  for (const node of [map,map.firstElementChild,reminder,campfire,label]) observer.observe(node);
  const transitionObserver=new MutationObserver(schedule);
  transitionObserver.observe(root,{attributes:true,attributeFilter:['inert','data-phase-transition']});
  map.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  window.visualViewport?.addEventListener('resize',schedule);
  window.visualViewport?.addEventListener('scroll',schedule);
  position();
  return ()=>{
    cancelAnimationFrame(frame);observer.disconnect();transitionObserver.disconnect();campfire.classList.remove('campfire-low-hp');
    map.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);
    window.visualViewport?.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('scroll',schedule);
  };
}
