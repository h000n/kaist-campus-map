let campusMap = null, facilityLayer = null, positionLayer = null;
function initCampusMap() {
  if (typeof L === "undefined") {
    byId("map-status").textContent = "지도를 불러오지 못했습니다. 인터넷 연결을 확인하세요. 시설 목록은 계속 사용할 수 있습니다.";
    return;
  }
  campusMap = L.map("map").setView([36.3708,127.3615],16);
  const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(campusMap);
  tiles.on("tileerror", () => {
    byId("map-status").textContent = "지도 배경 일부를 불러오지 못했습니다. 인터넷 연결을 확인하세요.";
  });
  facilityLayer = L.layerGroup().addTo(campusMap);
  positionLayer = L.layerGroup().addTo(campusMap);
}
function distanceMeters(a,b) {
  const rad = x => x * Math.PI / 180;
  const dLat = rad(b[0]-a[0]), dLon = rad(b[1]-a[1]);
  const h = Math.sin(dLat/2)**2 + Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dLon/2)**2;
  return 6371000 * 2 * Math.asin(Math.min(1,Math.sqrt(h)));
}
function itemDistance(item) {
  const point = itemPoint(item);
  return userPosition && point ? distanceMeters(userPosition,point) : null;
}
function itemPoint(item) {
  return buildingCoordinates[item.code] || (!item.code ? campusCoordinates[item.campus] : null);
}
function formatDistance(m) {
  return m >= 1000 ? (m/1000).toFixed(1) + "km" : Math.round(m/10)*10 + "m";
}
function drawCampusMap(list, selectedId) {
  if (!campusMap) return;
  facilityLayer.clearLayers();
  positionLayer.clearLayers();
  const groups = new Map();
  for (const item of list) {
    if (!itemPoint(item)) continue;
    const key = item.code || "campus:" + item.campus;
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(item);
  }
  for (const [key, group] of groups) {
    const item = group[0], code = item.code || item.campus;
    const title = item.code ? code + " · " + buildings[code] : code + "캠퍼스 대표 위치";
    const active = group.some(i => i.id === selectedId);
    const icon = L.divIcon({
      className:"map-marker" + (active ? " marker-active" : ""),
      html:"<span>" + code + "</span>", iconSize:[44,30], iconAnchor:[22,15]
    });
    L.marker(itemPoint(item),{icon, title:title + " · " + group.length + "개 시설"})
      .bindTooltip(title + " (" + group.length + "곳)")
      .on("click", () => selectItem(active ? selectedId : group[0].id,true))
      .addTo(facilityLayer);
  }
  if (userPosition) {
    L.circleMarker(userPosition,{radius:9,color:"#fff",weight:3,fillColor:"#157be0",fillOpacity:1})
      .bindTooltip("내 위치").addTo(positionLayer);
    if (byId("nearby").checked) {
      L.circle(userPosition,{radius:Number(byId("radius").value),color:"#157be0",weight:1,fillOpacity:0.07})
        .addTo(positionLayer);
    }
  }
}
function focusCampusItem(item) {
  const point = item && itemPoint(item);
  if (campusMap && point) campusMap.setView(point,17);
}
function focusUserPosition() {
  if (campusMap && userPosition) campusMap.setView(userPosition,17);
}
function fitCampusView(list) {
  if (!campusMap) return;
  const points = list.map(itemPoint).filter(Boolean);
  if (points.length) campusMap.fitBounds(points,{padding:[35,35],maxZoom:16});
}
