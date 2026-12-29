// Local routing. OSM entries belong to a building outline. Unknown gaps stay dashed.
let walkSpeed=70;
function calibrateWalk(meters,minutes){
  const speed=Math.round(meters/minutes);
  if(!Number.isFinite(speed)||speed<20||speed>150||meters<=0||minutes<=0)return false;
  walkSpeed=speed;routeCache.clear();networks.delete('bike');return true;
}
const networks=new Map(), routeCache=new Map();
const gridKey=p=>Math.floor(p[0]*1000)+','+Math.floor(p[1]*1000);
function nearby(grid,p){
  const found=new Set(),y=Math.floor(p[0]*1000),x=Math.floor(p[1]*1000);
  for(let i=y-1;i<=y+1;i++)for(let j=x-2;j<=x+2;j++){
    for(const edge of grid.get(i+','+j)||[])found.add(edge);
  }
  return found;
}
function network(mode){
  if(networks.has(mode))return networks.get(mode);
  const nodes=new Map(),grid=new Map();
  function vertex(point){
    const id=point.join();
    if(!nodes.has(id))nodes.set(id,{point,edges:[]});
    return nodes.get(id);
  }
  for(const [kind,points,flags] of terrain){
    if(['park','green','block','water','field'].includes(kind)||flags.includes('x'))continue;
    if((mode==='steps'||mode==='bike')&&kind==='steps')continue;
    for(let i=1;i<points.length;i++){
      const a=vertex(points[i-1]),b=vertex(points[i]);
      if(a===b)continue;
      const length=dist(a.point,b.point),covered=flags.includes('c');
      function edge(from,to,reverse){
        const push=mode==='bike'&&(['footway','path','pedestrian'].includes(kind)||flags.includes('b')||flags.includes(reverse?'f':'r'));
        const factor=mode==='rain'&&covered?.45:mode==='bike'&&!push?walkSpeed/200:1;
        const e={to,meters:length,cost:length*factor,push,covered,stairs:kind==='steps'};
        from.edges.push(e);return e;
      }
      const segment={a,b,forward:edge(a,b,false),backward:edge(b,a,true)};
      const n=Math.ceil(length/65);
      for(let j=0;j<=n;j++){
        const key=gridKey(a.point.map((v,k)=>v+(b.point[k]-v)*j/n));
        if(!grid.has(key))grid.set(key,new Set());
        grid.get(key).add(segment);
      }
    }
  }
  for(const v of nodes.values()){
    if(v.group)continue;
    const group=[v];v.group=group;
    for(const u of group)for(const {to} of u.edges)if(!to.group){to.group=group;group.push(to)}
  }
  networks.set(mode,grid);
  return grid;
}
function snap(grid,origin,door){
  const p=door?.point||origin, near=[];
  for(const seg of nearby(grid,p)){
    if(seg.a.group.length<20)continue;
    const a=seg.a.point,b=seg.b.point,cos=Math.cos(p[0]*Math.PI/180);
    const dy=b[0]-a[0],dx=(b[1]-a[1])*cos;
    const t=Math.min(1,Math.max(0,((p[0]-a[0])*dy+(p[1]-a[1])*cos*dx)/(dx*dx+dy*dy)));
    const q=[a[0]+t*dy,a[1]+t*(b[1]-a[1])],gap=dist(p,q);
    if(gap<=95)near.push({door,p,q,gap,t,seg});
  }
  near.sort((a,b)=>a.gap-b.gap);
  return near.filter(n=>n.gap<=near[0].gap+(door?2:5)).slice(0,4);
}
function pushHeap(heap,item){
  let i=heap.length;
  while(i>0){
    const parent=(i-1)>>1;
    if(heap[parent].cost<=item.cost)break;
    heap[i]=heap[parent];i=parent;
  }
  heap[i]=item;
}
function popHeap(heap){
  const best=heap[0],tail=heap.pop();
  if(heap.length){
    let i=0;
    while(i*2+1<heap.length){
      let child=i*2+1;
      if(heap[child+1]?.cost<heap[child].cost)child++;
      if(heap[child].cost>=tail.cost)break;
      heap[i]=heap[child];i=child;
    }
    heap[i]=tail;
  }
  return best;
}
const partial=(edge,t)=>({...edge,meters:edge.meters*t,cost:edge.cost*t});
function route(from,to,mode='walk',fromCode='',toCode=''){
  if(!from||!to||dist(from,to)>3200)return null;
  if(dist(from,to)<1){
    if(fromCode&&toCode&&fromCode!==toCode)return {uncertain:true,points:[],gaps:[]};
    return {points:[from,to],meters:0,minutes:0,gaps:[],covered:0,pushed:0,stairs:0};
  }
  if(mode==='bus')mode='walk';
  const key=[from,to,mode,fromCode,toCode,walkSpeed].join('|');
  if(routeCache.has(key))return routeCache.get(key);
  const grid=network(mode);
  function choices(point,code){
    const doors=(entrances[code]||[]).filter(d=>mode!=='steps'||d.wheel!=='no');
    const list=doors.flatMap(d=>snap(grid,point,d));
    return list.length?list:snap(grid,point);
  }
  const starts=choices(from,fromCode),ends=choices(to,toCode);
  const heap=[],best=new Map(),targets=new Map();
  let result=null,limit=Infinity;
  function queue(to,cost,prev,edge,start){
    if(cost>=(best.get(to)??Infinity)||cost>=limit)return;
    best.set(to,cost);pushHeap(heap,{to,cost,prev,edge,start});
  }
  function finish(prev,start,end,edge){
    const cost=(prev?prev.cost:start.gap*2)+edge.cost+end.gap*2;
    if(cost<limit){limit=cost;result={prev,start,end,edge}}
  }
  for(const end of ends){
    const {seg,t}=end;
    for(const [v,edge] of [[seg.a,partial(seg.forward,t)],[seg.b,partial(seg.backward,1-t)]]){
      if(!targets.has(v))targets.set(v,[]);
      targets.get(v).push({end,edge});
    }
  }
  for(const start of starts){
    const {seg,t}=start;
    for(const end of ends)if(seg===end.seg)finish(null,start,end,partial(t<end.t?seg.forward:seg.backward,Math.abs(t-end.t)));
    for(const [v,edge] of [[seg.a,partial(seg.backward,t)],[seg.b,partial(seg.forward,1-t)]]){
      queue(v,start.gap*2+edge.cost,null,edge,start);
    }
  }
  while(heap.length){
    const u=popHeap(heap);
    if(u.cost>=limit)break;
    if(u.cost!==best.get(u.to))continue;
    for(const {end,edge} of targets.get(u.to)||[])finish(u,u.start,end,edge);
    for(const edge of u.to.edges)queue(edge.to,u.cost+edge.cost,u,edge,u.start);
  }
  if(!result)return null;
  const {start,end}=result,edges=[result.edge],points=[end.q];
  for(let u=result.prev;u;u=u.prev){edges.push(u.edge);points.push(u.to.point)}
  points.push(start.q);points.reverse();
  const gap=start.gap+end.gap;
  let meters=gap,time=gap/walkSpeed,covered=0,pushed=0,stairs=0;
  for(const e of edges){
    meters+=e.meters;time+=e.meters/(mode==='bike'&&!e.push?200:walkSpeed);
    if(e.covered)covered+=e.meters;
    if(e.push)pushed+=e.meters;
    if(e.stairs)stairs+=e.meters;
  }
  const leg={points,meters,minutes:Math.ceil(time),covered,pushed,stairs,gap,
    doors:[start.door,end.door],gaps:[[start.p,start.q],[end.q,end.p]]};
  if(routeCache.size>=600)routeCache.delete(routeCache.keys().next().value);
  routeCache.set(key,leg);return leg;
}
function between(a,b,mode='walk',gps=null){
  const pos=k=>k==='gps'?gps:buildings[k]?.point;
  return route(pos(a),pos(b),mode,a,b);
}
function planLegs(rows,mode,buffer=0){
  return rows.slice(1).map((r,i)=>{
    const p=rows[i],leg=between(p.code,r.code,mode);
    const gap=r.start==null||p.end==null||p.error||r.error?null:r.start-p.end;
    const conflict=gap!=null&&gap<0;
    const indoor=!!(p.code&&p.code===r.code&&(!p.room||p.room!==r.room));
    return {leg,gap,conflict,indoor,short:!!(gap!=null&&!conflict&&!indoor&&leg&&!leg.uncertain&&leg.minutes+buffer>gap)};
  });
}
function nextBus(index,date=kst(),walk=0){
  if(index<0||dayKey(date)!=='weekday')return null;
  const now=date.getUTCHours()*60+date.getUTCMinutes()+walk;
  return busDepartures.map(m=>m+busOffsets[index]).find(m=>m>=now)??null;
}
