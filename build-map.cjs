// node build-map.cjs <region>.osm ...  | OSM API v0.6 XML, see README for bounds
const fs=require('node:fs');
const shapes=[],pois=[],doors={};
for(const file of process.argv.slice(2)){
  const xml=fs.readFileSync(file,'utf8'), nodes=new Map(),entries=new Map();
  const attr=s=>Object.fromEntries([...s.matchAll(/([\w:]+)="([^"]*)"/g)].map(m=>[m[1],m[2].replaceAll('&amp;','&')]));
  const {minlat,maxlat,minlon,maxlon}=attr(xml.match(/<bounds .+?>/)[0]);
  const inside=([lat,lng])=>lat>=+minlat&&lat<=+maxlat&&lng>=+minlon&&lng<=+maxlon;
  for(const m of xml.matchAll(/<(node|way) (.*?)(?:\/>|>([\s\S]*?)<\/\1>)/g)){
    const [,type,head,body='']=m, a=attr(head), t={};
    for(const tag of body.matchAll(/<tag .*?\/>/g)){const {k,v}=attr(tag[0]);t[k]=v}
    let p;
    if(type==='node'){
      p=[[+Number(a.lat).toFixed(6),+Number(a.lon).toFixed(6)]]; nodes.set(a.id,p[0]);
      if(t.entrance&&/^(main|yes|secondary)$/.test(t.entrance)&&!['private','no'].includes(t.access))entries.set(a.id,{point:p[0],kind:t.entrance,id:a.id,wheel:t.wheelchair||''});
      if(!body) continue;
    }else{
      p=[...body.matchAll(/<nd ref="(\d+)"/g)].map(v=>nodes.get(v[1])).filter(Boolean);
      if(!p.length)continue;
    }
    if(!p.some(inside))continue;
    const center=[0,1].map(i=>+(p.reduce((s,v)=>s+v[i],0)/p.length).toFixed(5));
    const ref=t.ref||t['building:ref']||'', name=t.name||t['name:ko']||'';
    const code=ref||name.match(/\(([ENW]\d+(?:-\d+)?)\)/)?.[1];
    if(t.building&&code&&/^[ENW]\d+(-\d+)?$/.test(code)){
      const gates=[...body.matchAll(/<nd ref="(\d+)"/g)].map(v=>entries.get(v[1])).filter(Boolean);
      if(gates.length)doors[code]=[...new Map(gates.map(g=>[g.id,g])).values()];
    }
    if(name||ref||t.amenity||t.highway==='bus_stop')pois.push([file,ref,name,t.amenity||t.highway||t.building||'',...center,a.id,t['name:en']||'']);
    if(type==='node'||p.length<2)continue;
    const road=t.highway, kind=a.id==='77669856'?'water':a.id==='1524996499'?'green':t.building?'block':t.natural==='water'||t.water?'water':t.amenity==='parking'?'park': t.leisure==='pitch'?'field':
      /^(wood|scrub|grassland)$/.test(t.natural)||/^(forest|grass|meadow)$/.test(t.landuse)||t.leisure==='park'?'green':
      /^(footway|pedestrian|steps|cycleway|path|track|living_street|residential|service|tertiary|unclassified|secondary|primary|primary_link|secondary_link)$/.test(road)?road:'';
    if(!kind) continue;
    let limits='';
    if(t.area==='yes'||/^(no|private)$/.test(t.access)&&t.foot!=='yes'||t.foot==='no'||/^(primary|secondary)/.test(kind)&&t.sidewalk!=='both') limits+='x';
    if(t.bicycle==='no'||t.bicycle==='dismount')limits+='b';
    const dir=t['oneway:bicycle']||t.oneway;
    if(dir==='yes'||dir==='1')limits+='f';
    if(dir==='-1')limits+='r';
    if(t.covered==='yes'||t.tunnel==='building_passage')limits+='c';
    shapes.push([kind,p,limits]);
  }
}
if(process.env.LIST)console.log(pois.map(v=>v.slice(0,6).join(' ')).join('\n'));
else fs.writeFileSync('terrain.js','// © OpenStreetMap contributors, ODbL 1.0. See README.\nconst terrain='+JSON.stringify(shapes)+';\nconst entrances='+JSON.stringify(doors)+';\n');
