// Run with node --test test.js. The application shares a browser script scope.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const test=require('node:test');
const context=vm.createContext({URL,console,assert,test});
for(const file of ['coordinates','data','terrain','core','routes','files','map','planner','daily','app','sw']){
  const script=new vm.Script(fs.readFileSync(__dirname+'/'+file+'.js','utf8'),{filename:file+'.js'});
  if(!['app','sw'].includes(file))script.runInContext(context);
}
vm.runInContext(`
const byName=name=>records.find(x=>x.ko===name);
const at=(name,time,day='28',vac=false)=>opening(byName(name),new Date('2026-12-'+day+'T'+time+':00Z'),vac);
test('고정 ID, 출처, 좌표, 분류, 한영 이름',()=>{
  assert.equal(new Set(records.map(x=>x.id)).size,records.length);
  assert.ok(records.length>=167);
  for(const item of records){
    assert.ok(item.en&&item.ko&&types[item.type]&&buildings[item.b].en);
    assert.ok(/^[a-z0-9-]+$/i.test(item.id));
    assert.equal(new URL(item.source||sources[item.type]).protocol,'https:');
    assert.ok(dist(campuses[item.campus].point,buildings[item.b].point)<1300,item.id);
  }
  assert.equal(new Set(records.filter(x=>x.menu).map(x=>x.menu)).size,12);
  assert.ok(Object.keys(buildings).every(k=>directory.has(k)));
});
test('건물 코드 정확 검색, 공백, 한영 별칭, 목적',()=>{
  const search=q=>filtered(records,{q}).items;
  for(const k of ['n1','w2','n13-1','E6','e3-2']){
    const list=search(k);
    assert.ok(list.length&&list.every(x=>x.b===k.toUpperCase()));
  }
  for(const [q,k] of [['학생 회관','W2'],['카마','N11'],['과제 출력','E9'],['현금인출','N1'],['문지캠퍼스','MJF'],['전산학부','E3-1'],['Cafe Dream','N7'],['자전거 고장','N10']])assert.ok(search(q).some(x=>x.b===k),q);
  assert.equal(search('no such place 0123').length,0);
  const fav=records[1];assert.equal(filtered(records,{fav:[fav.id]}).items[0].id,fav.id);
});
test('문지캠퍼스 동 표기와 강의실 검색 및 일정 인식',()=>{
  const points=new Set();
  for(const [letter,name,code] of [['A','행정동','MJA'],['L','강의동','MJL'],['R','연구동','MJR'],['F','학부동','MJF']]){
    const b=buildings[code];
    points.add(b.point.join(','));
    assert.equal(b.ko,name);
    assert.equal(b.wing,letter);
    for(const q of [letter,letter.toLowerCase()+'동',name,'문지캠 '+letter+'동 '+name,b.number,letter+'602',b.en]){
      const items=filtered(records,{q}).items;
      assert.ok(items.length&&items.every(x=>x.b===code),q);
    }
    const row=parsePlan('09:30 '+letter+'602')[0];
    assert.equal(row.code,code);assert.equal(row.room,'602');
    assert.equal(parsePlan('문지캠퍼스 '+name)[0].code,code);
  }
  assert.equal(points.size,4);
  assert.equal(parsePlan('문지 진리관')[0].code,'MJ2');
  assert.equal(parsePlan('진리관','main')[0].code,'N18');
  assert.ok(filtered(records,{q:'F동',cats:['카페']}).items.some(x=>x.id==='MJF-ediya-munji'));
  assert.equal(parsePlan('학부동(F)')[0].code,'MJF');
});
test('동일 건물에 여러 목적이 있는지 확인',()=>{
  for(const [cats,key] of [[['카페','인쇄'],'E9'],[['식당','ATM','매점'],'W2']]){
    const {items}=filtered(records,{cats,and:true});
    assert.ok(items.length&&items.some(x=>x.b===key));
    for(const group of groupBy(items,x=>x.b).values())assert.ok(cats.every(c=>group.some(x=>c==='ATM'?x.ko.includes('ATM'):c===x.type)));
  }
});
test('요일, 공휴일, 휴게시간, 자정, 무인, 방학',()=>{
  assert.equal(at('우리은행','09:00').state,'open');
  assert.equal(at('우리은행','16:00').state,'closed');
  assert.equal(at('우리은행','10:00','25').state,'closed');
  assert.equal(at('대덕동네 피자','14:30').state,'break');
  assert.equal(at('대덕동네 피자','17:35').state,'soon');
  assert.equal(at('대덕동네 피자','12:05','26').state,'closed');
  assert.equal(at('김병호 IT융합센터 매점','01:30','29').remaining,30);
  assert.equal(at('김병호 IT융합센터 매점','01:30','26').state,'closed');
  assert.equal(at('북측 학생회관 매점','01:55').unmanned,false);
  assert.equal(at('북측 학생회관 매점','02:00').unmanned,true);
  assert.equal(at('쥬스킹','10:45','28',true).state,'closed');
  assert.equal(at('쥬스킹','10:45').state,'open');
  assert.equal(at('써브웨이','12:00').state,'unknown');
  assert.equal(at('화암 기숙사 식당','13:00').state,'break');
  assert.equal(at('북측 세탁소','22:15').state,'open');
});
test('반경과 거리순, 누락 통계',()=>{
  const user=buildings.N11.point;
  assert.equal(dist(user,user),0);
  for(const radius of [100,300,500,1000]){
    const rows=filtered(records,{user,radius}).items;
    assert.ok(rows.length>0&&rows.every((x,i)=>x.meters<=radius&&(!i||x.meters>=rows[i-1].meters)));
  }
  const prev=buildings.N6.point;buildings.N6.point=null;
  try{assert.equal(filtered(records,{user,radius:500}).skipped,directory.get('N6').length)}
  finally{buildings.N6.point=prev}
});
test('일정의 시간 및 분관 인식, 촉박한 이동과 미인식 처리',()=>{
  const rows=parsePlan('09:00–10:15 미적분학 E11\\n10:18–11:45 E6\\n12:00–13:00 카이마루\\n13:00 E3-1\\n???');
  assert.deepEqual(rows.map(r=>r.code),['E11','E6','N11','E3-1',undefined]);
  const legs=planLegs(rows,'walk');
  assert.equal(legs[0].gap,3);assert.equal(legs[0].short,true);
  assert.equal(legs[2].gap,0);assert.equal(legs[3].leg,null);
});
test('중복 상호, 건물 지정, 여러 건물 표기',()=>{
  const [print,chosen,atm,pair]=parsePlan('오비기획\\n[N10] 12:00 오비기획\\nATM\\nE11 또는 N11');
  assert.equal(print.code,undefined);
  assert.deepEqual(print.choices.sort(),['E9','N10','W1']);
  assert.equal(chosen.code,'N10');
  assert.equal(chosen.start,720);
  assert.equal(atm.code,undefined);
  assert.ok(atm.choices.length>1);
  assert.deepEqual(pair.choices.sort(),['E11','N11']);
});
test('운영 시간 필터에 방학과 당일 기준 적용',()=>{
  const options={date:new Date('2026-12-28T10:00:00Z'),when:'night'};
  const cafe=[byName('탐앤탐스')];
  assert.equal(filtered(cafe,{...options,vac:true}).items.length,0);
  assert.equal(filtered([byName('BBQ')],{...options,vac:true}).items.length,1);
  const bike=[byName('자전거 매장')];
  assert.equal(filtered(bike,{...options,when:'weekend',vac:true}).items.length,0);
});
test('실제 도로망, 모드, 캠퍼스 간 경로 제한',()=>{
  const start=buildings.E11.point;
  for(const mode of ['walk','rain','steps','bike']){
    const leg=route(start,buildings.N11.point,mode);
    assert.ok(leg.points.length>2&&leg.meters>=dist(start,buildings.N11.point)&&leg.minutes>0);
  }
  assert.equal(route(start,start).minutes,0);
  assert.equal(route(start,buildings.SU.point),null);
  for(const b of Object.values(buildings).filter(v=>v.campus==='main'))assert.ok(route(start,b.point),b.code);
});
`,context);

test('UI 상태 · 저장, 반경 초기화, 위치 재시도와 늦은 응답, 공유 링크',async()=>{
  const callbacks=[];
  const DOM=new Map();
  function getElementById(id){
    if(!DOM.has(id))DOM.set(id,{hidden:id==='popup',children:[],querySelector:()=>({firstElementChild:{}}),firstElementChild:{setAttribute(){}},setAttribute(){},focus(){},value:''});
    return DOM.get(id);
  }
  const noop=()=>{};
  const ctx=vm.createContext({URL,console,assert,location:{protocol:'file:',hash:'',pathname:'/',search:''},
    history:{pushState:noop,replaceState:noop},matchMedia:()=>({matches:false,addEventListener:noop}),
    document:{getElementById,body:{dataset:{},classList:{toggle:noop,remove:noop}},documentElement:{},addEventListener:noop},
    window:{isSecureContext:true,addEventListener:noop},navigator:{geolocation:{getCurrentPosition:(...cb)=>callbacks.push(cb)}},
    setInterval:noop,setTimeout:noop,clearTimeout:noop,localStorage:{getItem:()=>null,setItem:noop}
  });
  for(const f of ['coordinates','data','core','terrain','routes','files','map','planner','daily','app']){
    vm.runInContext(fs.readFileSync(__dirname+'/'+f+'.js','utf8'),ctx,{filename:f+'.js'});
  }
  const run=code=>vm.runInContext(code,ctx);
  const result={coords:{latitude:36.37384,longitude:127.35922,accuracy:7}};
  assert.match(getElementById('content').innerHTML,/카이마루/);
  assert.match(getElementById('notice').innerHTML,/지도/);
  run('locate()');callbacks.shift()[0](result);
  assert.equal(run('state.radius'),500);
  run('state.radius=1000;locate()');callbacks.shift()[1]({code:1});
  assert.equal(run('state.user'),null);
  run('locate();reset()');callbacks.shift()[0](result);
  assert.equal(run('state.user'),null);
  assert.equal(run('state.radius'),0);
  run('locate()');callbacks.shift()[0](result);
  assert.equal(run('state.radius'),500);
  await run("state.fav=['E9-cafe-ogada'];state.cats=['카페','인쇄'];state.and=true;handleAction('tab','saved')");
  assert.equal(run('lastItems.length'),1);
  run("state.plan='오비기획\\nE11';previewPlan('E11\\nN11')");
  await run("handleAction('restorePlan')");
  assert.match(getElementById('steps').innerHTML,/방문할 건물/);
  await run("handleAction('resolve','0,N10')");
  assert.equal(run("parsePlan(state.plan)[0].code"),'N10');
  run("location.hash='#W2';readUrl()");
  assert.match(getElementById('content').innerHTML,/서맛골/);
  assert.match(run("official(records.find(x=>x.ko==='서맛골'))"),/dvs_cd=west/);
  assert.doesNotThrow(()=>run("location.hash='#%';readUrl()"));
  run("state.plan='09:00-10:00 E11\\n10:01 E9\\n11:00 XXX';state.from='E11';state.to='E9';reset();switchTab('plan');runPlan()");
  assert.equal(run("state.from"),'E11');
  assert.match(getElementById('steps').innerHTML,/1\/2구간 계산/);
  assert.match(getElementById('steps').innerHTML,/이동 시간 부족/);
  run("state.plan='10:00-11:00 E11\\n09:30-10:00 E6';runPlan()");
  assert.match(getElementById('steps').innerHTML,/뒤바뀌/);
  assert.doesNotMatch(getElementById('steps').innerHTML,/분 부족/);
  run("switchTab('explore');state.campus='munji';state.q='이디야';navigateTab('saved');navigateTab('explore')");
  assert.equal(run("state.campus"),'munji');
  assert.equal(run("state.q"),'이디야');
});
test('오프라인 캐시 자산과 일정 텍스트 읽기',async()=>{
  const list=vm.runInNewContext(fs.readFileSync(__dirname+'/sw.js','utf8').split('const local=')[0]+';files');
  assert.ok(list.every(f=>fs.existsSync(__dirname+'/'+f)));
  const read=vm.runInContext('readSchedule',context);
  assert.equal(await read({name:'day.csv',size:9,text:async()=>'09:00,E11'}),'09:00,E11');
  await assert.rejects(read({name:'huge.pdf',size:15*1024*1024}));
});

vm.runInContext(String.raw`
test('같은 캠퍼스의 전 지점 쌍, 불확실한 지점, 출입구와 선분 연결',()=>{
  let pairs=0,unknown=0;
  for(const group of groupBy(Object.keys(buildings),k=>buildings[k].campus).values()){
    for(const [i,a] of group.entries())for(const b of group.slice(i+1)){
      const l=between(a,b);
      pairs++;
      assert.ok(l,a+' → '+b);
      if(l.uncertain){unknown++;assert.equal(l.minutes,undefined);continue}
      assert.ok(l.meters>0&&l.minutes>0&&l.points.length>=2,a+' → '+b);
      assert.ok(l.gap<=190);
    }
  }
  // Munji now has 16 independent points, including the previously co-located faculty wing.
  assert.equal(pairs,2679);assert.equal(unknown,4);
  assert.equal(between('E3-1','E3-2').uncertain,true);
  assert.ok(between('E11','E9').doors.every(Boolean));
  assert.equal(between('E11','N11','steps').stairs,0);
  assert.ok(between('E11','N11','bike').pushed>=0);
});
test('주간 표, 강의실 번호, 종료 시간 미상, 잘못된 시각',()=>{
  const days=splitWeek('\t월\t화\t수\n09:00\tE11\t\tE6\n11:00\t\tN11\t');
  assert.deepEqual(days[1],['09:00 E11']);
  assert.deepEqual(days[2],['11:00 N11']);
  assert.deepEqual(days[3],['09:00 E6']);
  assert.equal(splitWeek('월 9:00 E11\n화 11:00 N11')[2][0],'11:00 N11');
  const [a,b,c,d,e]=parsePlan('10:00 E11-101\nE3-1 101호\n13:70 E9\n09:0030 E11\n11:30–10:30 E6');
  assert.equal(a.code,'E11');assert.equal(a.room,'101');assert.equal(a.end,undefined);
  assert.equal(b.code,'E3-1');assert.equal(b.room,'101');
  assert.equal(c.error,'time');assert.equal(d.error,'time');assert.equal(e.error,'reverse');
  assert.equal(planLegs([a,b],'walk')[0].gap,null);
  assert.equal(parsePlan('이디야')[0].code,'MJF');
});
test('학기 경계와 주문 종료 후 추천 제외',()=>{
  assert.equal(vacation(new Date('2026-12-18')),false);
  assert.equal(vacation(new Date('2026-12-19')),true);
  assert.equal(vacation(new Date('2026-08-31')),false);
  const date=new Date('2026-12-28T18:40:00Z');
  assert.equal(opening(byName('카페 잇'),date).orderClosed,true);
  assert.equal(opening(byName('롤링파스타'),new Date('2026-12-28T12:10:00Z')).orderClosed,false);
  const args={from:'W2-1',to:'W2',mode:'walk',task:'카페',duration:40,buffer:5};
  const cafes=stopOptions(args,date);
  assert.ok(!cafes.some(r=>r.x.ko==='카페 잇'));
  assert.equal(stopOptions({...args,duration:5},date).length,0);
  assert.equal(stopOptions({...args,duration:0},date).length,0);
  const day=departureDate(720,1,date);
  const stops=stopOptions({...args,mode:'steps'},day);
  assert.ok(stops.length>0);
  for(const v of stops){
    assert.ok(v.first.stairs===0&&v.second.stairs===0&&v.margin>=5&&v.stay>=10);
    assert.equal(v.arrival,720+v.first.minutes);
  }
});
test('시설명과 목적 검색, 셔틀 정류장 기준 시각',()=>{
  const search=q=>filtered(records,{q,date:new Date('2026-12-28T12:00:00Z')}).items;
  assert.equal(search('서맛골').length,1);
  assert.ok(search('카페').every(x=>x.type==='카페'));
  assert.ok(search('24시간').length>0);
  assert.ok(search('지금 문 연 식당').every(x=>x.type==='식당'&&x.info.remaining));
  assert.ok(search('프린트하고 커피 마실 곳').some(x=>x.b==='E9'));
  assert.equal(nextBus(2,new Date('2026-12-28T08:41:00Z')),523);
  assert.equal(nextBus(2,new Date('2026-12-28T08:41:00Z'),5),538);
  assert.equal(nextBus(0,new Date('2026-12-27T08:00:00Z')),null);
});
`,context);

test('서비스 워커 설치와 온라인 갱신, 오프라인 조회',async()=>{
  const handlers={},saved=new Map();
  const scope='https://example.org/maps/';
  const api={self:{registration:{scope},addEventListener:(name,fn)=>handlers[name]=fn},URL,Response,
    caches:{open:async()=>({addAll:async paths=>paths.forEach(p=>saved.set(new URL(p,scope).href,'old')),match:r=>new Response(saved.get(r)),put:async(r,v)=>saved.set(r,await v.text())})},
    fetch:async()=>new Response('new')};
  vm.runInNewContext(fs.readFileSync(__dirname+'/sw.js','utf8'),api);
  await new Promise(resolve=>handlers.install({waitUntil:resolve}));
  assert.ok(saved.has(scope+'daily.js')&&saved.has(scope+'planner.js'));
  async function request(path='daily.js',mode='cors'){
    let save,answer;
    handlers.fetch({request:{url:scope+path,mode,method:'GET'},waitUntil:p=>save=p,respondWith:p=>answer=p});
    await save;
    return (await answer).text();
  }
  assert.equal(await request(),'new');
  api.fetch=async()=>{throw Error('offline')};
  assert.equal(await request(),'new');
  assert.equal(await request('?c=1#food-hanoi','navigate'),'old');
});


vm.runInContext(`
test('사용자 속도 보정과 캐시 갱신',()=>{
  const normal=between('E11','E9');
  try{
    assert.equal(calibrateWalk(100,0),false);
    assert.ok(calibrateWalk(350,10));
    const slow=between('E11','E9');
    assert.ok(slow.minutes>normal.minutes);
    assert.equal(slow.meters,normal.meters);
  }finally{calibrateWalk(70,1)}
});
test('공강 날짜와 휴일별 입점 점포 시간표, 실내 경고',()=>{
  const now=new Date('2026-12-29T07:02:00Z');
  assert.equal(departureDate(720,1,now).toISOString(),'2027-01-04T12:00:00.000Z');
  assert.equal(opening(byName('리틀하노이'),new Date('2026-12-28T19:23:00Z')).orderClosed,true);
  const rows=parsePlan('09:00–10:00 E11-101\\n10:00 E11-302');
  const [leg]=planLegs(rows,'walk',5);
  assert.ok(leg.indoor&&!leg.short);
});
`,context);
