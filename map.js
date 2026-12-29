// The local street layer renders only bundled vector data, without tile requests.
const shapes=terrain.map(([kind,points])=>({kind,points,box:Lbounds(points)}));
function Lbounds(points){
  if(typeof L==='undefined')return null;
  return L.latLngBounds(points);
}
const tileAreas=new Map();
function localShapes(bounds){
  if(!tileAreas.size){
    for(const s of shapes){
      if(!s.box)continue;
      for(let y=Math.floor(s.box.getSouth()*200);y<=Math.floor(s.box.getNorth()*200);y++)
        for(let x=Math.floor(s.box.getWest()*200);x<=Math.floor(s.box.getEast()*200);x++){
          const key=y+','+x;
          if(!tileAreas.has(key))tileAreas.set(key,[]);
          tileAreas.get(key).push(s);
        }
    }
  }
  if(bounds.getEast()-bounds.getWest()>.2)return shapes;
  const area=new Set();
  for(let y=Math.floor(bounds.getSouth()*200);y<=Math.floor(bounds.getNorth()*200);y++)
    for(let x=Math.floor(bounds.getWest()*200);x<=Math.floor(bounds.getEast()*200);x++)
      for(const s of tileAreas.get(y+','+x)||[])area.add(s);
  return [...area];
}
function campusTiles(){
  const tiles=L.gridLayer({maxZoom:20,keepBuffer:1,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · ODbL'});
  tiles.createTile=({x,y,z})=>{
    const tile=document.createElement('canvas'),dpr=2;
    tile.width=tile.height=256*dpr;
    const ctx=tile.getContext('2d'),scale=Math.min(9,2**(z-16)),origin=L.point(x*256,y*256);
    ctx.scale(dpr,dpr);
    const bounds=L.latLngBounds(map.unproject(origin.subtract([48,48]),z),map.unproject(origin.add([304,304]),z));
    const dark=document.body.classList.contains('dark');
    const paint=(a,b)=>dark?b:a;
    const seasonal=({spring:['#ebc9d8','#f4d9e1'],fall:['#edad68','#f3c18c'],snow:['#d6e7f5','#c5e2ed'],fest:['#b1d5ed','#d8c6ee']})[state.season];
    ctx.fillStyle=paint('#edf3e9','#223631');ctx.fillRect(0,0,256,256);
    const local=localShapes(bounds).filter(s=>bounds.intersects(s.box)).map(s=>({...s,pts:s.points.map(p=>map.project(p,z).subtract(origin))}));
    ctx.lineJoin=ctx.lineCap='round';
    function path(s,dy=0){
      ctx.beginPath();
      for(const p of s.pts)ctx.lineTo(p.x,p.y+dy);
    }
    function fill(color,stroke,width=.8){
      ctx.fillStyle=color;ctx.fill();
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
    }
    const areas={
      green:paint('#cde7c3','#26493d'),park:paint('#e2e7e6','#344342'),
      field:paint('#b3dfc2','#306157'),water:paint('#9ed8f4','#235574')
    };
    for(const k of ['green','park','water','field'])for(const s of local)if(s.kind===k){
      path(s);fill(areas[k],k==='field'?paint('#fff','#527b71'):null,1.5);
      if(k==='green'&&z>=15){
        ctx.save();ctx.clip();
        const step=Math.max(9,Math.round(12*scale));
        for(let i=-2;i<260/step+3;i++)for(let j=-2;j<260/step+3;j++){
          const gx=i+Math.floor(x*256/step),gy=j+Math.floor(y*256/step);
          const seed=Math.sin(gx*14+gy*47);
          ctx.beginPath();ctx.arc(gx*step-x*256+step*seed*.4,gy*step-y*256+Math.sin(gy+gx)*step*.4,step*.29,0,2*Math.PI);
          fill(seasonal&&seed>.4?seasonal[seed>.7?1:0]:dark?'#315645':seed>0?'#bce0b3':'#b4dbae');
        }
        ctx.restore();
      }
    }
    const roads=local.filter(s=>s.kind!=='block'&&!areas[s.kind]);
    for(const casing of [true,false])for(const s of roads){
      const width=({steps:1.5,path:2,cycleway:2,footway:2,service:4,pedestrian:3,track:2,primary:12,secondary:10,tertiary:8})[s.kind]||6;
      path(s);ctx.lineWidth=Math.max(.8,width*scale)+(casing?1.4:0);
      ctx.strokeStyle=casing?paint('#dce4d9','#273732'):width>8?paint('#ffedbf','#61593e'):paint('#fff','#46544f');
      ctx.stroke();
    }
    for(const s of local)if(s.kind==='block'){
      path(s,Math.min(8,scale*2.8));fill(paint('#bdcbcc','#142523'));
      path(s);fill(paint('#dce4e6','#425857'),paint('#b7c7cc','#566d6c'));
    }
    if(z<12){
      for(const campus of Object.values(campuses)){
        const p=map.project(campus.point,z).subtract(origin);
        ctx.beginPath();ctx.arc(p.x,p.y,35,0,Math.PI*2);fill(paint('#cde7c3','#26493d'));
      }
    }
    return tile;
  };
  return tiles;
}
let map,base,overlay,pins,paths,visible=[],focusCode='',pathMode=false;
function initMap(){
  if(typeof L==='undefined')return;
  map=L.map('map',{zoomControl:false,zoomSnap:.25,zoomDelta:.75,maxZoom:20,minZoom:7,attributionControl:true,zoomAnimation:false}).setView(campuses.main.point,16);
  map.attributionControl.setPrefix(false);
  pins=L.layerGroup().addTo(map);overlay=L.layerGroup().addTo(map);paths=L.layerGroup().addTo(map);
  L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);
  map.on('zoomend moveend',queuePins);
  map.on('click',()=>{dismissDialog();closeSuggest()});
  new ResizeObserver(()=>map.invalidateSize()).observe($('map'));
}
function changeBase(){
  if(!map)return;
  if(base)base.remove();
  if(state.layer==='street'){
    base=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxNativeZoom:19,maxZoom:20,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
    base.once('tileerror',()=>{
      if(state.layer!=='street')return;
      state.layer='campus';changeBase();flash(t('거리 지도 연결 실패 · 캠퍼스 지도로 전환했습니다','Street map unavailable · using campus map'));
    });
  }else base=campusTiles();
  base.addTo(map);
}
let pinFrame;
function queuePins(){cancelAnimationFrame(pinFrame);pinFrame=requestAnimationFrame(drawPins)}
function mapMarker(group){
  const {code,point,items}=group,b=buildings[code],active=group.codes.includes(focusCode);
  const type=items[0]?.type, color=types[type]?.[2]||'#087965',count=group.codes.length;
  const label=map.getZoom()<12?campusName(b.campus):b.campus==='munji'?
    (state.names?titleOf(code):displayCode(code)||nameOf(b)):state.names&&map.getZoom()>=17.5?nameOf(b):code;
  const title=(count>1?count+t('개 건물 · ',' buildings · '):items.length+t('개 시설 · ',' places · '))+group.codes.map(titleOf).join(' · ');
  const node=document.createElement('div');
  node.className='pin'+(active?' active':'')+(count>1?' bundle':'');
  node.style.setProperty('--pin',color);
  node.innerHTML=(state.icons?icon(types[type]?.[0]||'building-2'):'')+'<b>'+esc(state.codes||!state.icons?label:'')+'</b>'+(count>1?'<em>+'+(count-1)+'</em>':'');
  const marker=L.marker(point,{title,alt:title,zIndexOffset:active?2000:0,icon:L.divIcon({className:'pinwrap',html:node,iconSize:[30,30],iconAnchor:[15,15]})});
  marker.on('click',()=>{
    if(count===1)openBuilding(code);
    else if(map.getZoom()<12)map.setView(point,16);
    else if(map.getZoom()<19&&group.codes.some(k=>dist(point,buildings[k].point)>5)){
      map.setView(point,Math.min(20,map.getZoom()+1.5));chooseBuildings(group.codes);
    }
    else if(map.getZoom()>=19||group.codes.every(k=>dist(point,buildings[k].point)<5))chooseBuildings(group.codes);
    else map.setView(point,Math.min(20,map.getZoom()+1.5));
  }).addTo(pins);
  marker.getElement().setAttribute('aria-label',title);
}
// The four wings share one outline. Anchor their labels to opposite corners
// so a campus overview can show all four without moving the location points.
function wingMarker(code,point,x,y){
  const b=buildings[code],left='AL'.includes(b.wing),above='AF'.includes(b.wing);
  const size=map.getSize(),title=titleOf(code);
  const compact=state.lang==='en'&&size.x<460;
  const label=compact?b.en.replace(' Wing','').replace('Administration','Admin'):nameOf(b);
  const width=!state.names?46:state.lang==='ko'||compact?94:b.wing==='A'?176:140,height=34;
  const dx=Math.max(3-x,Math.min(size.x-width-3-x,left?10-width:-10));
  const dy=above?-height-3:3;
  const node=document.createElement('div');
  node.className='wingLabel'+(code===focusCode?' active':'');
  node.innerHTML='<strong>'+displayCode(code)+'</strong>'+(state.names?'<span>'+esc(label)+'</span>':'');
  node.style.setProperty('--dot-x',-dx+'px');
  node.style.setProperty('--dot-y',-dy+'px');
  const icon=L.divIcon({className:'wingPin',html:node,iconSize:[width,height],iconAnchor:[-dx,-dy]});
  const marker=L.marker(point,{title,alt:title,icon,zIndexOffset:code===focusCode?2100:1000}).addTo(pins);
  marker.getElement().setAttribute('aria-label',title);
  marker.on('click',()=>openBuilding(code));
  return {x:x+dx+width/2,y:y+dy+height/2,width};
}
function drawPins(){
  if(!map)return;
  const oldFocus=document.activeElement.closest('.pinwrap,.wingPin')?.title;
  pins.clearLayers();
  if(pathMode)return;
  const groups=[],zoom=map.getZoom();
  const entries=[...groupBy(visible,x=>x.b)].filter(([k])=>buildings[k].point);
  if(focusCode&&!entries.some(([k])=>k===focusCode))entries.push([focusCode,[]]);
  entries.sort(([a,aa],[b,bb])=>a===focusCode?-1:b===focusCode?1:bb.length-aa.length);
  const wings=[];
  if(zoom>=15.5&&state.codes){
    for(const [k] of entries){
      const b=buildings[k];
      if(!b.wing||!map.getBounds().contains(b.point))continue;
      const {x,y}=map.latLngToContainerPoint(b.point);
      wings.push(wingMarker(k,b.point,x,y));
    }
  }
  for(const [code,items] of entries){
    const b=buildings[code],point=b.point;
    if(!point||!map.getBounds().contains(point))continue;
    if(wings.length&&b.wing)continue;
    const {x,y}=map.latLngToContainerPoint(point);
    const width=b.campus==='munji'&&state.names?116:state.names&&zoom>=17.5?156:state.icons&&state.codes?(code.length>3?98:82):62;
    if(code!==focusCode&&wings.some(w=>Math.abs(w.x-x)<(w.width+width)/2&&Math.abs(w.y-y)<38))continue;
    const near=groups.find(g=>Math.abs(g.x-x)<width&&Math.abs(g.y-y)<42);
    if(near)near.codes.push(code);
    else groups.push({x,y,code,items,point,codes:[code]});
  }
  groups.forEach(mapMarker);
  if(oldFocus)pins.getLayers().find(m=>m.options.title===oldFocus)?.getElement().focus({preventScroll:true});
}
function locateOverlay(){
  if(!map)return;
  overlay.clearLayers();
  if(!state.user)return;
  if(state.radius)L.circle(state.user,{radius:state.radius,color:'#1680fb',weight:1,fillOpacity:.08,interactive:false}).addTo(overlay);
  L.circleMarker(state.user,{radius:9,color:'#fff',weight:3,fillColor:'#197bfc',fillOpacity:1}).bindTooltip(t('내 위치','My location')).addTo(overlay);
}
function frame(points,maxZoom=17){
  if(!map||!points.length)return;
  map.invalidateSize({pan:false});
  const gap=mobile()?60:76;
  if(dist(points[0],points.at(-1))>3200&&state.layer==='campus'&&pathMode){
    map.setView(points[0],16);
    return;
  }
  map.fitBounds(points,{paddingTopLeft:[50,gap],paddingBottomRight:[68,mobile()?55:72],maxZoom,animate:false});
}
function showMap(list,code='',fit=false){
  visible=list;focusCode=code;pathMode=false;
  if(!map)return;
  paths.clearLayers();locateOverlay();
  for(const [i,d] of (entrances[code]||[]).entries()){
    L.circleMarker(d.point,{radius:6,color:'#fff',fillOpacity:1,fillColor:'#017663',weight:2})
      .bindTooltip(t('출입구 ','Entrance ')+(i+1),{permanent:true,direction:'top',className:'gate'}).addTo(overlay);
  }
  const points=list.map(x=>buildings[x.b].point).filter(Boolean);
  if(code&&buildings[code].point)map.setView(buildings[code].point,Math.max(map.getZoom(),17.5),{animate:false});
  else if(fit){
    if(state.radius&&state.user){
      const box=L.latLng(state.user).toBounds(state.radius*2);
      frame([box.getSouthWest(),box.getNorthEast()],19);
    }
    else if(points.length&&state.campus!=='all'&&!state.q&&!state.cats.length&&!state.when&&state.view==='explore')homeMap();
    else if(points.length&&state.layer==='campus'&&list.some(v=>v.campus!==list[0].campus)){
      const primary=list[0].campus;
      frame(list.filter(v=>v.campus===primary).map(v=>pointOf(v.b)).filter(Boolean),17);
      flash(t('여러 캠퍼스의 결과 · 지도는 ','Multiple campuses · showing ')+campusName(primary));
    }
    else if(points.length)frame(points,17.5);
    else homeMap();
  }
  queuePins();
}
function homeMap(campus=state.campus){
  if(!map)return;
  map.invalidateSize({pan:false});
  const c=campuses[campus]||campuses.main;
  const size=map.getSize();
  const zoom=c.zoom+Math.min(.75,Math.log2(Math.max(.5,Math.min(size.x/790,size.y/825))));
  map.setView(c.point,zoom,{animate:false});
}
function showPath(points,legs){
  if(!map)return;
  pathMode=true;paths.clearLayers();pins.clearLayers();overlay.clearLayers();
  points=points.map((p,i)=>legs[i]?.doors?.[0]?.point||legs[i-1]?.doors?.[1]?.point||p);
  const fitPoints=points.filter(Boolean);
  for(const leg of legs)if(leg?.doors)for(const door of leg.doors)if(door){
    L.circleMarker(door.point,{radius:6,color:'#fff',fillOpacity:1,fillColor:'#017663',weight:2}).bindTooltip(t('출입구','Entrance')).addTo(paths);
  }
  for(const leg of legs)if(leg&&!leg.uncertain){
    L.polyline(leg.points,{color:'#fff',weight:8}).addTo(paths);
    L.polyline(leg.points,{color:'#116ed4',weight:5}).addTo(paths);
    for(const pair of leg.gaps)L.polyline(pair,{color:'#116ed4',weight:4,dashArray:'3 7'}).addTo(paths);
    fitPoints.push(...leg.points);
  }
  points.forEach((p,i)=>p&&L.marker(p,{icon:L.divIcon({className:'numberpin',html:String(i+1),iconSize:[30,30]})}).addTo(paths));
  frame(fitPoints,18);
}
