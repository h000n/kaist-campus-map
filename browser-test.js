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
  document.querySelector('output').textContent=count+'개 중 '+(count-failed)+'개 통과';
});
