const categories = ["식당","카페","베이커리","매점","기념품","인쇄","금융","기타"];
let category = "전체", campusSelection = "전체", query = "", selected = null, userPosition = null, locationRequest = 0;
const byId = id => document.getElementById(id);
const items = records.map(([type,name,code,location,phone,hours,note,campus],id) =>
  ({id,type,name,code,location,phone,hours,note,campus:campus || "대전 본원"}));
const diningDvs = {
  "카이마루 카페테리아":"fclt",
  "서맛골":"west",
  "동맛골 학생식당":"east1",
  "동맛골 교직원식당":"east2",
  "교수회관 식당":"emp",
  "문지캠퍼스 식당":"icc",
  "화암 기숙사 식당":"hawam",
  "서울캠퍼스 구내 식당":"seoul",
  "카이마루 푸드코트":"fclt_cafe",
  "패컬티 클럽":"east2_cafe",
  "더큰도시락":"big_cafe",
  "태울관 식당":"taeul_cafe"
};
function detailUrl(item) {
  const url = new URL(sources[item.type]);
  if (item.type === "식당") url.searchParams.set("dvs_cd", diningDvs[item.name] || item.name);
  return url.href;
}
function element(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function visibleItems() {
  const q = query.trim().toLocaleLowerCase();
  const list = items.filter(i => (category === "전체" || i.type === category) &&
    (campusSelection === "전체" || i.campus === campusSelection) &&
    (!q || [i.name,i.code,i.location,i.type,i.campus,buildings[i.code],i.note].join(" ").toLocaleLowerCase().includes(q)) &&
    (!byId("nearby").checked || (itemDistance(i) !== null && itemDistance(i) <= Number(byId("radius").value))));
  if (userPosition) list.sort((a,b) => (itemDistance(a) ?? Infinity) - (itemDistance(b) ?? Infinity));
  return list;
}
function selectItem(id, reveal = false) {
  selected = id;
  render();
  focusCampusItem(items.find(i => i.id === id));
  if (reveal) byId("detail").scrollIntoView({behavior:"smooth",block:"nearest"});
}
function renderFilters() {
  const box = byId("filters");
  box.replaceChildren();
  for (const c of ["전체",...categories]) {
    const btn = element("button", "chip" + (c === category ? " active" : ""), c);
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(c === category));
    btn.onclick = () => { category = c; selected = null; render(); };
    box.append(btn);
  }
}
function renderResults(list) {
  byId("count").textContent = list.length + "곳";
  const box = byId("results");
  box.replaceChildren();
  if (!list.length) box.append(element("p","empty","검색 결과가 없습니다."));
  for (const i of list) {
    const card = element("div","result" + (selected === i.id ? " selected" : ""));
    const btn = element("button","result-select");
    btn.type = "button";
    btn.setAttribute("aria-pressed",String(selected === i.id));
    btn.append(element("span","tag",i.type), element("strong","",i.name),
      element("span","sub", [i.campus, i.code, buildings[i.code], i.location,
        itemDistance(i) !== null ? "직선거리 약 " + formatDistance(itemDistance(i)) : "",
        !itemPoint(i) ? "지도 좌표 미확인" : !i.code ? "캠퍼스 대표 위치" : ""].filter(Boolean).join(" · ")));
    btn.onclick = () => selectItem(i.id,true);
    const link = element("a","result-detail-link","자세히 ↗");
    link.href = detailUrl(i); link.target = "_blank"; link.rel = "noopener noreferrer";
    card.append(btn,link);
    box.append(card);
  }
}
function renderDetail(list) {
  const box = byId("detail");
  box.replaceChildren();
  const i = items.find(x => x.id === selected);
  if (!i || !list.includes(i)) {
    box.append(element("h3","","시설 상세 정보"),element("p","sub","시설 목록 또는 건물 카드를 선택하세요."));
    return;
  }
  box.append(element("span","tag",i.type),element("h3","",i.name));
  const dl = element("dl","facts");
  for (const [label,value] of [
    ["위치",[i.campus,i.code,buildings[i.code],i.location].filter(Boolean).join(" · ")],
    ["전화",i.phone || "안내 없음"],["운영시간",i.hours || "공식 안내에서 확인"],
    ["거리",itemDistance(i) !== null ? "직선거리 약 " + formatDistance(itemDistance(i)) + (!i.code ? " (캠퍼스 대표 위치 기준)" : "") : ""],["참고",i.note]
  ]) {
    if (!value) continue;
    dl.append(element("dt","",label),element("dd","",value));
  }
  box.append(dl);
  const links = element("div","detail-links");
  const source = element("a","","자세히 ↗");
  source.href = detailUrl(i); source.target = "_blank"; source.rel = "noopener noreferrer";
  links.append(source);
  box.append(links);
  if (i.code || itemPoint(i)) {
    const siblings = list.filter(x => (i.code ? x.code === i.code : !x.code && x.campus === i.campus) && x.id !== i.id);
    if (siblings.length) {
      box.append(element("h4","",i.code ? "같은 건물의 시설" : "같은 캠퍼스의 시설"));
      const row = element("div","related");
      for (const s of siblings) {
        const btn = element("button","chip",s.name);
        btn.type = "button"; btn.onclick = () => selectItem(s.id);
        row.append(btn);
      }
      box.append(row);
    }
  }
}
function render() {
  const list = visibleItems();
  const unmapped = list.filter(i => !itemPoint(i)).length;
  byId("coverage").textContent = "지도 표시 " + (list.length - unmapped) + "곳 · 좌표 미확인 " + unmapped + "곳" +
    (byId("nearby").checked ? " (주변 검색에서 좌표 미확인 시설 제외)" : "");
  renderFilters(); renderResults(list); drawCampusMap(list,selected); renderDetail(list);
}
byId("search").addEventListener("input",e => { query = e.target.value; selected = null; render(); });
byId("campus").onchange = e => {
  campusSelection = e.target.value; selected = null; render();
  fitCampusView(items.filter(i => campusSelection === "전체" || i.campus === campusSelection));
};
byId("reset").onclick = () => {
  category = "전체"; campusSelection = "전체"; byId("campus").value = "전체";
  query = ""; selected = null; userPosition = null; locationRequest++;
  byId("search").value = ""; byId("nearby").checked = false; byId("nearby").disabled = true;
  byId("radius").disabled = true; byId("location-status").textContent = "위치 찾기를 누르면 거리순 탐색이 가능합니다.";
  byId("locate").disabled = false;
  render(); fitCampusView(visibleItems());
};
byId("locate").onclick = () => {
  const status = byId("location-status");
  if (!navigator.geolocation || !window.isSecureContext) {
    status.textContent = "위치 기능은 HTTPS 또는 localhost에서 사용할 수 있습니다.";
    return;
  }
  const request = ++locationRequest;
  byId("locate").disabled = true; status.textContent = "위치를 확인하고 있습니다…";
  navigator.geolocation.getCurrentPosition(position => {
    if (request !== locationRequest) return;
    userPosition = [position.coords.latitude,position.coords.longitude];
    byId("locate").disabled = false; byId("nearby").disabled = false; byId("radius").disabled = false;
    byId("nearby").checked = true; selected = null;
    status.textContent = "위치 확인 완료 · 정확도 약 " + Math.round(position.coords.accuracy) + "m";
    focusUserPosition(); render();
  }, error => {
    if (request !== locationRequest) return;
    byId("locate").disabled = false;
    status.textContent = error.code === 1 ? "위치 권한이 거부되었습니다. 브라우저 설정을 확인하세요." : "위치를 확인하지 못했습니다. 다시 시도하세요.";
  }, {enableHighAccuracy:true,timeout:15000,maximumAge:30000});
};
byId("nearby").onchange = () => { selected = null; render(); if (byId("nearby").checked) focusUserPosition(); };
byId("radius").onchange = () => { selected = null; render(); };
initCampusMap();
render();
fitCampusView(visibleItems());
