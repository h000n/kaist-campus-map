// Parse documents locally. Ignore macros, external relationships and embedded objects.
function loadLibrary(src){
  return new Promise((resolve,reject)=>{
    const el=document.createElement('script');
    el.onload=resolve;el.onerror=reject;el.src=src;document.head.append(el);
  });
}
function parseOffice(bytes){
  let total=0;
  const xml=fflate.unzipSync(bytes,{filter(entry){
    if(!/^(word\/document|Contents\/section\d+|xl\/(sharedStrings|worksheets\/sheet\d+))\.xml$/i.test(entry.name))return false;
    total+=entry.originalSize;
    if(total>12*1024*1024)throw Error('Large document');
    return true;
  }});
  const parse=name=>new DOMParser().parseFromString(fflate.strFromU8(xml[name]),'application/xml');
  const tags=(doc,name)=>Array.from(doc.getElementsByTagNameNS('*',name));
  const strings=xml['xl/sharedStrings.xml']?tags(parse('xl/sharedStrings.xml'),'si').map(n=>n.textContent):[];
  const lines=[];
  for(const name of Object.keys(xml).sort()){
    const doc=parse(name);
    if(name.startsWith('xl/')){
      for(const row of tags(doc,'row')){
        const values=[];
        for(const cell of tags(row,'c')){
        const col=cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
        const index=col?[...col].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1:values.length;
        if(index>100)continue;
        const v=tags(cell,'v')[0]?.textContent??tags(cell,'t')[0]?.textContent??'';
        values[index]=cell.getAttribute('t')==='s'?strings[+v]||'':+v>0&&+v<1?hhmm(Math.round(+v*1440)):v;
        }
        lines.push(values.join('\t'));
      }
    }else{
      for(const n of doc.getElementsByTagName('*')){
        if(!['tr','p'].includes(n.localName))continue;
        let parent=n.parentElement,skip=false;
        while(parent){if(['tr','p'].includes(parent.localName)){skip=true;break}parent=parent.parentElement}
        if(!skip){
          const cells=tags(n,'tc');
          lines.push(cells.length?cells.map(c=>tags(c,'t').map(v=>v.textContent).join('')).join('\t'):tags(n,'t').map(v=>v.textContent).join(' '));
        }
      }
    }
  }
  return lines.join('\n');
}
async function readSchedule(file,cancelled=()=>false){
  if(file.size>12*1024*1024)throw Error('File exceeds 12MB');
  const ext=file.name.toLowerCase().split('.').pop();
  let text='';
  if(['txt','csv'].includes(ext))text=await file.text();
  else if(['docx','hwpx','xlsx'].includes(ext)){
    if(!window.fflate)await loadLibrary('vendor/fflate.js');
    text=parseOffice(new Uint8Array(await file.arrayBuffer()));
  }else if(ext==='pdf'){
    const pdf=await import('./vendor/pdf.mjs');
    pdf.GlobalWorkerOptions.workerSrc='./vendor/pdf.worker.mjs';
    const doc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;
    try{
      for(let i=1;i<=Math.min(12,doc.numPages);i++){
        if(cancelled())throw Error('Cancelled');
        const page=await doc.getPage(i);
        for(const item of (await page.getTextContent()).items)text+=(item.str||'')+(item.hasEOL?'\n':' ');
        text+='\n';
      }
    }finally{await doc.destroy()}
  }else if(['jpg','jpeg','png'].includes(ext)){
    if(!window.Tesseract)await loadLibrary('https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js');
    if(cancelled())throw Error('Cancelled');
    const worker=await Tesseract.createWorker('kor+eng');
    let timer;
    try{
      text=await Promise.race([worker.recognize(file).then(x=>x.data.text),new Promise((_,reject)=>{
        timer=setInterval(()=>{if(cancelled())reject(Error('Cancelled'))},250);
      })]);
    }finally{clearInterval(timer);await worker.terminate()}
  }
  if(text.length>50000)throw Error('Text too large');
  if(!text.trim())throw Error('No usable schedule');
  return text.replace(/^\uFEFF/,'').replace(/^\r?\n+|\s+$/g,'');
}
