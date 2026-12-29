// Shared components for Today, comparisons, route summaries and stop suggestions.
const travelModes=()=>[['walk',t('도보','Walk')],['bike',t('자전거 · 보행로 끌기','Cycle · walk on paths')],['steps',t('표시된 계단 제외','Skip known steps')],['rain',t('지붕 있는 길 우선','Prefer covered')],['bus',t('셔틀 연계','Shuttle')]];
const isMapped=l=>l&&!l.uncertain;
const compareButton=x=>ib('compare',nameOf(x)+' '+t('비교','Compare'),'columns-2',x.id,'compare'+(state.compare.includes(x.id)?' on':''));
function comparison(){
  const items=state.compare.map(id=>records.find(x=>x.id===id)).filter(Boolean);
  if(!items.length)return;
  const start=state.compareStart??(state.from|| (state.user?'gps':''));
  const now=kst();
  const head='<tr><th>'+t('시설','Place')+'</th>'+items.map(x=>'<th>'+btn('place',nameOf(x),'',x.id)+'<br>'+esc(buildings[x.b].campus==='munji'?titleOf(x.b):x.b)+ib('compare',t('제외','Remove'),'x',x.id)+'</th>').join('')+'</tr>';
  const row=(title,values)=>'<tr><th>'+title+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
  const unknown=t('미확인','Unknown');
  const info=items.map(x=>opening(x,now,state.vac,state.override));
  const next=nextClass(now);
  const nextMargin=x=>{
    if(!next)return unknown;
    const first=between(start,x.b,'walk',state.user),second=between(x.b,next.code);
    if(!isMapped(first)||!isMapped(second))return unknown;
    const spare=next.start-now.getUTCHours()*60-now.getUTCMinutes()-first.minutes-second.minutes-state.buffer;
    return spare<0?t('시간 부족','Not enough time'):spare+t('분',' min');
  };
  const note=k=>items.map(x=>esc(state.notes[x.id]?.[k]||unknown));
  popup(t('시설 비교','Compare'),'<p>'+t('최대 3곳 · 상세에서 내 메모를 추가할 수 있어요.','Up to three. Add personal notes in details.')+'</p>'+
    select('compareStart',t('도보 출발','Walk from'),[['',t('선택','Select')],...(state.user?[['gps',t('내 위치','GPS')]]:[]),...Object.keys(buildings).sort().map(k=>[k,titleOf(k)])],start)+
    '<div class="matrix"><table>'+head+
    row(t('도보','Walk'),items.map(x=>{
      const l=between(start,x.b,'walk',state.user);
      return isMapped(l)?l.minutes+t('분',' min'):unknown;
    }))+(next?row(t('다음 수업까지 체류 여유','Spare time before class'),items.map(nextMargin)):'')+
    row(t('현재','Now'),info.map(status))+
    row(t('주문 마감','Last order'),info.map(v=>v.orderEnd!=null?hhmm(v.orderEnd):unknown))+
    row(t('위치','Location'),items.map(x=>esc(locationText(x)||unknown)))+
    row(t('서비스','Services'),items.map(x=>esc(features[x.ko]?.[t(0,1)]||x.tag||cat(x.type))))+
    row(t('콘센트¹','Power¹'),note('power'))+row(t('좌석·소음¹','Seats¹'),note('seats'))+
    row(t('메모¹','Notes¹'),note('memo'))+row(t('확인일','Reviewed'),items.map(x=>x.reviewed||unknown))+'</table></div><small>¹ '+t('이 기기에 저장한 내 기록','Personal notes on this device')+'</small><div class="actions">'+btn('close',t('더 선택하기','Add more'),'plus')+btn('clearCompare',t('비교 비우기','Clear'),'trash-2')+'</div>');
  $('popup').classList.add('wide');
}
function notesForm(x){
  const values=state.notes[x.id]||{};
  return '<details class="notes"><summary>'+t('내 시설 메모','My place notes')+'</summary><small>'+t('현재 기기에만 저장합니다.','Stored on this device.')+'</small>'+
    [['power',t('콘센트','Power outlets')],['seats',t('좌석·소음','Seating & noise')],['memo',t('가격·서비스 등','Prices & more')]].map(([k,label])=>'<label>'+label+'<input type="text" maxlength="90" id="'+k+'" value="'+esc(values[k])+'"></label>').join('')+
    btn('note',t('메모 저장','Save notes'),'save',x.id)+'</details>';
}
function nextClass(date=kst()){
  const days=splitWeek(state.plan),rows=parsePlan((days[date.getUTCDay()||7].length?days[date.getUTCDay()||7]:days[0]).slice(0,24).join('\n'));
  const now=date.getUTCHours()*60+date.getUTCMinutes();
  return rows.filter(r=>r.code&&!r.error&&r.start>=now).sort((a,b)=>a.start-b.start)[0];
}
function todayView(){
  const now=kst(),r=nextClass(now),at=now.getUTCHours()*60+now.getUTCMinutes();
  const scope=records.filter(x=>state.campus==='all'||state.campus===x.campus);
  const open=filtered(scope,{date:now,vac:state.vac,override:state.override,when:'open',user:state.user}).items;
  const soon=records.filter(x=>state.fav.includes(x.id)&&opening(x,now,state.vac,state.override).state==='soon');
  const l=r&&between(state.user?'gps':state.from,r.code,state.planMode,state.user);
  const i=Math.max(0,transportStops.indexOf(state.from)),bus=nextBus(i,now);
  const html='<div class="panel"><div class="line"><h1>'+t('오늘의 캠퍼스','Today')+'</h1><small>'+hhmm(at)+' KST</small></div>'+
    '<section class="todayHero"><small>'+t('다음 일정','Next visit')+'</small>'+
    (r?'<h2>'+hhmm(r.start)+' · '+esc(titleOf(r.code))+'</h2><p>'+t('시작까지 ','Starts in ')+(r.start-at)+t('분',' min')+
      (isMapped(l)?' · '+esc(titleOf(state.user?'gps':state.from))+t('에서 약 ',' · ~')+l.minutes+t('분',' min'):'')+'</p>'+
      btn('nextRoute',t('이동 및 공강 계획','Plan trip'),'route',r.code,'primary'):
      '<p>'+t('남은 일정이 없습니다.','No upcoming visits.')+'</p>'+btn('tab',t('일정 입력','Add schedule'),'calendar-days','plan'))+'</section>'+
    (soon.length?'<h3>'+t('저장한 곳 · 마감 임박','Saved · closing soon')+'</h3>'+soon.map(x=>card(x)).join(''):'')+
    '<h3>'+t('교내 셔틀 · 평일 예정','OLEV · weekdays')+'</h3><p>'+esc(t(busLabels[i],titleOf(transportStops[i])))+' · '+(bus!=null?hhmm(bus):t('오늘 남은 운행 없음','No more today'))+'</p>'+
    link(olev,t('정류장별 시간표','Stop timetable'))+
    '<h3>'+t('식단과 운영 공지','Menus & notices')+'</h3><div class="actions">'+scope.filter(x=>x.menu&&!x.id.startsWith('food-')).map(x=>link(official(x),nameOf(x))).join('')+'</div>'+
    '<h3>'+t('지금 이용 가능 · ','Open now · ')+open.length+'</h3>'+open.slice(0,8).map(x=>card(x)).join('')+
    btn('todayOpen',t('모두 보기','View all'),'arrow-right')+'</div>';
  $('content').innerHTML=html;showMap(open,'',true);
}
function showLeg(leg){
  if(!leg)return '<p>'+t('연결된 길이 없습니다. 외부 길찾기를 이용하세요.','No connected route. Use external directions.')+'</p>';
  if(leg.uncertain)return '<p class="warn">'+t('대표 좌표 동일 · 이동시간 미확인','Shared coordinates · travel time unknown')+'</p>';
  const note=[];
  if(leg.doors?.some(Boolean))note.push(t('출입구 기준','Mapped entrance'));
  if(leg.meters>0&&(!leg.doors?.every(Boolean)||leg.gap>30))note.push(t('일부 위치 추정','Approximate endpoint'));
  if(!leg.meters)note.push(t('실내 이동 제외','Indoor travel excluded'));
  if(leg.gap>1)note.push(t('직선 연결 ','Connector ')+distance(leg.gap));
  if(leg.stairs>0)note.push(t('계단 ','Steps ')+distance(leg.stairs));
  if(leg.covered>0||state.mode==='rain'||state.planMode==='rain')note.push(t('지붕 확인 ','Covered ')+Math.round(100*leg.covered/(leg.meters||1))+'%');
  if(leg.pushed>0)note.push(t('끌기 ','Dismount ')+distance(leg.pushed));
  return '<p class="summary">'+distance(leg.meters)+' · '+t('약 ','~')+leg.minutes+t('분',' min')+'<small>'+note.join(' · ')+'</small></p>';
}
function freeTime(){
  state.duration=Number($('duration').value);
  state.showStops=true;
  if([state.from,state.to].includes('gps')&&Date.now()-state.gpsTime>120000){$('stops').textContent=t('내 위치를 갱신하세요.','Refresh GPS.');return}
  const box=$('stops');
  if(!Number.isInteger(state.duration)||state.duration<1||state.duration>720){
    box.textContent=t('1~720분 사이의 정수를 입력하세요.','Enter an integer from 1 to 720.');return;
  }
  if(!pointOf(state.from)||!pointOf(state.to)){
    box.textContent=t('출발지와 다음 목적지를 지정하세요. 내 위치는 경로 보기로 갱신하세요.','Set both endpoints. Find route to refresh GPS.');return;
  }
  if(state.mode==='bus'){
    box.textContent=t('공강 추천은 도보·자전거 이동 방식을 선택하세요.','Select a walking or cycling mode for stops.');return;
  }
  const now=departureDate(state.breakStart,state.breakDay),at=now.getUTCHours()*60+now.getUTCMinutes();
  state.stops=stopOptions({...state,vac:state.autoVac?vacation(now):state.vac},now);
  box.innerHTML='<small>'+now.toISOString().slice(5,10)+' · '+hhmm(at)+t(' 출발 · 도착 및 주문 가능 시간 기준',' departure · hours checked on arrival')+'</small>'+
    (state.stops.map(({x,arrival,leave,stay,order,first,second,margin},i)=>
      '<section class="stop">'+card(x)+'<strong>'+hhmm(arrival)+t(' 도착 → ',' arrive → ')+hhmm(leave)+t('까지 출발',' leave by')+'</strong>'+
      '<small>'+t('이동 ','Travel ')+first.minutes+' + '+second.minutes+t('분 · 최대 ',' min · stay ')+stay+t('분 체류 · 여유 ',' min · spare ')+margin+t('분',' min')+(order!=null?' · '+t('주문 ','Order by ')+hhmm(order):'')+'</small>'+
      btn('via',t('경유 경로','Preview via stop'),'route',i,'chip')+'</section>').join('')||
    '<p>'+t('확인된 시간표와 이동 조건에 맞는 곳이 없습니다.','No verified stops fit.')+'</p>');
}
