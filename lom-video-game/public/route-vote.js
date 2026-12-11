const percentFormat=new Intl.NumberFormat('en',{style:'percent',maximumFractionDigits:1});
export const routeVotePercent=(count,total)=>percentFormat.format(total?count/total:0);

export function routeBallots(room,canReady) {
  if (room.run?.phase!=='map') return [];
  return room.run.party.map((_,seat)=>{
    const id=room.travelBallots?room.travelBallots[seat]:room.ready.includes(seat)?room.travelProposal:null;
    return id!=null&&canReady(room.run,seat,{type:'travel',id})?id:null;
  });
}

export const routeVoters=ballots=>ballots.flatMap((id,seat)=>id===null?[]:[seat]);

export function castRouteBallot(ballots,seat,id,ready) {
  const next=[...ballots];
  const current=next[seat];
  if (ready===false) {
    if (current===id) next[seat]=null;
  } else {
    next[seat]=ready===undefined&&current===id?null:id;
  }
  return next;
}

export function tallyRouteBallots(ballots) {
  const counts=new Map();
  for (const id of ballots) if (id!==null) counts.set(id,(counts.get(id)??0)+1);
  return [...counts].map(([id,count])=>({id,count}));
}

export function drawRoute(ballots,randomIndex) {
  const total=ballots.length;
  if (!total||ballots.some(id=>id===null)) return null;
  const choices=tallyRouteBallots(ballots);
  const ticket=choices.length===1?0:randomIndex(total);
  let cursor=ticket;
  const winner=choices.find(({count})=>{
    if (cursor<count) return true;
    cursor-=count;
    return false;
  });
  return {winner:winner.id,choices,total,ticket};
}
