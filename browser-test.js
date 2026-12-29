// Synthetic, in-memory fixtures. Test only the local application. No user files.
function fixture(path,xml,ext){
  return new File([fflate.zipSync({[path]:fflate.strToU8(xml)})],'sample.'+ext);
}
function samplePdf(){
  const content='BT /F1 12 Tf 20 200 Td (10:00 E11) Tj 0 -20 Td (11:00 E9) Tj ET';
  const bodies=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream'];
  let pdf='%PDF-1.4\n',index='xref\n0 6\n0000000000 65535 f \n';
  bodies.forEach((body,i)=>{
    index+=String(pdf.length).padStart(10,'0')+' 00000 n \n';
    pdf+=(i+1)+' 0 obj\n'+body+'\nendobj\n';
  });
  return new File([pdf+index+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF'],'sample.pdf');
}
window.addEventListener('load',async()=>{
  let count=0,failed=0;
  async function check(name,test){
    count++;
    const li=document.createElement('li');
    document.querySelector('ol').append(li);
    try{
      if(!await test())throw Error('결과 불일치');
      li.textContent='통과 · '+name;
    }catch(e){failed++;li.textContent='실패 · '+name+' · '+e.message}
  }
  await check('XLSX 첫 칸과 중간 빈 열 유지',async()=>{
    const xml='<worksheet><row><c r="B1"><t>월</t></c><c r="C1"><t>화</t></c><c r="D1"><t>수</t></c></row><row><c r="A2"><v>0.375</v></c><c r="B2"><t>E11</t></c><c r="D2"><t>E9</t></c></row></worksheet>';
    const days=splitWeek(await readSchedule(fixture('xl/worksheets/sheet1.xml',xml,'xlsx')));
    return days[1][0]==='09:00 E11'&&!days[2].length&&days[3][0]==='09:00 E9';
  });
  for(const [name,path] of [['docx','word/document.xml'],['hwpx','Contents/section0.xml']]){
    await check(name+' 시간·장소 표',async()=>{
      const xml='<doc xmlns:w="urn:test"><w:tr><w:tc><w:p><w:t>09:15</w:t></w:p></w:tc><w:tc><w:p><w:t>E11-101</w:t></w:p></w:tc></w:tr></doc>';
      const rows=parsePlan(await readSchedule(fixture(path,xml,name)));
      return rows.length===1&&rows[0].start===555&&rows[0].room==='101';
    });
  }
  await check('텍스트 PDF',async()=>{
    const rows=parsePlan(await readSchedule(samplePdf()));
    return rows.length===2&&rows[0].code==='E11'&&rows[1].start===660;
  });
  const app=document.querySelector('iframe').contentDocument;
  const el=id=>app.getElementById(id);
  const click=(action,key)=>app.querySelector('[data-act="'+action+'"]'+(key?'[data-key="'+key+'"]':'')).click();
  function fill(id,value){
    el(id).value=value;el(id).dispatchEvent(new Event('input',{bubbles:true}));
  }
  await check('키보드 대화상자 포커스 복귀',()=>{
    const button=app.querySelector('[data-act="settings"]');
    button.focus();button.click();
    if(app.activeElement.dataset.act!=='close')return false;
    app.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    return app.activeElement===button;
  });
  await check('세 번째 행 미인식 시 앞 구간 보존',()=>{
    click('tab','plan');fill('schedule','09:00-10:00 E11\n10:01 E9\n12:00 ???');click('run');
    return el('steps').textContent.includes('1/2')&&el('steps').textContent.includes('E9');
  });
  await check('탐색 초기화 후 일정 보존',()=>{
    click('tab','explore');click('reset');click('tab','plan');
    return el('schedule').value.includes('E11');
  });
  await check('공강 변경 즉시 이전 추천 제거',()=>{
    fill('schedule','월 09:00-12:00 E9\n월 12:35 E6');click('run');click('gapRoute');
    if(!el('stops').textContent)return false;
    fill('duration','5');return !el('stops').textContent;
  });
  const frame=document.querySelector('iframe'),win=frame.contentWindow;
  const rect=id=>el(id).getBoundingClientRect();
  const visible=id=>el(id).getClientRects().length>0&&win.getComputedStyle(el(id)).visibility==='visible';
  const fits=()=>['panel','sheetScroll'].every(id=>el(id).scrollWidth<=el(id).clientWidth+1);
  const scroller=el('sheetScroll');
  const resize=async(width,height)=>{
    frame.width=width;frame.height=height;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  };
  await check('320px 화면에서 하단 탭 및 지도 출처 노출',async()=>{
    await resize(320,568);
    click('tab','explore');click('reset');
    const credit=app.querySelector('.leaflet-control-attribution').getBoundingClientRect();
    if(Math.abs(rect('nav').bottom-win.innerHeight)>1||rect('panel').bottom>rect('nav').top+1)throw Error('하단 탭 위치');
    if(credit.bottom>rect('panel').top+1)throw Error('출처 잘림');
    return fits()&&rect('grip').height>=43.9&&rect('search').height>=43.9;
  });
  await check('지도와 목록 전환 후 스크롤 위치 복원',()=>{
    scroller.scrollTop=265;
    const previous=scroller.scrollTop;
    if(previous<260)throw Error('목록 스크롤 불가');
    el('mapSize').click();
    if(visible('search')||!visible('stage'))return false;
    el('mapSize').click();
    if(Math.abs(scroller.scrollTop-previous)>1)throw Error('지도에서 복귀');
    el('panelSize').click();
    if(visible('stage')||!visible('search'))return false;
    el('panelSize').click();
    return visible('stage')&&Math.abs(scroller.scrollTop-previous)<=1;
  });
  await check('접힌 지도에서 검색 단축키, 한글 조합, 지우기',()=>{
    el('mapSize').click();
    app.body.dispatchEvent(new KeyboardEvent('keydown',{key:'/',bubbles:true}));
    fill('search','E11');
    el('search').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}));
    if(app.activeElement!==el('search')||visible('stage')||!visible('suggest')||!visible('clearQuery'))return false;
    click('clearQuery');
    return !visible('clearQuery')&&!visible('suggest')&&el('search').value===''&&app.activeElement===el('search');
  });
  await check('경로 입력과 실행 후 지도 및 결과가 한 화면에 표시',()=>{
    click('tab','route');
    for(const [id,value] of [['from','E11'],['to','E9']]){
      el(id).value=value;el(id).dispatchEvent(new Event('change',{bubbles:true}));
    }
    click('go');
    return fits()&&visible('stage')&&rect('trip').top>=rect('grip').bottom-1
      &&rect('trip').top<rect('nav').top&&!!el('trip').textContent;
  });
  await check('일정 입력 중 지도 확대 및 화면 회전',async()=>{
    click('tab','plan');fill('schedule','10:00 E11');
    el('mapSize').click();
    await resize(667,375);
    if(!fits()||visible('grip')||!visible('schedule')||rect('panel').right>rect('stage').left+1)return false;
    await resize(390,844);
    return fits()&&visible('schedule')&&visible('grip')&&el('schedule').value==='10:00 E11';
  });
  await check('문지캠퍼스 4개 동 마커와 강의실 검색, 도착지 연결',async()=>{
    await resize(320,568);
    click('campus','munji');click('close');
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const pins=[...app.querySelectorAll('.wingPin')];
    if(pins.length!==4)throw Error('마커 '+pins.length+'개');
    for(const code of ['A','L','R','F']){
      const pin=pins.find(p=>p.title.startsWith(code));
      const r=pin.getBoundingClientRect();
      if(!pin.contains(app.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error(code+' 마커 가림');
    }
    el('search').focus();fill('search','L602');
    const entry=el('suggest').querySelector('[data-key="MJL"]');
    if(!entry||!entry.textContent.includes('강의동'))return false;
    click('clearQuery');el('panelSize').click();
    click('campus','munji');
    el('popup').querySelector('[data-key="MJL"]').click();click('to','MJL');
    return el('to').value==='MJL'&&el('to').selectedOptions[0].textContent==='L동 강의동';
  });
  document.querySelector('output').textContent=count+'개 중 '+(count-failed)+'개 통과';
});
