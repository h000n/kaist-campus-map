const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
class Element {
  constructor() { this.children = []; this.checked = false; this.value = ""; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute() {}
  addEventListener(name,fn) { this[name] = fn; }
  scrollIntoView() {}
}
const elements = {};
const document = {
  createElement: () => new Element(),
  getElementById: id => elements[id] ??= new Element()
};
function layer() {
  return {addTo() { return this; }, on() { return this; }, bindTooltip() { return this; },
    clearLayers() { return this; }, setView() { return this; }, panTo() { return this; }, fitBounds() { return this; }};
}
const L = Object.fromEntries(["map","tileLayer","layerGroup","divIcon","marker","circleMarker","circle"].map(k => [k,layer]));
const navigator = {geolocation:{getCurrentPosition(success) {
  success({coords:{latitude:36.37384,longitude:127.35922,accuracy:10}});
}}};
const context = vm.createContext({document,L,navigator,window:{isSecureContext:true},assert});
for (const file of ["data.js","coordinates.js","map.js","app.js"]) {
  vm.runInContext(fs.readFileSync(file,"utf8"),context,{filename:file});
}
vm.runInContext(`
assert.ok(campusMap);
assert.equal(visibleItems().length,75);
category = "식당"; render();
assert.ok(visibleItems().every(i => i.type === "식당"));
byId("locate").onclick();
assert.ok(byId("nearby").checked);
assert.ok(visibleItems().length > 0);
assert.ok(visibleItems().every(i => itemDistance(i) !== null && itemDistance(i) <= 500));
assert.ok(distanceMeters([36.37384,127.35922],[36.37384,127.35922]) < 0.01);
selectItem(visibleItems()[0].id);
assert.ok(byId("detail").children.length > 1);
byId("reset").onclick();
assert.equal(visibleItems().length,75);
assert.equal(userPosition,null);
assert.ok(items.every(i => !i.code || buildings[i.code]));
assert.ok(items.every(i => sources[i.type]));
campusSelection = "문지"; render();
assert.ok(visibleItems().length > 0);
assert.ok(visibleItems().every(i => i.campus === "문지" && itemPoint(i)));
userPosition = campusCoordinates["문지"];
byId("nearby").checked = true; byId("radius").value = "100";
assert.ok(visibleItems().every(i => itemDistance(i) < 1));
`,context);
console.log("지도 초기화, 검색 분류, 위치 반경, 상세 및 초기화 테스트 통과");
