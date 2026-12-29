const $=id=>document.getElementById(id),mobile=()=>matchMedia('(max-width:760px)').matches;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storage={
  get(key,fallback){try{return JSON.parse(localStorage.getItem('km-'+key))??fallback}catch{return fallback}},
  set(key,value){try{localStorage.setItem('km-'+key,JSON.stringify(value));return true}catch{flash(t('이 기기에 저장할 수 없습니다','Storage unavailable'))}}
};
calibrateWalk(storage.get('walkSpeed',70),1);
const defaults=()=>({campus:'main',q:'',when:'',cats:[],and:false,radius:0,user:null,accuracy:0,view:'explore',selected:'',place:'',more:false,filter:false,override:'',sort:'default'});
const state={...defaults(),lang:storage.get('lang','ko'),fav:storage.get('fav',[]),recent:storage.get('recent',[]),theme:storage.get('theme','light'),large:storage.get('large',false),contrast:storage.get('contrast',false),notes:storage.get('notes',{}),compare:[],day:0,buffer:5,planMode:'walk',gpsTime:0,season:'',layer:'campus',icons:true,names:true,codes:true,vac:vacation(),autoVac:true,from:'',to:'',mode:'walk',plan:'',duration:35,task:'카페'};
const t=(ko,en)=>state.lang==='ko'?ko:en,nameOf=x=>x?.[state.lang]||x?.ko||'';
const cat=k=>k==='ATM'?k:t(k==='기타'?'생활':k,types[k][1]);
const iconCache=new Map();
function icon(key){
  if(!iconCache.has(key)){
    const name=key.replace(/(^|-)(.)/g,(_,a,b)=>b.toUpperCase());
    const shape=window.lucide?.icons[name];
    iconCache.set(key,shape?lucide.createElement(shape,{'aria-hidden':'true'}).outerHTML:'');
  }
  return iconCache.get(key);
}
function btn(action,label,glyph='',value='',cls='',pressed=null,only=false){
  return '<button type="button" data-act="'+action+'" data-key="'+esc(value)+'" class="'+cls+'"'+
    (pressed===null?'':' aria-pressed="'+pressed+'"')+(only?' title="'+esc(label)+'" aria-label="'+esc(label)+'"':'')+'>'+
    (glyph?icon(glyph):'')+(only?'':esc(label))+'</button>';
}
const ib=(a,l,g,v='',c='')=>btn(a,l,g,v,c,null,true);
const link=(url,label,g='arrow-up-right')=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+icon(g)+'</a>';
const opts=(pairs,v)=>pairs.map(([val,label])=>'<option value="'+esc(val)+'"'+(String(v)===String(val)?' selected':'')+'>'+esc(label)+'</option>').join('');
const select=(id,label,pairs,v)=>'<label>'+esc(label)+'<select id="'+id+'">'+opts(pairs,v)+'</select></label>';
const unit=(n)=>n+t('곳',' places');
const locationText=x=>t(x.location||'',(x.location||'').replace(/(\d+)층/g,'$1F').replace('지하','B1').replace('본관','Main building').replace('식당동','Dining hall').replace('우리은행 점내','Inside Woori Bank').replace('복지후생관','Student Union').replace('학부동','Faculty wing').replace('화암 기숙사','Hwaam Dorm').replace('세종A관','Sejong A').replace('나들관','Nadl Hall').replace('오리연못 방향','Duck Pond side').replace('태울관 옆','Next to Taeul Hall').replace('북서쪽 잔디','NW lawn').replace('대강당 건너편 · 위치 추정','Across from Auditorium · approximate').replace('뒤편','Rear').replace('인근 정류장 · 위치 추정','Approximate stop').replace('2022 조사 · 현장 확인 필요','2022 survey · verify access'));
const campusName=c=>c==='all'?t('전체','All'):nameOf(campuses[c]);
const pointOf=code=>code==='gps'?state.user:buildings[code]?.point;
function displayCode(code){
  const b=buildings[code];
  if(b?.campus!=='munji')return code;
  return b.wing?b.wing+t('동',''):b.number||'';
}
const titleOf=code=>code==='gps'?t('내 위치','My location'):[displayCode(code),nameOf(buildings[code])].filter(Boolean).join(' ');
function placeLabel(x){
  if(x.source===munjiGuide)return titleOf(x.b);
  const place=buildings[x.b].campus==='munji'?titleOf(x.b):x.b;
  return nameOf(x)===place?place:nameOf(x)+' · '+place;
}
let focusReturn,detailTrail=[],views={},shownCampus='',currentVia=null;
let toastTimer,request=0,loading=false,lastItems=[],geoMessage='',planResult=null,previousPlan='';
function flash(text){
  $('toast').hidden=false;$('toast').textContent=text;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3800);
}
const tabs=()=>[['explore',t('탐색','Explore'),'compass'],['route',t('길찾기','Route'),'route'],['plan',t('일정','Plan'),'calendar-days'],['saved',t('저장','Saved'),'bookmark'],['today',t('오늘','Today'),'sun']];
function shell(){
  document.documentElement.lang=state.lang;
  document.body.classList.toggle('dark',state.theme==='dark'||state.theme==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches);
  document.body.classList.toggle('large',state.large);
  document.body.classList.toggle('contrast',state.contrast);
  document.body.dataset.season=state.season;
  $('brand').innerHTML='<a class="logo" href="./"><img src="mark.svg" alt="">KAIST <b>Map</b></a><div>'+btn('lang',t('EN','한국어'),'languages')+ib('settings',t('화면 설정','Display settings'),'settings-2')+'</div>';
  $('nav').innerHTML=tabs().map(([k,l,g])=>btn('tab',l,g,k,'',state.view===k)).join('');
  $('camp').innerHTML=['main','munji','hwa','seoul'].map(k=>btn('campus',k==='main'?t('본원','Main'):campusName(k),'',k,'',state.campus===k)).join('');
  $('tools').innerHTML=btn('layers',t('레이어','Layers'),'layers')+ib('home',t('캠퍼스 전체 보기','Campus overview'),'scan');
  $('controls').innerHTML=ib('locate',t('내 위치 찾기','Locate me'),'locate-fixed','',state.user?'on':'')+'<div>'+ib('zoom','Zoom in','plus','1')+ib('zoom','Zoom out','minus','-1')+'</div>';
  $('guide').hidden=state.campus==='munji';
  $('guide').innerHTML='<button data-act="tour"><img src="duck.svg" alt="">'+t('캠퍼스 투어','Campus tour')+icon('chevron-right')+'</button>';
  $('compareBar').innerHTML=state.compare.length?btn('matrix',t('비교 ','Compare ')+state.compare.length,'columns-2','','primary'):'';
  $('search').placeholder=t('시설명, 건물 번호, 학과 검색','Search places, buildings, departments');
  $('search').setAttribute('aria-label',$('search').placeholder);
  $('search').value=state.q;
  $('filters').querySelector('.search').firstElementChild.outerHTML=icon('search')||'<span></span>';
  $('clearQuery').innerHTML=icon('x');
  $('clearQuery').setAttribute('aria-label',t('검색어 지우기','Clear search'));
  $('clearQuery').hidden=!state.q;
  sheetLabels();
  $('map').setAttribute('aria-label',t('캠퍼스 지도','Campus map'));
}
function chipBar(){
  const keys=Object.keys(types);
  $('chips').innerHTML=keys.slice(0,3).map(k=>btn('cat',cat(k),types[k][0],k,'chip',state.cats.includes(k))).join('')+
    btn('more',t('더보기','More')+(state.cats.filter(k=>!keys.slice(0,3).includes(k)).length||''),'layout-grid','','chip',state.more)+
    (state.more?'<div class="extra">'+keys.slice(3).concat('ATM').map(k=>btn('cat',cat(k),types[k]?.[0]||'banknote',k,'chip',state.cats.includes(k))).join('')+'</div>':'');
  $('refine').hidden=!state.filter;
  $('refine').innerHTML=
    select('when',t('운영 시간','Hours'),[['',t('모든 시간','All')],['open',t('영업 중','Open now')],['later',t('30분 뒤에도 영업','Open for 30+ min')],['all',t('오늘 24시간','24 hours today')],['auto',t('현재 무인','Unstaffed now')],['weekend',t('주말','Weekend')],['vacation',t('방학 평일','Vacation weekdays')],['night',t('오늘 21시 이후','After 9 pm today')]],state.when)+
    select('vac',t('학사 기간','Season'),[['no',t('학기','Term')],['yes',t('방학','Vacation')]],state.vac?'yes':'no')+
    select('override',t('오늘 기준','Day type'),[['',t('자동 · 한국 시간','Auto · KST')],['holiday',t('공휴일','Holiday')],['weekday',t('평일','Weekday')]],state.override)+
    select('and',t('복수 분류','Match'),[['any',t('하나 이상','Any')],['all',t('한 건물에 모두','All in building')]],state.and?'all':'any')+
    select('scope',t('검색 범위','Scope'),['all',...Object.keys(campuses)].map(k=>[k,campusName(k)]),state.campus)+
    btn('locate',t('내 위치 찾기','Locate me'),'locate-fixed')+
    '<small>'+t('시간표 기준 예상 · 임시 휴무는 공식 안내를 확인하세요. 위치는 저장하지 않으며 거리 지도 사용 시 해당 영역의 타일을 요청합니다.','Schedule estimates only. Check closures. Location stays in memory. Street tiles reflect the viewed area.')+'</small>';
}
function status(info){
  const {state:s,remaining,end,next,unmanned}=info;
  const labels={open:t('영업 중','Open'),closed:t('영업 종료','Closed'),soon:t('마감 임박','Closing soon'),unknown:t('확인 필요','Check hours'),break:t('휴게 중','Break')};
  const tail=remaining?end>=1440&&remaining>=1440?t('24시간','24h'):hhmm(end)+t(' 마감',' close'):next?hhmm(next)+t(' 시작',' open'):'';
  if(info.orderClosed)return '<span class="warn">'+t('주문 마감','Orders closed')+'</span>';
  return '<span class="status '+s+'">'+labels[s]+(unmanned?t(' · 무인',' · Self'):'')+'</span>'+(tail?' <small>'+tail+'</small>':'');
}
function badge(type){
  return '<span class="badge" style="--tone:'+types[type][2]+'">'+icon(types[type][0])+'</span>';
}
function bookmark(x){
  const on=state.fav.includes(x.id);
  return btn('save',placeLabel(x)+' '+t('저장','Save'),'bookmark',x.id,'save',on,true);
}
function card(x,compact=false){
  const b=buildings[x.b],info=x.info||opening(x,kst(),state.vac,state.override);
  const building=x.source===munjiGuide;
  const heading=building?titleOf(x.b):nameOf(x);
  const location=locationText(x);
  const desc=[x.campus!==state.campus&&!building?campusName(x.campus):'',
    building?(b.wing?t('문지 대학본관 ','Munji Main Building ')+b.number:t('문지캠퍼스','Munji campus')):
    b.campus==='munji'?(nameOf(x)===titleOf(x.b)?'':titleOf(x.b)):
    [x.b,compact||nameOf(b)===nameOf(x)?'':nameOf(b)].filter(Boolean).join(' · '),
    location===nameOf(b)||x.location===b.ko?'':location].filter(Boolean).join(' · ');
  return '<article class="card"><button data-act="place" data-key="'+x.id+'">'+badge(x.type)+'<span class="desc"><strong>'+esc(heading)+'</strong><span>'+esc(desc)+'</span><span>'+
    (x.source?'<small>'+cat(x.type)+'</small>':status(info))+(b.approx?' · '+t('근사 위치','Approx.'):'')+(x.meters!=null?' · '+(b.approx?'≈ ':'')+distance(x.meters):'')+'</span></span></button><div class="sideActions">'+bookmark(x)+compareButton(x)+'</div></article>';
}
function suggestions(){
  const box=$('suggest'),q=state.q.trim();
  const inScope=x=>lastItems.some(r=>r.b===x.code);
  const order=k=>norm(k)===norm(q)?0:norm(k).startsWith(norm(q))?1:2;
  const wing=munjiWingFor(q);
  const keys=wing?(inScope(buildings[wing.code])?[wing.code]:[]):q?Object.keys(buildings).filter(k=>inScope(buildings[k])&&norm([k,buildings[k].en,buildings[k].ko,aliases[k]].join(' ')).includes(norm(q))).sort((a,b)=>order(a)-order(b)).slice(0,4):[];
  box.innerHTML=q?keys.map(k=>btn('building',titleOf(k),'building-2',k)).join('')+lastItems.filter(x=>x.source!==munjiGuide||!keys.includes(x.b)).slice(0,3).map(x=>btn('place',placeLabel(x),'map-pin',x.id)).join(''):
    state.recent.map(v=>btn('recent',v,'history',v)).join('')+(state.recent.length?btn('clearRecent',t('기록 지우기','Clear history'),'trash-2'):'');
  box.hidden=!box.innerHTML;
  $('search').setAttribute('aria-expanded',String(!box.hidden));
}
function closeSuggest(){$('suggest').hidden=true;$('search').setAttribute('aria-expanded','false')}
function remember(){
  const q=state.q.trim().slice(0,60);
  if(!q)return;
  state.recent=[q,...state.recent.filter(v=>v!==q)].slice(0,5);storage.set('recent',state.recent);
}
function renderNotice(){
  $('notice').innerHTML=(!map?t('지도를 불러오지 못했습니다. 목록을 이용하세요.','Map unavailable. Use list.'):'')+esc(geoMessage)+
    (state.user?'<div>'+select('radius',t('주변','Nearby'),[0,100,300,500,1000].map(n=>[n,n?distance(n):t('거리순 전체','All by distance')]),state.radius)+
     '<small>GPS ±'+state.accuracy+'m · '+new Date(state.gpsTime).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour12:false,hour:'2-digit',minute:'2-digit'})+'</small>'+ib('refreshGPS',t('위치 갱신','Refresh location'),'refresh-cw')+ib('stop',t('위치 사용 종료','Stop location'),'x')+'</div>':'');
}
function listView(fit){
  let scope=records.filter(x=>state.campus==='all'||x.campus===state.campus);
  const args={...state,fav:state.view==='saved'?state.fav:null};
  let result=filtered(scope,args);
  if(state.view!=='saved'&&state.q.trim()&&state.campus!=='all'&&!result.items.length){
    const broader=filtered(records,args);
    if(broader.items.length){scope=records;result=broader}
  }
  const {items,skipped,unknown,intent}=result;
  if(intent.amenities){
    const score=x=>Number(!!(state.notes[x.id]?.power||state.notes[x.id]?.seats));
    items.sort((a,b)=>score(b)-score(a));
  }
  shownCampus=items.length&&(scope===records||state.campus==='all')?items[0].campus:state.campus;
  lastItems=items;
  if(shownCampus==='munji'&&!state.user&&state.view==='explore'){
    const rank=x=>x.source===munjiGuide?(buildings[x.b].wing?0:1):2;
    items.sort((a,b)=>rank(a)-rank(b));
  }
  const n=groupBy(items,x=>x.b).size;
  for(const el of $('camp').children)el.setAttribute('aria-pressed',String(el.dataset.key===shownCampus));
  const list=state.and&&state.cats.length>1?[...groupBy(items,x=>x.b)].map(([k,g])=>btn('building',titleOf(k),'building-2',k,'groupTitle')+g.map(x=>card(x,true)).join('')).join(''):items.map(x=>card(x)).join('');
  const more=scope!==records&&state.q&&state.campus!=='all'&&records.some(x=>x.campus!==state.campus&&matches(x,state.q));
  const message=state.view==='saved'&&!state.fav.length?t('저장한 시설이 없습니다. 북마크를 눌러 보세요.','Use a bookmark to save places.'):t('검색 결과가 없습니다.','No places found.');
  $('content').innerHTML='<div class="listHead"><h2 aria-live="polite">'+(state.view==='saved'?t('저장한 시설','Saved'):state.q?t('검색 결과','Results'):t('시설 목록','Places'))+' <b>'+items.length+'</b></h2>'+
    btn('open',t('영업 중','Open now'),'clock-3','','plain',state.when==='open')+btn('filter',t('필터','Filter'),'sliders-horizontal','','plain',state.filter||!!state.when||state.and)+ib('reset',t('초기화','Reset'),'rotate-ccw')+'</div>'+
    (state.cats.length>1?btn('and',t('한 건물에 모두 있는 곳','Together in one building'),'layers','','chip',state.and):'')+
    (state.when&&state.when!=='open'?btn('clearWhen',$('when').selectedOptions[0].textContent,'x','','chip',true):'')+
    (state.campus!=='main'&&state.campus!=='all'&&scope!==records?btn('campInfo',campusName(state.campus)+t(' 교통 안내',' transport'),'bus','','groupTitle'):'')+
    '<div id="rows">'+
    (scope===records?'<div class="hint">'+campusName(state.campus)+t(' 결과 없음 · 전체에서 검색 중',' empty · searching all campuses')+btn('all',t('범위 변경','Use all'),'arrow-right')+'</div>':'')+
    (unknown?'<small>'+t('운영시간 미확인 ','Unknown hours · ')+unit(unknown)+t(' 제외',' excluded')+'</small>':'')+
    (intent.rain?btn('rain',t('지붕 우선 경로 설정','Use covered paths'),'cloud-rain','','chip'):'')+
    (intent.amenities?'<p class="hint">'+t('좌석·콘센트는 현장 확인이 필요합니다. 내 메모를 비교해 보세요.','Verify amenities on site or compare personal notes.')+'</p>':'')+
    (/공강|다음 수업/.test(state.q)?btn('tab',t('공강 추천 보기','Find a stop'),'coffee','route','chip'):'')+
    (list||'<div class="empty"><img src="duck.svg" alt=""><p>'+message+'</p>'+btn('reset',t('다시 탐색','Explore'),'compass')+'</div>')+
    (more?btn('all',t('다른 캠퍼스도 검색','Search all campuses'),'search','','groupTitle'):'')+
    '<p class="foot">'+n+t('개 지점 · 좌표 미확인 ',' locations · unmapped ')+skipped+'<br>'+t('한국 시간 기준 예상 · 학기·방학 및 공휴일은 필터에서 조정하세요.','KST estimates · adjust term and holidays in filters.')+'</p></div>';
  showMap(items,'',fit);
}
function official(x){
  if(x.source===osm)return osm+'?mlat='+buildings[x.b].point[0]+'&mlon='+buildings[x.b].point[1]+'#map=18/'+buildings[x.b].point.join('/');
  if(x.source===guide)return guide+'#'+x.b;
  const url=new URL(x.source||sources[x.type]);
  if(x.menu)url.searchParams.set('dvs_cd',x.menu);
  return url.href;
}
function external(k){
  const point=pointOf(k);
  return link('https://map.naver.com/p/search/'+encodeURIComponent('KAIST '+buildings[k].ko),'Naver')+
    link('https://map.kakao.com/link/map/'+encodeURIComponent(titleOf(k))+','+point.join(','),'Kakao');
}
function backBar(title){
  return '<div class="back">'+ib('back',t('뒤로','Back'),'arrow-left')+'<b>'+esc(title)+'</b>'+ib('share',t('링크 복사','Copy link'),'share-2')+'</div>';
}
function scheduleTable(x){
  if(x.source===olev){
    const i=transportStops.indexOf(x.b),bus=nextBus(i);
    return '<h3>OLEV · '+t('평일 운행','Weekdays')+'</h3><p id="busClock">'+
      (bus==null?t('오늘 남은 운행 없음','No more service today'):t('다음 출발 예정 ','Next scheduled ')+hhmm(bus))+
      '</p><details><summary>'+t('정류장 시각표','Timetable')+'</summary><p>'+
      busDepartures.map(m=>hhmm(m+busOffsets[i])).join(' · ')+'</p></details>';
  }
  if(!x.schedule)return '<p>'+t('이용 시간은 안내 페이지에서 확인하세요.','Check hours at the source.')+'</p>';
  const s=state.vac?{...x.schedule,...x.schedule.vac}:x.schedule;
  return '<div class="line"><h3>'+t('운영시간','Hours')+'</h3>'+btn('vac',state.vac?t('방학','Vacation'):t('학기','Term'),'repeat','','chip')+'</div><dl>'+
    [['weekday',t('평일','Weekdays')],['sat',t('토요일','Sat')],['sun',t('일요일','Sun')],['holiday',t('공휴일','Holiday')]].map(([key,label])=>{
      const r=s[key],text=r==null?t('확인 필요','Unknown'):!r?t('휴무','Closed'):r==='0000-2400'?'24h':r.replace(/(\d\d)(\d\d)/g,'$1:$2').replaceAll(' ',' / ');
      const last=x.order?.[key];
      const order=!r?'':last?hhmm(clock(last)):x.order?.before?t('마감 '+x.order.before+'분 전',x.order.before+' min before close'):'';
      return '<dt>'+label+'</dt><dd>'+text+(order?'<small>'+t('주문 마감 ','Order by ')+order+'</small>':'')+'</dd>';
    }).join('')+'</dl>'+(x.staff?'<p>'+t('유인 운영 ','Staffed ')+x.staff.replace(/(\d\d)(\d\d)/g,'$1:$2')+(x.b==='MJF'?t(' · 일·공휴일 무인',' · self-service Sun/holidays'):'')+'</p>':'')+
    '<small>'+t('시간표 기준 예상 · 휴무, 조기 마감 및 변동은 원문 확인','Estimated · check changes with the venue')+'</small>';
}
function details(){
  const b=buildings[state.selected],x=records.find(v=>v.id===state.place),all=directory.get(b.code)||[];
  const list=all.filter(v=>v!==x&&v.source!==munjiGuide).sort((a,b)=>floor(a)-floor(b));
  function floor(v){return v.location==='지하'?-1:Number(v.location?.match(/^(\d+)층/)?.[1]||99)}
  const buildingName=b.campus==='munji'?titleOf(b.code):nameOf(b);
  const floorText=locationText(x||{});
  const buildingLink=[buildingName,floorText!==nameOf(b)&&x?.location!==b.ko?floorText:''].filter(Boolean).join(' · ');
  const rows=[...groupBy(list,floor)].map(([n,g])=>'<h4>'+(n===99?t('기타 위치 · 층 미확인','Other locations'):n===-1?'B1':n+'F')+'</h4>'+g.map(y=>card(y,true)).join('')).join('');
  $('content').innerHTML=backBar(x?cat(x.type):t('건물 안내','Building'))+'<div class="panel">'+
    '<span class="eyebrow">'+esc([campusName(b.campus),b.number||displayCode(b.code)].filter(Boolean).join(' / '))+'</span><div class="line"><h1>'+esc(b.campus==='munji'&&(!x||x.source===munjiGuide)?titleOf(b.code):nameOf(x||b))+'</h1>'+(x?compareButton(x)+bookmark(x):'')+'</div>'+
    (x&&x.source!==munjiGuide?btn('building',buildingLink,'building-2',b.code,'groupTitle')+'<span id="detailStatus">'+status(opening(x,kst(),state.vac,state.override))+'</span>':'<p>'+t(b.en,b.ko)+(b.wing?' · '+t('대학본관','Main Building'):'')+(list.length?' · '+unit(list.length):'')+'</p>')+
    '<div class="actions">'+btn('from',t('출발','From'),'navigation',b.code)+btn('to',t('도착','To'),'map-pin',b.code,'primary')+btn('gpsTo',t('내 위치에서','My location'),'locate-fixed',b.code)+'</div>'+
    '<small>'+t('위치 · ','Location · ')+(b.approx?t('근사 위치','Approximate'):t('건물 대표점','Building reference'))+'</small>'+
    ((entrances[b.code]||[]).length?'<details><summary>'+t('지도에 등록된 출입구 ','Mapped entrances ')+entrances[b.code].length+'</summary><small>'+t('OSM 기준 · 통행 및 경사 현장 확인','OSM · access unverified')+'</small>'+
      entrances[b.code].map((d,i)=>btn('door',t('출입구 ','Entrance ')+(i+1)+(d.kind==='main'?t(' · 정문',' · Main'):''),'door-open',i,'chip')).join('')+'</details>':'<small>'+t('출입구 미확인','Entrances unknown')+'</small>')+
    (all.some(y=>y.type==='접근성')?'<small>'+t('접근성 · 2022년 참고 자료, 현재 이용 가능 여부 확인 필요','Access · 2022 reference, verify before use')+'</small>':'')+
    (x?notesForm(x):'')+
    (x?'<p>'+esc([features[x.ko]?.[t(0,1)],x.id.startsWith('food-')?x.tag:'',t(x.note,englishNotes[x.ko])].filter(Boolean).join(' · '))+'</p>'+(x.phone?'<a href="tel:'+x.phone+'">'+icon('phone')+x.phone+'</a>':'')+scheduleTable(x)+
    '<div class="actions">'+link(official(x),x.menu?t('오늘의 식단','Today’s menu'):t('자료 출처','Source'))+btn('report',t('오류 제보','Report'),'flag')+'</div><small>'+
    (x.reviewed?t('KAIST 공식 자료 대조 ','KAIST sources checked ')+x.reviewed:t('참고 자료 · 현장 미확인','Directory · not field verified'))+'</small>':'')+
    '<div class="actions">'+external(b.code)+'</div>'+(list.length?'<h3>'+t('이곳의 시설','Also here')+' · '+list.length+'</h3>'+rows:'')+'</div>';
  showMap(lastItems,b.code);
}
function routeForm(){
  const codes=Object.keys(buildings).sort();
  const points=[['',t('장소 선택','Choose')],['gps',t('내 위치','My location')],...codes.map(k=>[k,titleOf(k)])];
  $('content').innerHTML='<div class="panel"><h1>'+t('길찾기','Directions')+'</h1><div class="form">'+
   select('from',t('출발','Start'),points,state.from)+ib('swap',t('출발·도착 바꾸기','Swap'),'arrow-down-up')+
   select('to',t('도착','End'),points,state.to)+
   select('mode',t('이동 방식','Mode'),travelModes(),state.mode)+
   btn('go',t('경로 보기','Find route'),'route','','primary')+'</div><div id="trip"></div><hr><h3>'+t('공강에 들를 곳','Between classes')+'</h3><div class="form">'+
   select('task',t('목적','Stop'),['카페','식당','매점','인쇄','금융','베이커리'].map(k=>[k,cat(k)]),state.task)+
   '<label>'+t('남은 시간(분)','Available minutes')+'<input id="duration" type="number" min="1" max="720" value="'+state.duration+'"></label>'+
   bufferSelect()+(state.breakStart!=null?btn('now',t('일정 출발 ','Start ')+hhmm(state.breakStart)+t(' · 현재 시각으로 변경',' · Use current time'),'clock'):'')+btn('free',t('10분 이상 머물 곳 찾기','Find a 10 min stop'),'clock-3')+'</div><div id="stops"></div></div>';
  showMap([]);if(pointOf(state.from)&&pointOf(state.to))directions();
  if(state.showStops)freeTime();
}
const warning=()=>'<small>'+t('예상 경로 · 도보 '+walkSpeed+' m/분, 자전거 200 m/분. 실내 이동 제외. 점선은 도로까지의 직선 연결입니다. 출입·경사·통행 조건은 현장에서 확인하세요.','Estimates at '+walkSpeed+'/200 m per min. Indoor travel excluded. Dashed connectors, entrances and access unverified.')+'</small>';
function directions(){
  const {from,to,mode}=state,a=pointOf(from),b=pointOf(to);
  if([from,to].includes('gps')&&state.user&&Date.now()-state.gpsTime>120000){$('trip').textContent=t('출발 전 내 위치를 갱신하세요.','Refresh GPS before leaving.');showMap([]);return}
  if(!a||!b){
    if((from==='gps'||to==='gps')&&!state.user)return locate(true);
    return flash(t('출발지와 도착지를 선택하세요','Choose both locations'));
  }
  let leg=between(from,to,mode,state.user),legs=[leg],points=[a,b],html=showLeg(leg);
  if(mode==='bus'){
    const stops=transportStops.filter(k=>buildings[k]),nearest=p=>[...stops].sort((i,j)=>dist(p,pointOf(i))-dist(p,pointOf(j)))[0];
    const start=nearest(a),end=nearest(b);
    html='<p>'+t('셔틀 시간표에서 승차 위치 및 운행을 확인하세요.','Verify service and stops on the timetable.')+'</p>'+link(shuttle,t('문지·화암 셔틀','Munji / Hwaam'))+' '+link(olev,'OLEV');
    legs=[leg];
    if(start!==end&&[a,b].every(p=>dist(p,campuses.main.point)<1500)){
      const line=transportStops.concat(transportStops).slice(transportStops.indexOf(start));
      points=[a,pointOf(start),pointOf(end),b];legs=[between(from,start,'walk',state.user),null,between(end,to,'walk',state.user)];
      const i=transportStops.indexOf(start),j=transportStops.indexOf(end);
      const bus=isMapped(legs[0])?nextBus(i,kst(),legs[0].minutes):null;
      const eta=bus!=null&&j>i?bus+busOffsets[j]-busOffsets[i]:null;
      html='<p class="summary">'+(bus!=null?t('탑승 예정 ','Board ')+hhmm(bus)+(eta?t(' · 하차 ',' · Exit ')+hhmm(eta):t(' · 순환 후 하차 시각 확인 필요',' · Verify loop connection')):t('남은 탑승 시각 미확인','No confirmed departure'))+'</p>'+html;
      html='<h3>OLEV · '+line.slice(0,line.indexOf(end)+1).map(k=>t(busLabels[transportStops.indexOf(k)],titleOf(k))).join(' → ')+'</h3>'+t('승차 전 도보','Walk to stop')+showLeg(legs[0])+t('하차 후 도보','Walk from stop')+showLeg(legs[2])+html;
    }else html+=leg?showLeg(leg):'';
  }
  if(mode==='bus'&&legs.length===3)html+='<small>'+t('셔틀 승하차는 건물 인근 추정 위치입니다. 지도는 도보 구간만 표시합니다.','Stops are approximated. Only walking segments are mapped.')+'</small>';
  showPath(points,legs);
  const place=k=>encodeURIComponent(titleOf(k))+','+pointOf(k).join(',');
  $('trip').innerHTML=html+warning()+'<div class="actions">'+link('https://map.kakao.com/link/from/'+place(from)+'/to/'+place(to),t('카카오맵 길찾기','Kakao directions'))+'</div>';
}
function dismissDialog(restore=true){
  if($('popup').hidden)return;
  $('popup').hidden=true;
  for(const el of document.querySelectorAll?.('main>aside,#stage,#compareBar')||[])el.inert=false;
  if(!restore)return;
  const fallback=focusReturn?.dataset?.act;
  const target=focusReturn?.isConnected?focusReturn:[...document.querySelectorAll('[data-act]')].find(b=>b.dataset.act===fallback&&b.dataset.key===focusReturn?.dataset.key);
  (target||$('nav').querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});
}
function popup(title,html){
  if($('popup').hidden)focusReturn=document.activeElement;
  $('popup').classList?.remove('wide');
  $('popup').setAttribute('aria-label',title);
  $('popup').innerHTML='<div class="line"><h2>'+esc(title)+'</h2>'+ib('close',t('닫기','Close'),'x')+'</div>'+html;
  $('popup').hidden=false;
  for(const el of document.querySelectorAll?.('main>aside,#stage,#compareBar')||[])el.inert=true;
  $('popup').querySelector('button')?.focus?.({preventScroll:true});
}
function chooseBuildings(keys){
  popup(t('이 지역의 장소','Nearby places'),keys.map(k=>btn('building',titleOf(k),'map-pin',k,'groupTitle')).join(''));
}
function settings(){
  popup(t('화면 설정','Display'),select('theme',t('화면','Theme'),[['light',t('밝게','Light')],['dark',t('어둡게','Dark')],['auto',t('시스템','System')]],state.theme)+
    select('season',t('꾸미기','Decoration'),[['',t('기본','Default')],['spring',t('벚꽃','Blossom')],['fest',t('축제','Festival')],['fall',t('단풍','Autumn')],['snow',t('겨울','Winter')]],state.season)+
    btn('toggle',t('큰 글자','Large text'),'type','large','chip',state.large)+btn('toggle',t('고대비','High contrast'),'contrast','contrast','chip',state.contrast)+
    '<details><summary>'+t('내 보행 속도 · ','Walking speed · ')+walkSpeed+' m/min</summary><small>'+t('직접 걸은 거리와 시간을 입력하세요. 속도만 이 기기에 저장합니다.','Enter a previous walk. Only the speed is saved.')+'</small>'+
    '<label>'+t('거리','Distance')+' (m)<input id="walkMeters" type="number" min="1"></label>'+
    '<label>'+t('시간(분)','Minutes')+'<input id="walkMinutes" type="number" min="0.1" step="0.1"></label>'+
    btn('pace',t('보정 적용','Apply'),'footprints')+btn('pace',t('기본값','Default'),'rotate-ccw','default')+'</details>'+
    '<p id="offline">'+offlineLabel()+'</p>'+
    '<p>'+t('지도는 OSM 기반 추정 위치입니다. GPS는 저장하지 않습니다. 검색 기록·메모·저장한 장소와 직접 저장한 일정은 기기에 보관합니다.','OSM reference locations. GPS is not stored. Saved schedules, notes, bookmarks and searches stay on this device.')+'</p>'+btn('clearRecent',t('최근 검색 삭제','Clear searches'),'trash-2'));
}
function layers(){
  popup(t('지도 레이어','Map layers'),select('layer',t('배경','Base'),[['campus',t('캠퍼스 그림 지도','Campus illustration')],['street',t('거리 지도 · 온라인','Street map · online')]],state.layer)+
   [['icons',t('시설 아이콘','Icons')],['codes',t('건물 번호','Building codes')],['names',t('확대 시 건물명','Names on zoom')]].map(([key,label])=>btn('toggle',label,'check',key,'chip',state[key])).join('')+
   '<p>'+t('표시할 시설을 여러 개 선택하세요.','Choose multiple categories.')+'</p>'+Object.keys(types).map(k=>btn('layerCat',cat(k),types[k][0],k,'chip',state.cats.includes(k))).join('')+btn('reset',t('초기화','Reset'),'rotate-ccw'));
}
function campusInfo(){
  const c=campuses[state.campus];
  if(!c)return;
  const visitor=state.campus==='main'?t('정문 · 동문 / OLEV 순환버스','Main & east gates · OLEV'):state.campus==='seoul'?t('홍릉초등학교 정류장 · 후생관','Hongneung stop · Student Union'):t('구성원은 문지·화암 셔틀 시간표를 확인하세요.','Check KAIST shuttle for members.');
  const wings=state.campus==='munji'?'<h3>'+t('대학본관','Main Building')+'</h3><div class="wings">'+
    Object.values(munjiWings).map(k=>btn('building',titleOf(k),'',k)).join('')+'</div>':'';
  popup(nameOf(c),'<p>'+t(c.addr,c.address)+'</p>'+wings+'<p>'+visitor+'</p><div class="actions">'+
    link('https://map.kakao.com/link/to/'+encodeURIComponent(nameOf(c))+','+c.point.join(','),t('방문객 길찾기','Visitor directions'))+
    (state.campus==='seoul'?link('https://www.business.kaist.ac.kr/','KAIST Business'):link(state.campus==='main'?olev:shuttle,t('셔틀 시간표','Timetable')))+'</div>'+
    btn('campList',t('시설 목록','Places'),'list')+btn('transport',t('교통·주차 보기','Transport and parking'),'bus'));
}
function render(fit=false){
  const {view,selected}=state;
  shell();renderNotice();closeSuggest();
  $('filters').hidden=!!selected||!['explore','saved'].includes(view);
  if(selected)details();
  else if(view==='route')routeForm();
  else if(view==='plan')planForm();
  else if(view==='today')todayView();
  else {chipBar();listView(fit)}
}
function hashForSelection(){
  const val=state.place||state.selected;
  return val?'#'+encodeURIComponent(val):'';
}
function updateUrl(push=false){
  const hash=hashForSelection();
  if(location.hash!==hash)history[push?'pushState':'replaceState']({},'',location.pathname+location.search+hash);
}
function readUrl(){
  setSheet('split',true);
  let hash;
  try{hash=decodeURIComponent(location.hash.slice(1))}catch{hash=''}
  const item=records.find(v=>v.id===hash),code=item?.b||(Object.hasOwn(buildings,hash)?hash:'');
  state.selected=code;state.place=item?.id||'';
  if(code)state.campus=buildings[code].campus;
  render(true);
}
function openBuilding(code,id=''){
  remember();
  detailTrail.push({selected:state.selected,place:state.place,campus:state.campus,...viewPosition()});
  state.selected=code;
  if(state.campus!=='all'&&state.campus!==buildings[code].campus)state.campus=buildings[code].campus;state.place=id;
  dismissDialog(false);updateUrl(true);setSheet('split',true);render();
  $('content').scrollTop=0;
  $('content').querySelector('.back button')?.focus({preventScroll:true});
}
function clearSelection(){state.selected='';state.place='';updateUrl()}
function viewPosition(){
  return {sheet:sheetMode(),scroll:sheetMode()==='map'?foldedScroll:panelScroll()?.scrollTop||0,center:map?.getCenter(),zoom:map?.getZoom()};
}
function restorePosition(p){
  if(!p)return;
  if(p.center&&map)map.setView(p.center,p.zoom,{animate:false});
  setSheet(p.sheet==='full'?'full':'split');
  const panel=panelScroll();
  if(panel)panel.scrollTop=p.scroll;
}
const filtersOf=()=>Object.fromEntries(['campus','cats','when','and','q','radius','sort'].map(k=>[k,state[k]]));
function navigateTab(view){
  if(view===state.view&&!state.selected){
    setSheet(sheetMode()==='map'?'split':sheetMode(),true);
    return;
  }
  if(['explore','saved'].includes(state.view)){
    const old=detailTrail[0];
    views[state.view]={filters:{...filtersOf(),campus:old?.campus||state.campus},position:old||viewPosition()};
  }
  const saved=views[view];
  if(['explore','saved'].includes(view)){
    Object.assign(state,saved?.filters||{campus:view==='saved'?'all':state.campus,cats:[],when:'',and:false,q:'',radius:0});
    if(!state.user)state.radius=0;
  }
  switchTab(view);restorePosition(saved?.position);
}
function switchTab(view){
  detailTrail=[];currentVia=null;
  if(loading){request++;loading=false;geoMessage=''}
  clearSelection();state.view=view;state.filter=false;state.more=false;
  const needsInput=view==='route'&&(!state.from||!state.to);
  setSheet(view==='plan'||view==='today'||needsInput?'full':'split',true);
  render(true);
  if(sheetLayout.matches&&view==='route'&&!needsInput)showResult(state.showStops?'stops':'trip');
}
function reset(campus='main'){
  request++;loading=false;geoMessage='';Object.assign(state,defaults(),{campus});
  routeCache.clear();views={};
  switchTab('explore');homeMap();
}
function locate(routing=false){
  if(loading)return;
  if(!window.isSecureContext||!navigator.geolocation){flash(t('위치 기능은 HTTPS 또는 localhost에서 지원합니다','Location requires HTTPS or localhost'));return}
  const id=++request;loading=true;
  geoMessage=t('위치 확인 중…','Locating…');renderNotice();
  navigator.geolocation.getCurrentPosition(({coords})=>{
    if(id!==request)return;
    loading=false;geoMessage='';state.user=[coords.latitude,coords.longitude];state.accuracy=Math.round(coords.accuracy);
    state.gpsTime=Date.now();
    if(routing){
      render(true);
      if(state.view==='route'&&sheetLayout.matches)showResult('trip');
      return;
    }
    state.radius=500;state.campus='all';switchTab('explore');
  },e=>{
    if(id!==request)return;
    loading=false;state.user=null;state.radius=0;
    geoMessage=e.code===1?t('위치 권한이 거부되었습니다.','Permission denied.'):t('위치를 확인하지 못했습니다.','Location unavailable.');
    render(true);
  },{timeout:15000,maximumAge:0,enableHighAccuracy:true});
}
function toggleCategory(key){
  state.cats=state.cats.includes(key)?state.cats.filter(k=>k!==key):[...state.cats,key];
  if(!state.cats.length)state.and=false;
}
function tour(){
  popup(t('오리와 캠퍼스 산책','Duck walks'),'<img class="mascot" src="duck.svg" alt=""><p>'+t('출발부터 도착까지 지도에서 미리 확인하세요. 예상 시간에는 관람 시간이 포함되지 않아요.','Preview the walk. Allow extra time for visits.')+'</p>'+
    btn('tourPlan',t('첫 방문 · 정문부터 미술관까지','First visit · art walk'),'camera','E1 BELL DUCK STATUE E9 E9-1','groupTitle')+
    btn('tourPlan',t('새내기 · 강의실과 학생회관','Freshman essentials'),'graduation-cap','E11 N3 N13-1 N12 N11','groupTitle')+
    btn('tourPlan',t('도서관 · 인쇄와 커피','Library and coffee'),'coffee','N10 E9 E4','groupTitle'));
}
async function handleAction(action,k,b){
  if(!['toggle','layerCat','pace'].includes(action))dismissDialog();
  if(['from','to','gpsTo','nextRoute','swap'].includes(action))state.breakStart=null;
  closeSuggest();
  switch(action){
    case 'reset':reset();break;
    case 'pace':{
      if(!calibrateWalk(k?70:Number($('walkMeters').value),k?1:Number($('walkMinutes').value))){
        flash(t('분당 20~150m 범위로 거리와 시간을 입력하세요.','Enter a walking speed of 20–150 m/min.'));break;
      }
      dismissDialog();storage.set('walkSpeed',walkSpeed);render();flash(walkSpeed+' m/min');break;
    }
    case 'lang':state.lang=t('en','ko');storage.set('lang',state.lang);render();break;
    case 'settings':settings();break;
    case 'layers':layers();break;
    case 'toggle':
      state[k]=!state[k];
      if(['large','contrast'].includes(k))storage.set(k,state[k]);
      if(!state.codes&&!state.icons)state[k==='codes'?'icons':'codes']=true;
      shell();queuePins();(['large','contrast'].includes(k)?settings:layers)();break;
    case 'sheet':setSheet(k?(sheetMode()===k?'split':k):(sheetMode()==='split'?'full':'split'));break;
    case 'clearQuery':
      state.q=$('search').value='';$('clearQuery').hidden=true;
      listView(true);$('search').focus();closeSuggest();break;
    case 'tab':navigateTab(k);break;
    case 'campus':
      clearSelection();state.campus=k;state.q='';state.cats=[];state.when='';state.radius=0;state.and=false;
      switchTab('explore');homeMap();campusInfo();break;
    case 'campInfo':campusInfo();break;
    case 'campList':state.cats=[];switchTab('explore');break;
    case 'transport':state.cats=['교통','주차'];switchTab('explore');break;
    case 'recent':state.q=k;render(true);break;
    case 'clearRecent':state.recent=[];storage.set('recent',[]);flash(t('기록 삭제 완료','Cleared'));break;
    case 'cat':case 'layerCat':
      toggleCategory(k);
      if(action==='layerCat'){switchTab('explore');layers()}else {render(true);resetPanel()}break;
    case 'and':state.and=!state.and;render(true);break;
    case 'more':state.more=!state.more;if(state.more){state.filter=false}if(state.more)setSheet('full',true);chipBar();break;
    case 'open':state.when=state.when==='open'?'':'open';render(true);break;
    case 'clearWhen':state.when='';render(true);break;
    case 'filter':state.filter=!state.filter;if(state.filter){state.more=false}if(state.filter)setSheet('full',true);chipBar();b.setAttribute('aria-pressed',state.filter);break;
    case 'vac':state.autoVac=false;state.vac=!state.vac;render();break;
    case 'all':state.campus='all';render(true);break;
    case 'save':
      state.fav=state.fav.includes(k)?state.fav.filter(v=>v!==k):[...state.fav,k];storage.set('fav',state.fav);
      b.setAttribute('aria-pressed',state.fav.includes(k));
      if(state.view==='saved'&&!state.selected)listView(false);break;
    case 'place':openBuilding(records.find(v=>v.id===k).b,k);break;
    case 'building':openBuilding(k);break;
    case 'back':{
      const old=state.place||state.selected,previous=detailTrail.pop();
      if(previous){
        state.campus=previous.campus;state.selected=previous.selected;state.place=previous.place;updateUrl();
      }else clearSelection();
      setSheet('split',true);render(!previous);restorePosition(previous);
      if(state.selected){$('content').querySelector('.back button')?.focus({preventScroll:true});break}
      const target=Array.from($('content').querySelectorAll('button')).find(b=>b.dataset.key===old)||$('nav').querySelector('[aria-pressed=true]');
      target.focus({preventScroll:true});closeSuggest();break;}
    case 'report':{
      const issue=new URL('https://github.com/h000n/kaist-campus-map/issues/new');
      issue.searchParams.set('title','[시설 정보] '+state.place);
      issue.searchParams.set('body',titleOf(state.selected)+' / '+state.place+'\n수정 내용 및 출처\n');
      popup(t('정보 수정 제안','Suggest an edit'),'<p>'+t('공개 GitHub 이슈 작성 화면이 열립니다. 개인 정보는 적지 마세요.','Opens a public GitHub issue draft. Omit personal data.')+'</p>'+link(issue.href,t('제보 양식 열기','Open draft')));break;
    }
    case 'share':{
      const text=location.href;
      try{await navigator.clipboard.writeText(text);flash(t('링크를 복사했습니다','Copied'))}
      catch{window.prompt(t('복사하세요','Copy'),text)}
      break;
    }
    case 'from':case 'to':state.showStops=false;state[action]=k;switchTab('route');break;
    case 'gpsTo':state.from='gps';state.to=k;state.showStops=false;if(Date.now()-state.gpsTime>120000)state.user=null;switchTab('route');if(!state.user)locate(true);break;
    case 'swap':[state.from,state.to]=[state.to,state.from];routeForm();break;
    case 'go':
      if([state.from,state.to].includes('gps')&&Date.now()-state.gpsTime>120000)locate(true);
      else {directions();if(sheetLayout.matches&&pointOf(state.from)&&pointOf(state.to))showResult('trip')}
      break;
    case 'now':state.breakStart=null;routeForm();break;
    case 'free':freeTime();$('stops').scrollIntoView({block:'nearest'});break;
    case 'resolve':{
      const [index,code]=k.split(','),lines=planDays().days[state.day];
      lines[index]='['+code+'] '+lines[index];replaceDay(lines);break;
    }
    case 'erasePlan':previousPlan=state.plan||previousPlan;state.plan='';planResult=false;planForm();break;
    case 'editRows':reviewRows(false);break;
    case 'sortRows':reviewRows(true);break;
    case 'applyRows':replaceDay([...$('popup').querySelectorAll('input')].map(el=>el.value.trim()).filter(Boolean));break;
    case 'savePlan':if(state.plan.trim()){if(!storage.set('plan',state.plan))break;planForm();flash(t('기기 저장 완료','Saved locally'))}break;
    case 'loadPlan':previewPlan(storage.get('plan',''));break;
    case 'forgetPlan':storage.set('plan','');planForm();break;
    case 'day':state.day=Number(k);planResult=true;planForm();break;
    case 'applyFile':previewPlan($('draft').value);importDraft='';break;
    case 'cancelFile':fileJob++;importDraft='';$('fileState').replaceChildren();break;
    case 'gapRoute':{
      const {rows}=planDays(),a=rows[+k],next=rows[+k+1];
      Object.assign(state,{from:a.code,to:next.code,mode:state.planMode,duration:next.start-a.end,breakStart:a.end,breakDay:state.day,showStops:true});
      switchTab('route');break;
    }
    case 'nextRoute':{
      const now=kst(),r=nextClass(now);
      if(!r)break;
      Object.assign(state,{from:state.user?'gps':state.from,to:r.code,mode:state.planMode,duration:Math.max(1,r.start-now.getUTCHours()*60-now.getUTCMinutes()),showStops:false,breakStart:null});
      switchTab('route');break;
    }
    case 'todayOpen':state.when='open';state.q='';state.cats=[];state.radius=0;switchTab('explore');break;
    case 'rain':state.mode='rain';flash(t('길찾기에 지붕 우선 적용','Covered paths preferred'));break;
    case 'door':{
      const d=entrances[state.selected][Number(k)];
      if(d&&map){setSheet();map.setView(d.point,19);flash(t('출입구 ','Entrance ')+(+k+1))}break;
    }
    case 'note':{
      state.notes[k]=Object.fromEntries(['power','seats','memo'].map(id=>[id,$(id).value.trim()]));
      if(!storage.set('notes',state.notes))break;flash(t('메모 저장 완료','Notes saved'));break;
    }
    case 'compare':{
      const inside=$('popup').contains(b);
      if(state.compare.includes(k))state.compare=state.compare.filter(id=>id!==k);
      else if(state.compare.length<3)state.compare.push(k);
      else{flash(t('비교는 최대 3곳입니다','Compare up to three places'));break}
      shell();
      for(const el of document.querySelectorAll('[data-act="compare"]'))el.classList.toggle('on',state.compare.includes(el.dataset.key));
      if(inside&&state.compare.length)comparison();break;
    }
    case 'clearCompare':state.compare=[];shell();document.querySelectorAll('.compare').forEach(el=>el.classList.remove('on'));break;
    case 'matrix':comparison();break;
    case 'refreshGPS':locate(true);break;
    case 'via':{
      const v=state.stops[+k];if(!v)break;
      setSheet();currentVia=v;
      showPath([pointOf(state.from),pointOf(v.x.b),pointOf(state.to)],[v.first,v.second]);break;
    }
    case 'restorePlan':state.plan=previousPlan;previousPlan='';planResult=true;planForm();break;
    case 'example':previewPlan('09:00–10:15 E11\n10:18–11:45 E6\n12:00–13:00 N11\n13:00–14:15 E3-1');break;
    case 'run':planResult=true;planForm();showResult('steps');break;
    case 'tour':tour();break;
    case 'tourPlan':state.campus='main';previewPlan(k.split(' ').map(titleOf).join('\n'));break;
    case 'locate':
      popup(t('내 위치 찾기','Use location'),'<p>'+t('500m 이내 시설을 찾습니다. 좌표는 저장하지 않습니다. 온라인 거리 지도에서는 해당 지역 타일을 요청합니다.','Search within 500 m. Location is not stored. Street tiles reveal the viewed area.')+'</p>'+btn('gps',t('위치 확인','Find me'),'locate-fixed','','primary'));break;
    case 'gps':locate();break;
    case 'stop':request++;loading=false;state.radius=0;state.user=null;state.gpsTime=0;routeCache.clear();geoMessage='';if(state.campus==='all')state.campus='main';render(true);break;
    case 'home':homeMap(state.selected?state.campus:shownCampus||state.campus);break;
    case 'zoom':map?.setZoom(map.getZoom()+Number(k)*.75);break;
  }
}
document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-act]');
  if(!button){
    if(!e.target.closest('#popup'))dismissDialog();
    if(!e.target.closest('.search'))closeSuggest();return
  }
  const {act,key}=button.dataset;
  await handleAction(act,key,button);
  if(!button.isConnected&&document.activeElement===document.body){
    [...document.querySelectorAll('[data-act]')].find(b=>b.dataset.act===act&&b.dataset.key===key)?.focus({preventScroll:true});
  }
});
document.addEventListener('input',e=>{
  const {id,value}=e.target;
  if(id==='search'){
    state.q=value;$('clearQuery').hidden=!value;listView(true);suggestions();
  }else if(id==='schedule'){state.plan=value;planResult=null;$('days').replaceChildren();$('steps').replaceChildren();showMap([])}
  else if(id==='duration'){
    state.duration=Number(value);state.showStops=false;$('stops').replaceChildren();
    if(currentVia){currentVia=null;directions()}
  }
});
document.addEventListener('change',async e=>{
  const {id,value}=e.target;
  if(id==='upload')return importPlan(e.target);
  if(e.target.tagName!=='SELECT')return;
  if(id==='compareStart'){state.compareStart=value;comparison();$('compareStart').focus();return}
  if(id==='buffer'){state.buffer=Number(value);if(state.view==='plan')runPlan();else{$('stops').replaceChildren();state.showStops=false;if(currentVia){currentVia=null;directions()}}return}
  if(id==='planMode'){state.planMode=value;runPlan();return}
  if(id==='vac')state.autoVac=false;
  if(id==='scope')state.campus=value;
  else if(id==='radius')state.radius=Number(value);
  else if(id==='vac'||id==='and')state[id]=value==='yes'||value==='all';
  else state[id]=value;
  if(['theme','season','layer'].includes(id)){shell();changeBase();storage.set('theme',state.theme);return}
  if(['from','to','mode'].includes(id)){if(id!=='mode'){state.breakStart=null;$('content').querySelector('[data-act="now"]')?.remove()}state.showStops=false;currentVia=null;$('trip').replaceChildren();$('stops').replaceChildren();showMap([]);return}
  if(id==='task'){state.showStops=false;if(currentVia){currentVia=null;directions()}$('stops').replaceChildren();return}
  render(true);$(id)?.focus();
});
$('search').onfocus=()=>{setSheet('full',true);suggestions()};
document.addEventListener('focusin',e=>{if(!e.target.closest('#suggest,.search'))closeSuggest()});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{if(state.theme==='auto'){shell();changeBase()}});
document.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229)return;
  if(e.key==='Escape'){
    e.preventDefault();
    if(!$('popup').hidden)dismissDialog();
    else if(!$('suggest').hidden){$('search').focus();closeSuggest()}
    else if(sheetLayout.matches){if(e.target===$('search'))e.target.blur();setSheet()}
    return;
  }
  if(!$('popup').hidden){
    if(e.key==='Tab'){
      const items=[...$('popup').querySelectorAll('a[href],button,select,input,textarea')].filter(el=>!el.disabled);
      if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus()}
      else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0]?.focus()}
    }
    return;
  }
  if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();if($('filters').hidden)switchTab('explore');setSheet('full',true);$('search').focus()}
  if(e.target===$('search')&&e.key==='Enter'){
    e.preventDefault();remember();closeSuggest();
    if(sheetLayout.matches||narrowLandscape.matches){
      e.target.blur();syncViewport();setSheet(lastItems.length?'split':'full',true);
    }
    if(lastItems.length)showMap(lastItems,'',true);
  }
  if(e.target===$('search')&&e.key==='ArrowDown'&&!$('suggest').hidden){e.preventDefault();$('suggest').firstElementChild?.focus()}
});
// Keep the same controls and the same scroll container when the sheet resizes.
const sheetLayout=matchMedia('(max-width:760px) and (min-height:521px),(max-width:760px) and (orientation:portrait),(max-width:559px)');
const narrowLandscape=matchMedia('(max-height:520px) and (min-width:560px) and (max-width:1030px) and (orientation:landscape)');
const sheetMode=()=>document.body.dataset.sheet||'split';
function panelScroll(){
  if(sheetLayout.matches)return $('sheetScroll');
  if(narrowLandscape.matches)return $('panel');
  return $('content').querySelector('.panel')||$('rows');
}
let foldedScroll=0,drag=null;
function sheetLabels(){
  const mode=sheetMode(),split=t('함께 보기','Split view');
  const title=state.selected?t('상세','Details'):state.view==='route'?t('경로','Route'):state.view==='plan'?t('일정','Plan'):state.view==='today'?t('오늘','Today'):t('목록','List');
  $('mapSize').innerHTML=icon(mode==='map'?'rows-2':'map')+(mode==='map'?split:t('지도 크게','Full map'));
  $('panelSize').innerHTML=mode==='full'?split+icon('chevron-down'):title+t(' 크게',' view')+icon('chevron-up');
  $('handle').setAttribute('aria-label',mode==='split'?t('패널 펼치기','Expand panel'):t('분할 화면 복원','Restore split view'));
  $('handle').setAttribute('aria-expanded',String(mode==='full'));
}
function setSheet(mode='split',top=false){
  if(!sheetLayout.matches){
    if(top&&narrowLandscape.matches)resetPanel();
    return;
  }
  const panel=$('sheetScroll'),before=sheetMode();
  if(before!=='map'&&mode==='map')foldedScroll=panel.scrollTop;
  if(mode!=='full'&&(state.filter||state.more)){
    state.filter=state.more=false;
    chipBar();
    $('content').querySelector('[data-act="filter"]')?.setAttribute('aria-pressed',String(!!state.when||state.and));
  }
  document.body.dataset.sheet=mode;
  sheetLabels();
  if(top)panel.scrollTop=0;
  else if(before==='map'&&mode!=='map')panel.scrollTop=foldedScroll;
  if(before!==mode)map?.invalidateSize({animate:false});
}
function resetPanel(){
  if(sheetLayout.matches||narrowLandscape.matches)panelScroll().scrollTop=0;
}
function showResult(id){
  const el=$(id);
  if(!el||!el.textContent)return;
  if(!sheetLayout.matches){el.scrollIntoView({block:'nearest'});return}
  setSheet();
  const panel=$('sheetScroll');
  panel.scrollTop+=el.getBoundingClientRect().top-panel.getBoundingClientRect().top;
}
function endDrag(){
  drag=null;
  document.body.classList.remove('dragging');
  document.body.style.removeProperty('--drag-height');
}
const grip=$('grip');
grip.onpointerdown=e=>{
  if(!sheetLayout.matches||e.button!==0||!e.isPrimary||drag)return;
  grip.onclick=null;
  const target=e.target.closest('button')||grip;
  target.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,y:e.clientY,height:$('panel').offsetHeight,mode:sheetMode()};
};
grip.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dy=e.clientY-drag.y;
  if(!drag.moved&&Math.abs(dy)<8)return;
  drag.moved=true;
  document.body.style.setProperty('--drag-height',drag.height-dy+'px');
  document.body.classList.add('dragging');
};
grip.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {mode,y,moved}=drag,dy=e.clientY-y;
  endDrag();
  if(!moved&&Math.abs(dy)<8)return;
  // A synthetic click can follow pointerup. Do not swallow keyboard activation.
  grip.onclick=event=>{if(event.detail){event.preventDefault();event.stopPropagation()}grip.onclick=null};
  if(Math.abs(dy)<26)return;
  const modes=['map','split','full'];
  closeSuggest();
  setSheet(modes[modes.indexOf(mode)-Math.sign(dy)]||mode);
};
grip.onpointercancel=grip.onlostpointercapture=e=>{if(drag?.id===e.pointerId)endDrag()};
sheetLayout.addEventListener('change',()=>{
  endDrag();
  delete document.body.dataset.sheet;
  if(sheetLayout.matches&&(state.filter||state.more))setSheet('full');
  else sheetLabels();
  resetPanel();syncViewport();
});
function syncViewport(){
  const v=window.visualViewport;
  if(!v)return;
  const active=document.activeElement;
  const keyboard=(sheetLayout.matches||narrowLandscape.matches)&&v.scale===1&&active?.matches('textarea,input:not([type=file])')&&window.innerHeight-v.height>90;
  document.body.classList.toggle('typing',!!keyboard);
  const style=document.body.style;
  if(keyboard){
    style.setProperty('--keyboard',Math.max(0,window.innerHeight-v.height-v.offsetTop)+'px');
    style.setProperty('--visible-height',v.height+'px');
    style.setProperty('--suggest-height',Math.max(80,v.height-164)+'px');
    active.scrollIntoView({block:'nearest'});
  }else for(const key of ['--keyboard','--visible-height','--suggest-height'])style.removeProperty(key);
}
window.visualViewport?.addEventListener('resize',syncViewport);
document.addEventListener('focusout',()=>{if(document.body.classList.contains('typing'))requestAnimationFrame(syncViewport)});
window.addEventListener('hashchange',readUrl);
initMap();shell();changeBase();readUrl();if(!state.selected)homeMap();
function refreshClock(){
  if(document.hidden||!$('popup').hidden)return;
  if(state.autoVac)state.vac=vacation();
  if(state.selected){
    const x=records.find(y=>y.id===state.place);
    if(x?.source===olev&&$('busClock')){const bus=nextBus(transportStops.indexOf(x.b));$('busClock').textContent=bus==null?t('오늘 남은 운행 없음','No more service today'):t('다음 출발 예정 ','Next scheduled ')+hhmm(bus)}
    if(x&&$('detailStatus'))$('detailStatus').innerHTML=status(opening(x,kst(),state.vac,state.override));
    for(const button of $('content').querySelectorAll('[data-act="place"]')){
      const item=records.find(y=>y.id===button.dataset.key);
      if(item&&!item.source)button.querySelector('.desc>span:last-child').innerHTML=status(opening(item,kst(),state.vac,state.override));
    }
    return;
  }
  if(state.view==='route'){
    if(state.mode==='bus'&&$('trip').childElementCount)directions();
    if(state.showStops&&state.breakStart==null){
      if(currentVia){currentVia=null;directions()}
      freeTime();
    }
    return;
  }
  if($('content').contains(document.activeElement))return;
  if(state.view==='today'){
    const y=panelScroll().scrollTop;todayView();panelScroll().scrollTop=y;
  }
  if(['explore','saved'].includes(state.view)){
    const y=panelScroll()?.scrollTop;listView(false);panelScroll().scrollTop=y||0;
  }
}
setInterval(refreshClock,60000);
document.addEventListener('visibilitychange',refreshClock);
function offlineLabel(){
  return navigator.serviceWorker?.controller?t('오프라인 지도 준비 완료','Offline map ready'):
    'serviceWorker' in navigator?t('오프라인 지도 준비 중 · 설치 후 다시 확인하세요.','Offline map pending. Check after install.'):t('이 환경은 오프라인 저장을 지원하지 않습니다.','Offline storage unavailable.');
}
navigator.serviceWorker?.addEventListener('controllerchange',()=>{if($('offline'))$('offline').textContent=offlineLabel()});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').then(reg=>{
  const failed=()=>flash(t('오프라인 저장 실패 · 연결을 확인하세요.','Offline install failed.'));
  function watch(){
    const worker=reg.installing;
    worker?.addEventListener('statechange',()=>{
      if(worker.state==='redundant')failed();
      if(worker.state==='installed'&&navigator.serviceWorker.controller)flash(t('지도 업데이트 준비 완료 · 모든 탭을 닫고 다시 여세요.','Update ready. Reopen all tabs.'));
    });
  }
  watch();reg.addEventListener('updatefound',watch);
}).catch(()=>flash(t('오프라인 저장을 사용할 수 없습니다.','Offline cache unavailable.')));
