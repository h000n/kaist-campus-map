const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\s·/().,]/g,'');
const dist=(a,b)=>{
  const rad=Math.PI/180, x=Math.sin((a[0]-b[0])*rad/2), y=Math.sin((a[1]-b[1])*rad/2);
  return 12742000*Math.asin(Math.min(1,Math.sqrt(x*x+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*y*y)));
};
const distance=m=>m>=1000?(m/1000).toFixed(1)+' km':Math.round(m)+' m';
function groupBy(arr,key){
  const groups=new Map();
  for(const x of arr){
    const k=key(x);
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k).push(x);
  }
  return groups;
}
const aliases={MJ1:'본관 문지본관',MJ4:'식당동 DiningHall',MJ8:'모빌리티홀',MJL:'슈펙스홀 SUPEX',N11:'카마 카이마루 북측식당',W2:'서측 학생회관-1 서학',N12:'학생회관-2 북학',E9:'학술 도서관 학술문화관',N1:'김병호 김삼열 IT융합빌딩',W4:'여울관 나들관',W6:'미르관 나래관',E5:'동맛골',E11:'창학',N13:'태울관',E21:'메디컬센터 클리닉'};
const tasks={매점:'편의점 간식 밤에간식 convenience store',인쇄:'복사 프린터 출력 과제출력 print',식당:'학식 점심 저녁 밥 식사 restaurant',카페:'커피 coffee cafe',베이커리:'패스트푸드 빵',생활관:'기숙사'};
// Match a single wing or a room such as L602 without treating letters in words as codes.
const wingNames=new Map();
for(const code of Object.values(munjiWings)){
  const b=buildings[code];
  for(const label of [b.number,b.ko,b.en,b.wing+b.ko,b.wing+'동'+b.ko,b.wing+b.en,b.ko+b.wing])
    wingNames.set(norm(label),code);
}
function munjiWingFor(input){
  const s=norm(input).replace(/^(?:문지(?:캠퍼스|캠)?|munji(?:campus)?)/,'');
  const match=s.match(/^([alrf])(?:동|wing)?-?(?:(\d{3,4}[a-z]?)(?:호실|호|실)?)?$/);
  if(match)return {code:munjiWings[match[1].toUpperCase()],room:match[2]?.toUpperCase()};
  const code=wingNames.get(s);
  if(code)return {code};
}
function prepare(x){
  const b=buildings[x.b],c=campuses[b.campus];
  x.campus=b.campus;
  x.words=norm([b.campus==='munji'?'문지캠'+b.ko:'',b.wing?b.wing+'동 '+b.wing+b.ko:'',x.ko,x.en,x.b,x.type,types[x.type][1],b.ko,b.en,aliases[x.b],x.location,c.ko+'캠퍼스',c.en,x.tag,x.note,tasks[x.type],
    x.ko.includes('ATM')?'현금 현금인출기 현금인출':'',x.ko.includes('세탁')||x.ko.includes('빨래')?'세탁 빨래방':'',
    /미용실|이발소/.test(x.ko)?'머리자르기 커트':'',x.ko==='우체국'?'우편 택배보내기':'',x.ko==='자전거 매장'?'자전거고장 자전거수리':''].join(' '));
}
records.forEach(prepare);
const directory=groupBy(records,x=>x.b);
function matches(x,q){
  const s=norm(q);
  if(!s)return true;
  if(Object.hasOwn(buildings,s.toUpperCase()))return x.b===s.toUpperCase();
  const wing=munjiWingFor(q);
  if(wing)return x.b===wing.code;
  return x.words.includes(s)||q.trim().split(/\s+/).every(t=>x.words.includes(norm(t)));
}
function multi(list,selected){
  const groups=groupBy(list,x=>x.b);
  return list.filter(x=>selected.every(t=>groups.get(x.b).some(y=>t==='ATM'?y.ko.includes('ATM'):y.type===t)));
}
const clock=s=>Number(s.slice(0,2))*60+Number(s.slice(-2));
const hhmm=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const kst=()=>new Date(Date.now()+9*3600000);
const holidays='0717 0101 0301 0505 0606 0815 1003 1009 1225 20260216 20260217 20260218 20260302 20260524 20260525 20260603 20260817 20260924 20260925 20260926 20261005 20270206 20270207 20270208 20270209 20270513 20270816 20270914 20270915 20270916 20271004 20271011 20271227'.split(' ');
function vacation(date=kst()){
  const d=date.toISOString().slice(0,10);
  if(d.startsWith('2026'))return d<'2026-03-02'||d>'2026-06-19'&&d<'2026-08-31'||d>'2026-12-18';
  return [0,1,6,7].includes(date.getUTCMonth())||date.getUTCMonth()===11&&date.getUTCDate()>=19;
}
function dayKey(date){
  const d=date.toISOString().slice(0,10).replaceAll('-','');
  return holidays.includes(d)||holidays.includes(d.slice(4))?'holiday':['sun','weekday','weekday','weekday','weekday','weekday','sat'][date.getUTCDay()];
}
function range(s){
  let [a,b]=s.split('-').map(clock);
  return [a,b<=a?b+1440:b];
}
function opening(x,date=kst(),vac=false,override=''){
  const schedule=x.schedule;
  if(!schedule||x.check)return {state:'unknown'};
  const time=date.getUTCHours()*60+date.getUTCMinutes(), spans=[];
  let unknown=false,staffed=false;
  for(const off of [-1,0,1]){
    const key=(!off&&override)||dayKey(new Date(+date+off*86400000));
    const slots=(vac&&schedule.vac?.[key]!==undefined)?schedule.vac[key]:schedule[key];
    if(!off&&slots==null)unknown=true;
    if(!slots)continue;
    for(const slot of slots.split(' '))spans.push(range(slot).map(v=>v+off*1440));
    if(x.staff&&!(x.b==='MJF'&&['sun','holiday'].includes(key))){
      const [a,b]=range(x.staff);
      if(time>=a+off*1440&&time<b+off*1440)staffed=true;
    }
  }
  let end=0,next;
  for(const [a,b] of spans){
    if(a<=time&&time<b||end&&a<=end)end=Math.max(end,b);
    else if(a>time&&a<1440)next??=a;
  }
  if(end){
    const key=override||dayKey(date),cut=x.order?.[key];
    const orderEnd=x.order?.before?end-x.order.before:cut&&clock(cut)<=end?clock(cut):null;
    return {orderEnd,orderClosed:orderEnd!=null&&time>=orderEnd,state:end-time<=30?'soon':'open',end,remaining:end-time,unmanned:x.type==='매점'&&!staffed};
  }
  if(unknown)return {state:'unknown'};
  return {state:next&&spans.some(([a])=>a>=0&&a<time)?'break':'closed',next};
}
function queryIntent(raw){
  const q=raw.trim();
  const when=/24\s*(시간|h)/i.test(q)?'all':/지금|문\s*연|영업\s*중|open now/i.test(q)?'open':/밤|야간|심야|늦게/.test(q)?'night':'';
  const purposes=[['인쇄',/프린트|인쇄|출력|복사/],['카페',/커피|카페|coffee/i],['식당',/식당|학식|밥 먹/],['매점',/편의점|매점/],['학업',/공부|자습|열람실/]];
  const cats=purposes.filter(([,r])=>r.test(q)).map(([k])=>k);
  const rain=/비 안 맞|우천|지붕/.test(q);
  const amenities=/콘센트|조용한|좌석|혼잡/.test(q);
  const simple=['카페','식당','인쇄','매점','편의점','공부할 곳','커피','학식','프린트','coffee'].includes(q.toLowerCase());
  const natural=simple||rain||amenities||!!when||/다음 수업|공강|하고 |마실 곳/.test(q);
  const hour=q.match(/(?:밤\s*)?(\d{1,2})\s*시\s*이후/);
  const hour24=hour?(+hour[1]+(/밤/.test(q)&&+hour[1]<12?12:0)):null;
  const code=q.match(/\b[WNE]\d+(?:-\d+)?\b/i)?.[0];
  const rest=q.replace(/24\s*(시간|h)|지금|문\s*연|영업\s*중|open now|밤\s*|\d+\s*시\s*이후|야간|심야|늦게/gi,'').trim();
  const text=natural&&cats.length?(code||''):when||hour?rest:amenities?'':q;
  return {when:hour?'night':when,cats:natural?cats:[],text,rain,amenities,hour24};
}
function filtered(list,{q='',cats=[],and=false,when='',vac=false,fav=null,user=null,radius=0,date=kst(),override=''}){
  const results=[],intent=queryIntent(q);
  let skipped=0,unknown=0;
  const wing=munjiWingFor(intent.text);
  if(wing)intent.text=wing.code;
  const exact=wing?[]:list.filter(x=>[norm(x.ko),norm(x.en)].includes(norm(q)));
  if(exact.length&&!intent.cats.length)list=exact;
  if(intent.cats.length){cats=[...new Set([...cats,...intent.cats])];and=cats.length>1}
  when=when||intent.when;
  q=intent.text;
  for(const item of list){
    if(fav&&!fav.includes(item.id)||!matches(item,q))continue;
    if(cats.length&&!cats.includes(item.type)&&!(cats.includes('ATM')&&item.ko.includes('ATM')))continue;
    const info=opening(item,date,vac,override);
    const schedule=item.check?null:vac&&item.schedule?{...item.schedule,...item.schedule.vac}:item.schedule;
    const today=schedule?.[override||dayKey(date)];
    const point=buildings[item.b].point;
    const meters=user&&point?dist(user,point):null;
    if(!point)skipped++;
    if(user&&radius&&(meters==null||meters>radius))continue;
    if(when&&info.state==='unknown'&&(!schedule||['open','later','auto','all','night'].includes(when)))unknown++;
    if(when&&!({open:info.remaining>0&&!info.orderClosed,later:info.remaining>30&&(info.orderEnd==null||info.orderEnd>date.getUTCHours()*60+date.getUTCMinutes()+30),all:today==='0000-2400',weekend:schedule?.sat||schedule?.sun,
      vacation:schedule?.vac?.weekday??schedule?.weekday,night:today?.split(' ').some(s=>range(s)[1]>(intent.hour24??21)*60),auto:info.unmanned})[when])continue;
    results.push({...item,info,meters});
  }
  if(user)results.sort((a,b)=>(a.meters??Infinity)-(b.meters??Infinity));
  else results.sort((a,b)=>Number(norm(b.ko)===norm(q))-Number(norm(a.ko)===norm(q))||Object.keys(types).indexOf(a.type)-Object.keys(types).indexOf(b.type));
  return {items:and?multi(results,cats):results,skipped,unknown,intent};
}
function placeCandidates(text,campus){
  const s=norm(text.replace(/\d{1,2}[:：]\d\d/g,'').replace(/[~–—]/g,''));
  if(!campus&&/^(문지|munji)/.test(s))campus='munji';
  const codes=Object.keys(buildings).filter(k=>!campus||buildings[k].campus===campus);
  if(!s)return [];
  const chosen=text.match(/^\s*\[([A-Z0-9-]+)\]/i)?.[1].toUpperCase();
  if(codes.includes(chosen))return [chosen];
  const wing=munjiWingFor(s);
  if(wing&&codes.includes(wing.code))return [wing.code];
  const roomCode=text.match(/\b([ENW]\d+(?:-\d)?)-(\d{3,4})\b/i)?.[1].toUpperCase();
  if(codes.includes(roomCode))return [roomCode];
  const exact=codes.filter(k=>k===s.toUpperCase()||new RegExp('(?:^|[^A-Z0-9-])'+k+'(?![A-Z0-9-])','i').test(text));
  if(exact.length)return exact;
  let best=0;
  const result=new Set();
  for(const k of codes){
    const names=[buildings[k].ko,buildings[k].en,...(aliases[k]?.split(' ')||[])];
    for(const x of directory.get(k)||[])names.push(x.ko,x.en);
    for(const value of names){
      const n=norm(value);
      if(!n||n.length<best||!s.includes(n))continue;
      if(n.length>best){result.clear();best=n.length}
      result.add(k);
    }
  }
  if(!result.size&&s.length>=2)for(const x of records)if(codes.includes(x.b)&&[x.ko,x.en].some(n=>norm(n).startsWith(s)))result.add(x.b);
  return [...result];
}
function parsePlan(input,campus){
  const rows=[];
  for(const line of input.split(/\r?\n/).filter(s=>s.trim())){
    const fields=Array.from(line.matchAll(/(?<!\d)(\d{1,2})\s*[:：]\s*(\d+)(?!\d)/g));
    const invalid=fields.some(m=>+m[1]>23||+m[2]>=60||m[2].length!==2);
    const times=fields.map(m=>+m[1]*60+ +m[2]);
    const error=invalid||times.length>2?'time':times.length===2&&times[1]<times[0]?'reverse':'';
    const room=munjiWingFor(line.replace(/\d{1,2}[:：]\d\d/g,'').replace(/[~–—]/g,''))?.room||line.match(/(?:[ENW]\d+(?:-\d)?[-\s(]+)(\d{3,4}[A-Z]?)(?:호|실|\b)/i)?.[1]||'';
    const choices=placeCandidates(line,campus);
    const code=choices.length===1?choices[0]:undefined;
    rows.push({line,code,choices,room,error,start:times[0],end:times[1]});
  }
  return rows;
}

function splitWeek(input){
  const days=Array.from({length:8},()=>[]);
  let current=0,columns=null;
  const day=s=>{
    const m=s.trim().match(/^(?:\[)?(월|화|수|목|금|토|일|mon|tue|wed|thu|fri|sat|sun)(?:요일)?(?:\])?(?=\s|,|:|$)/i);
    return m?{day:1+['월','화','수','목','금','토','일','mon','tue','wed','thu','fri','sat','sun'].indexOf(m[1].toLowerCase())%7,len:m[0].length}:null;
  };
  for(let line of input.split(/\r?\n/)){
    if(!line.trim())continue;
    const cells=line.split(/[\t,]/).map(v=>v.trim().replace(/^"|"$/g,''));
    if(cells.filter(s=>day(s)).length>=2){
      columns=cells.map(s=>day(s)?.day);continue;
    }
    if(columns&&cells.length>1){
      const time=cells[0];
      for(let i=1;i<cells.length;i++)if(columns[i]&&cells[i])days[columns[i]].push(time+' '+cells[i]);
      continue;
    }
    line=line.trim();
    const prefix=day(line);
    if(prefix){
      current=prefix.day;line=line.slice(prefix.len).replace(/^[,\s:]+/,'');
    }
    if(line)days[current].push(line);
  }
  return days;
}
function departureDate(start,day,now=kst()){
  if(start==null)return now;
  const result=new Date(+now);
  if(day)result.setUTCDate(result.getUTCDate()+((day-(result.getUTCDay()||7)+7)%7));
  result.setUTCHours(0,start,0,0);
  return result;
}
function stopOptions({from,to,user,task,mode,duration,buffer=0,vac,override},date=kst()){
  const now=date.getUTCHours()*60+date.getUTCMinutes();
  const values=[];
  if(!Number.isInteger(duration)||duration<1||duration>720||mode==='bus')return values;
  for(const x of records.filter(x=>x.type===task&&!x.reservation&&x.schedule)){
    const first=between(from,x.b,mode,user),second=between(x.b,to,mode,user);
    if(!first||!second||first.uncertain||second.uncertain)continue;
    const arrival=now+first.minutes;
    const info=opening(x,new Date(+date+first.minutes*60000),vac,arrival<1440?override:'');
    if(!info.remaining||info.orderClosed)continue;
    const leave=Math.min(arrival+info.remaining,now+duration-buffer-second.minutes);
    const stay=leave-arrival;
    if(stay>=10)values.push({x,first,second,stay,arrival,leave,order:info.orderEnd,margin:now+duration-leave-second.minutes});
  }
  return values.sort((a,b)=>b.stay-a.stay);
}
