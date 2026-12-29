// Daily and weekly itinerary views. Keep the original text until the user applies an edit.
const weekdayNames=['','월','화','수','목','금','토','일'];
const dayName=d=>t(weekdayNames[d]||'단일 일정',['Single day','Mon','Tue','Wed','Thu','Fri','Sat','Sun'][d]);
const todayIndex=()=>kst().getUTCDay()||7;
const bufferSelect=()=>select('buffer',t('도착 여유','Arrive early'),[0,3,5,10,15].map(m=>[m,m+t('분',' min')]),state.buffer);
function planDays(){
  const days=splitWeek(state.plan);
  const available=days.map((lines,i)=>lines.length?i:-1).filter(i=>i>=0);
  if(!available.includes(state.day))state.day=available.includes(todayIndex())?todayIndex():available[0]||0;
  return {days,available,rows:parsePlan(days[state.day].slice(0,25).join('\n'))};
}
function replaceDay(lines){
  const {days}=planDays();
  days[state.day]=lines;
  previewPlan(days.flatMap((rows,d)=>rows.map(s=>(d?weekdayNames[d]+' ':'')+s)).join('\n'));
}
function previewPlan(text){
  if(!previousPlan&&state.plan.trim()&&state.plan!==text)previousPlan=state.plan;
  state.plan=text;planResult=true;switchTab('plan');
}
function planForm(){
  const {available}=planDays();
  $('content').innerHTML='<div class="panel"><div class="line"><h1>'+t('나의 일정','My schedule')+'</h1>'+
    ib('erasePlan',t('일정 비우기','Clear draft'),'trash-2')+'</div>'+
    '<p>'+t('한 줄에 한 장소를 입력하세요. 요일을 붙이면 주간 일정으로 나뉩니다.','One visit per line. Prefix with a weekday to group by day.')+'</p>'+
    (previousPlan?btn('restorePlan',t('기존 일정 복원','Restore my plan'),'undo-2','','chip'):'')+
    '<textarea aria-label="'+t('나의 일정','Schedule')+'" maxlength="50000" id="schedule" rows="5" placeholder="월 09:00–10:15 E11-101&#10;월 10:30–12:00 E6&#10;화 13:00 E9">'+esc(state.plan)+'</textarea>'+
    '<div class="actions">'+btn('example',t('예시','Example'),'list')+
    '<label class="file">'+icon('paperclip')+t('파일','File')+'<input id="upload" type="file" accept=".txt,.csv,.pdf,.docx,.hwpx,.xlsx,.jpg,.jpeg,.png"></label>'+
    btn('run',t('동선 보기','Plan'),'route','','primary')+'</div>'+
    '<div id="fileState" role="status"></div>'+
    '<details><summary>'+t('파일 형식 및 개인정보','File formats & privacy')+'</summary><small>'+
    t('TXT, CSV, DOCX, HWPX, XLSX, PDF(첫 12쪽), JPG·PNG. 12 MiB, 5만 자, 하루 24곳까지. 표는 첫 열에 시간, 첫 행에 월~일을 두세요. 기기에서 읽으며 이미지 인식은 외부 OCR 도구와 언어 파일을 내려받습니다.','TXT, CSV, DOCX, HWPX, XLSX, PDF (first 12 pages), JPG or PNG. Up to 12 MiB, 50k characters, 24 visits/day. Use times in column one and Mon–Sun in row one. Local processing. Image OCR downloads external tools.')+'</small></details>'+
    '<div class="actions">'+btn('savePlan',t('이 기기에 저장','Save on device'),'save')+
    (storage.get('plan','')?btn('loadPlan',t('불러오기','Load'),'folder-open')+btn('forgetPlan',t('저장본 삭제','Delete copy'),'trash-2'):'')+'</div>'+
    '<div class="form">'+bufferSelect()+select('planMode',t('이동 방식','Travel'),travelModes().slice(0,4),state.planMode)+'</div>'+
    '<div id="days" class="actions">'+available.map(i=>btn('day',dayName(i),'',i,'chip',i===state.day)).join('')+'</div>'+
    '<div id="steps" aria-live="polite"></div></div>';
  showMap([]);if(planResult)runPlan();
}
function runPlan(){
  const {rows,available,days}=planDays();
  planResult=true;
  if(!rows.length||rows.length>24){
    showMap([]);$('steps').textContent=t('하루에 1~24곳을 입력하세요.','Enter 1–24 places per day.');return;
  }
  const legs=planLegs(rows,state.planMode,state.buffer);
  const known=legs.filter(s=>s.leg&&!s.leg.uncertain&&!s.indoor);
  const sum=segments=>distance(segments.reduce((n,s)=>n+s.leg.meters,0))+' · '+segments.reduce((n,s)=>n+s.leg.minutes,0)+t('분',' min');
  const weekly=available.length>1?days.filter(a=>a.length<=24).flatMap(a=>planLegs(parsePlan(a.join('\n')),state.planMode)).filter(s=>s.leg&&!s.leg.uncertain&&!s.indoor):[];
  $('steps').innerHTML=(weekly.length?'<small>'+t('주간 합계 · 확인된 구간 ','Week · mapped legs ')+sum(weekly)+'</small>':'')+
    (legs.length?'<h3>'+known.length+'/'+legs.length+t('구간 계산',' legs mapped')+(known.length?' · '+sum(known):'')+'</h3>':'')+
    '<div class="actions">'+btn('editRows',t('인식 결과 수정','Review stops'),'pencil')+btn('sortRows',t('시간순 미리보기','Preview order'),'arrow-down-up')+'</div>'+
    rows.map((r,i)=>{
      const s=legs[i];
      const warn=msg=>'<p class="warn">'+msg+'</p>';
      return '<div class="step"><strong>'+(i+1)+'. '+esc(r.line)+'</strong>'+
       (r.code?btn('building',titleOf(r.code)+(r.room?' · '+r.room+t('호',' room'):''),'map-pin',r.code,'groupTitle'):r.choices.length?
         warn(t('방문할 건물을 선택하세요','Choose the building'))+r.choices.map(code=>btn('resolve',titleOf(code),'map-pin',i+','+code,'chip')).join(''):
         warn(t('장소를 확인하세요','Check location')))+
       (r.error?warn(t('시각 형식 또는 시작·종료 순서를 확인하세요','Check time format and order')):r.start!=null&&r.end==null?'<small>'+t('종료 미상 · 다음 이동 여유 미계산','End unknown · no time margin')+'</small>':'')+
       (s?(!r.code||!rows[i+1].code?warn(t('이 구간은 장소 확인 필요','Missing endpoint')):s.indoor?warn(t('건물 내 이동시간 미확인','Indoor travel unknown')):showLeg(s.leg))+
         (s.conflict?warn(rows[i+1].start<r.start?t('일정 순서가 뒤바뀌었습니다','Out of order'):t('다음 일정과 겹칩니다','Overlapping visits')):
          s.short?warn(t('이동 시간 부족 · ','Short by ')+(s.leg.minutes+state.buffer-s.gap)+t('분 부족',' min')):
          s.gap!=null&&s.leg&&!s.leg.uncertain&&!s.indoor?'<small>'+t('도착 여유 ','Arrival margin ')+(s.gap-s.leg.minutes)+t('분',' min')+'</small>':'')+
         (s.gap>=10&&s.leg&&!s.leg.uncertain&&!s.indoor?btn('gapRoute',t('이 공강에 들를 곳','Plan this break'),'coffee',i,'chip'):''):'')+'</div>';
    }).join('')+warning();
  showPath(rows.map(r=>pointOf(r.code)),legs.map(x=>x.leg));
}
function reviewRows(sort){
  const {rows}=planDays();
  if(sort)rows.sort((a,b)=>(a.start??Infinity)-(b.start??Infinity));
  popup(sort?t('시간순 미리보기','Preview order'):t('인식 결과 수정','Review stops'),
    '<p>'+dayName(state.day)+t(' · 시간과 장소를 한 줄씩 확인하세요.',' · Check times and places.')+'</p>'+
    rows.map((r,i)=>'<label class="editRow">'+(i+1)+'<input type="text" value="'+esc(r.line)+'"></label>').join('')+
    btn('applyRows',t('이 요일에 적용','Apply to day'),'check','','primary'));
}
let fileJob=0,importDraft='';
async function importPlan(input){
  const file=input.files[0];if(!file)return;
  const job=++fileJob,area=$('fileState');
  area.innerHTML=t('기기에서 읽는 중…','Reading…')+btn('cancelFile',t('취소','Cancel'),'x');
  input.value='';
  try{
    const text=await readSchedule(file,()=>job!==fileJob||!area.isConnected);
    if(job!==fileJob||!area.isConnected)return;
    importDraft=text;
    area.innerHTML='<p>'+t('읽은 내용을 확인하고 적용하세요.','Check before applying.')+'</p><textarea id="draft" maxlength="50000" aria-label="'+t('파일 미리보기','File preview')+'">'+esc(text)+'</textarea>'+
      btn('applyFile',t('적용','Apply'),'check','','primary')+btn('cancelFile',t('취소','Cancel'),'x');
  }catch(e){
    if(job===fileJob&&area.isConnected)area.textContent=t('읽기 실패 · ','Read failed · ')+
      (/large|exceeds/i.test(e.message)?t('파일 크기 초과','File too large'):t('형식·텍스트를 확인하거나 내용을 직접 붙여 넣으세요.','Check file type or paste text instead.'));
  }
}
