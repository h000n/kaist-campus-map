const sources = {
  "식당": "https://www.kaist.ac.kr/kr/html/campus/053001.html",
  "기념품": "https://kaist.ac.kr/kr/html/campus/053301.html",
  "매점": "https://kaist.ac.kr/kr/html/campus/053302.html",
  "인쇄": "https://kaist.ac.kr/kr/html/campus/053303.html",
  "금융": "https://www.kaist.ac.kr/kr/html/campus/053304.html",
  "카페": "https://kaist.ac.kr/kr/html/campus/053305.html",
  "베이커리": "https://kaist.ac.kr/kr/html/campus/053306.html",
  "기타": "https://kaist.ac.kr/kr/html/campus/053307.html"
};
// Local time in Seoul. A blank day means closed, null means unknown.
const records = [
  {"id":"W2-woori-bank","b":"W2","type":"금융","ko":"우리은행","en":"Woori Bank","location":"1층","phone":"042-350-3600","schedule":{"weekday":"0900-1600","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"W2-mg-community-credit","b":"W2","type":"금융","ko":"새마을금고","en":"MG Community Credit","location":"","phone":"042-350-2600","schedule":{"weekday":"0900-1600","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"N11-post-office","b":"N11","type":"금융","ko":"우체국","en":"Post Office","location":"","phone":"042-350-2900","note":"우편 업무만 가능","schedule":{"weekday":"0900-1800","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"W2-woori-atm","b":"W2","type":"금융","ko":"우리은행 ATM","en":"Woori ATM","location":"우리은행 점내","phone":"","note":"ATM 3대, 공과금 전용 1대 09:00~16:00","schedule":{"weekday":"0000-2400","sat":"0000-2400","sun":"0000-2400","holiday":"0000-2400"},"reviewed":"2026-12-28"},
  {"id":"N1-atm","b":"N1","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"W4-atm","b":"W4","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"W8-atm","b":"W8","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"E21-atm","b":"E21","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"N25-atm","b":"N25","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"E19-atm","b":"E19","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"E11-atm","b":"E11","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"E4-atm","b":"E4","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"E14-atm","b":"E14","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"E6-atm","b":"E6","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"E2-atm","b":"E2","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"E16-atm","b":"E16","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"E3-atm","b":"E3","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"N7-atm","b":"N7","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"N13-atm","b":"N13","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0000-2400","sat":"0000-2400","sun":"0000-2400","holiday":"0000-2400"},"reviewed":"2026-12-28"},
  {"id":"W1-atm","b":"W1","type":"금융","ko":"ATM","en":"ATM","location":"","phone":"","schedule":{"weekday":"0700-2300","sat":"0700-2300","sun":"0700-2300","holiday":"0700-2300"},"reviewed":"2026-12-28"},
  {"id":"MJ1-main-building-atm","b":"MJ1","type":"금융","ko":"ATM 문지 본관","en":"Main Building ATM","location":"본관","phone":"","schedule":{"weekday":"0800-2200","sat":"0800-2200","sun":"0800-2200","holiday":"0800-2200"},"reviewed":"2026-12-28"},
  {"id":"MJ4-dining-hall-atm","b":"MJ4","type":"금융","ko":"ATM 문지 식당동","en":"Dining Hall ATM","location":"식당동","phone":"","schedule":{"weekday":"0800-2200","sat":"0800-2200","sun":"0800-2200","holiday":"0800-2200"},"reviewed":"2026-12-28"},
  {"id":"N11-kaimaru-cafeteria","b":"N11","type":"식당","ko":"카이마루 카페테리아","en":"Kaimaru Cafeteria","location":"1층","phone":"042-350-2047","menu":"fclt","schedule":{"weekday":"0800-0900 1120-1330 1720-1900","sat":null,"sun":null,"holiday":null},"reviewed":"2026-12-28"},
  {"id":"W2-seomatgol","b":"W2","type":"식당","ko":"서맛골","en":"Seomatgol","location":"1층","phone":"042-350-2046","menu":"west","schedule":{"weekday":"0800-0930 1130-1330 1700-1900","sat":"0900-1000 1130-1330 1700-1900","sun":"0900-1000 1130-1330 1700-1900","holiday":"0900-1000 1130-1330 1700-1900"},"note":"조식 3,700원 · 일반 중식/석식 5,500원 (변동 가능)","reviewed":"2026-12-28"},
  {"id":"E5-east-student-cafeteria","b":"E5","type":"식당","ko":"동맛골 학생식당","en":"East Student Cafeteria","location":"1층","phone":"042-350-2043","menu":"east1","schedule":null,"note":"공사 등 휴업 공지 확인 필요","reviewed":"2026-12-28"},
  {"id":"E5-east-faculty-cafeteria","b":"E5","type":"식당","ko":"동맛골 교직원식당","en":"East Faculty Cafeteria","location":"2층","phone":"042-350-2043","menu":"east2","schedule":null,"reviewed":"2026-12-28"},
  {"id":"N6-faculty-hall-restaurant","b":"N6","type":"식당","ko":"교수회관 식당","en":"Faculty Hall Restaurant","location":"1~2층","phone":"042-350-2039","menu":"emp","schedule":{"weekday":"1120-1330 1720-1830","sat":null,"sun":null,"holiday":null},"note":"2층 중식 13시까지 · 1층 5,500원, 2층 6,500원 (변동 가능)","reviewed":"2026-12-28"},
  {"id":"N11-kaimaru-food-court","b":"N11","type":"식당","ko":"카이마루 푸드코트","en":"Kaimaru Food Court","location":"1층","phone":"","note":"별리달리, 더큰식탁, 리틀하노이, 캠토, 웰차이, 오니기리와 이규동, 롤링파스타, 베어스타코","menu":"fclt_cafe","schedule":null,"reviewed":"2026-12-28"},
  {"id":"E5-faculty-club","b":"E5","type":"식당","ko":"패컬티 클럽","en":"Faculty Club","location":"2층","phone":"042-350-0864","menu":"east2_cafe","schedule":null,"reviewed":"2026-12-28"},
  {"id":"W2-big-dosirak","b":"W2","type":"식당","ko":"더큰도시락","en":"Big Dosirak","location":"2층","phone":"042-350-0875","menu":"big_cafe","schedule":null,"reviewed":"2026-12-28"},
  {"id":"N13-taeul-restaurants","b":"N13","type":"식당","ko":"태울관 식당","en":"Taeul Restaurants","location":"2층","phone":"042-350-0398","note":"제순식당, 인생설렁탕, 역전우동","menu":"taeul_cafe","schedule":null,"reviewed":"2026-12-28"},
  {"id":"MJ4-munji-cafeteria","b":"MJ4","type":"식당","ko":"문지캠퍼스 식당","en":"Munji Cafeteria","location":"식당동","phone":"042-350-6727","menu":"icc","schedule":{"weekday":"0730-0900 1100-1300 1700-1840","sat":"1130-1300 1700-1840","sun":"1130-1300 1700-1840","holiday":"1130-1300 1700-1840"},"reviewed":"2026-12-28"},
  {"id":"HW-hwaam-cafeteria","b":"HW","type":"식당","ko":"화암 기숙사 식당","en":"Hwaam Cafeteria","location":"화암 기숙사","phone":"042-350-6727","menu":"hawam","schedule":{"weekday":"0730-0900 1130-1300 1730-1840","sat":"1130-1300 1730-1840","sun":"1130-1300 1730-1840","holiday":"1130-1300 1730-1840"},"reviewed":"2026-12-28"},
  {"id":"SU-seoul-cafeteria","b":"SU","type":"식당","ko":"서울캠퍼스 구내 식당","en":"Seoul Cafeteria","location":"복지후생관 2, 4층","phone":"02-958-3935","menu":"seoul","schedule":null,"reviewed":"2026-12-28"},
  {"id":"E9-kaist-brand-shop","b":"E9","type":"기념품","ko":"KAIST 기념품 매장","en":"KAIST Brand Shop","location":"1층 C102, 오리연못 방향","phone":"070-8866-5080","schedule":{"weekday":"1000-1800","sat":"1200-1700","sun":"1200-1700","holiday":""},"reviewed":"2026-12-28"},
  {"id":"N12-north-store","b":"N12","type":"매점","ko":"북측 학생회관 매점","en":"North Store","location":"","phone":"042-350-4989","schedule":{"weekday":"0000-2400","sat":"0000-2400","sun":"0000-2400","holiday":"0000-2400"},"staff":"0800-0200","reviewed":"2026-12-28"},
  {"id":"W2-west-store","b":"W2","type":"매점","ko":"서측 학생회관 매점","en":"West Store","location":"","phone":"042-350-4989","schedule":{"weekday":"0900-1900","sat":"","sun":"","holiday":""},"staff":"0900-1900","reviewed":"2026-12-28"},
  {"id":"E5-east-store","b":"E5","type":"매점","ko":"동측 교직원회관 매점","en":"East Store","location":"","phone":"042-350-4989","schedule":{"weekday":"0900-1900","sat":"","sun":"","holiday":""},"staff":"","reviewed":"2026-12-28"},
  {"id":"N1-it-center-store","b":"N1","type":"매점","ko":"김병호 IT융합센터 매점","en":"IT Center Store","location":"","phone":"042-350-4989","schedule":{"weekday":"0900-0200","sat":"","sun":"","holiday":""},"staff":"","reviewed":"2026-12-28"},
  {"id":"E8-sejong-store","b":"E8","type":"매점","ko":"세종관 매점","en":"Sejong Store","location":"","phone":"042-350-4989","schedule":{"weekday":"0000-2400","sat":"0000-2400","sun":"0000-2400","holiday":"0000-2400"},"staff":"","reviewed":"2026-12-28"},
  {"id":"W4-nadl-store","b":"W4","type":"매점","ko":"나들/여울관 매점","en":"Nadl Store","location":"","phone":"042-350-4989","schedule":{"weekday":"0000-2400","sat":"0000-2400","sun":"0000-2400","holiday":"0000-2400"},"staff":"","reviewed":"2026-12-28"},
  {"id":"W4-3-dasom-store","b":"W4-3","type":"매점","ko":"희망/다솜관 매점","en":"Dasom Store","location":"","phone":"","schedule":{"weekday":"0000-2400","sat":"0000-2400","sun":"0000-2400","holiday":"0000-2400"},"staff":"1800-0100","reviewed":"2026-12-28"},
  {"id":"W6-mir-store","b":"W6","type":"매점","ko":"미르/나래관 매점","en":"Mir Store","location":"","phone":"042-350-4989","schedule":{"weekday":"0000-2400","sat":"0000-2400","sun":"0000-2400","holiday":"0000-2400"},"staff":"","reviewed":"2026-12-28"},
  {"id":"MJF-emart24-munji","b":"MJF","type":"매점","ko":"이마트24 카이스트 문지점","en":"Emart24 Munji","location":"1층","phone":"042-350-6716","schedule":{"weekday":"0000-2400","sat":"0000-2400","sun":"0000-2400","holiday":"0000-2400"},"staff":"0800-1900","reviewed":"2026-12-28"},
  {"id":"HW-emart24-hwaam","b":"HW","type":"매점","ko":"이마트24 카이스트 화암점","en":"Emart24 Hwaam","location":"식당동 1층","phone":"042-350-6716","schedule":{"weekday":"0000-2400","sat":"0000-2400","sun":"0000-2400","holiday":"0000-2400"},"staff":"","reviewed":"2026-12-28"},
  {"id":"E9-ob-print","b":"E9","type":"인쇄","ko":"오비기획","en":"OB Print","location":"4층","phone":"042-350-2160","schedule":{"weekday":"0900-1800","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"N10-ob-print","b":"N10","type":"인쇄","ko":"오비기획","en":"OB Print","location":"1층","phone":"042-350-2180","schedule":{"weekday":"0900-1800","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"W1-ob-print","b":"W1","type":"인쇄","ko":"오비기획","en":"OB Print","location":"1층","phone":"042-350-4724","schedule":{"weekday":"0930-1730","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"W8-sy-communications","b":"W8","type":"인쇄","ko":"에스와이커뮤니케이션즈","en":"SY Communications","location":"1층","phone":"042-350-4981","note":"디지털 인쇄, 제본, 포스터 출력","schedule":{"weekday":"0900-1800","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"E4-grazie","b":"E4","type":"카페","ko":"그라지에","en":"Grazie","location":"1층","phone":"042-350-0896","schedule":{"weekday":"0830-2100","sat":"1000-1900","sun":"1000-1900","holiday":""},"reviewed":"2026-12-28"},
  {"id":"W2-1-cafe-eat","b":"W2-1","type":"카페","ko":"카페 잇","en":"Cafe Eat","location":"1층","phone":"042-867-5156","schedule":{"weekday":"0830-1900","sat":"","sun":"","holiday":""},"note":"주문 마감 18:30 · 커피, 수프","reviewed":"2026-12-28"},
  {"id":"E9-cafe-ogada","b":"E9","type":"카페","ko":"카페 오가다","en":"Cafe Ogada","location":"2층","phone":"042-350-0863","schedule":{"weekday":"0930-1930","sat":"1130-1830","sun":"1130-1830","holiday":"1130-1830"},"note":"전통차 · 팥빙수 · 떡","reviewed":"2026-12-28"},
  {"id":"N7-cafe-dream","b":"N7","type":"카페","ko":"카페드림","en":"Cafe Dream","location":"1층","phone":"042-350-0851","schedule":{"weekday":"0900-2000","sat":"1000-1800","sun":"","holiday":"1000-1800"},"reviewed":"2026-12-28"},
  {"id":"N11-juiceking","b":"N11","type":"카페","ko":"쥬스킹","en":"Juiceking","location":"1층","phone":"042-350-0855","schedule":{"weekday":"0930-2000","sat":"","sun":"","holiday":"","vac":{"weekday":"1100-2000"}},"reviewed":"2026-12-28"},
  {"id":"E3-pascucci","b":"E3","type":"카페","ko":"파스쿠찌","en":"Pascucci","location":"1층","phone":"042-863-8497","schedule":{"weekday":"0800-2300","sat":"0800-2300","sun":"0800-2300","holiday":"0800-2300"},"reviewed":"2026-12-28"},
  {"id":"N1-tom-n-toms","b":"N1","type":"카페","ko":"탐앤탐스","en":"Tom N Toms","location":"2층","phone":"042-350-0871","schedule":{"weekday":"0700-2200","sat":"1000-2100","sun":"1000-2100","holiday":"1000-1700","vac":{"weekday":"1000-2100"}},"note":"커피 · 프레즐 · 피자","reviewed":"2026-12-28"},
  {"id":"N13-1-book-cafe-angelinus","b":"N13-1","type":"카페","ko":"북카페 엔젤리너스","en":"Book Cafe Angelinus","location":"2층","phone":"042-350-0856","schedule":{"weekday":"0730-2400","sat":"0900-2300","sun":"0900-2300","holiday":"0900-2300","vac":{"weekday":"0800-2300","sat":"0900-2200","sun":"0900-2200","holiday":"0900-2200"}},"reviewed":"2026-12-28"},
  {"id":"MJF-ediya-munji","b":"MJF","type":"카페","ko":"이디야 문지점","en":"Ediya Munji","location":"1층","phone":"042-350-6719","schedule":{"weekday":"0700-1900","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"W2-dddn-pizza","b":"W2","type":"베이커리","ko":"대덕동네 피자","en":"DDDN Pizza","location":"1층","phone":"042-350-4787","schedule":{"weekday":"1130-1300 1700-1800","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"E16-subway","b":"E16","type":"베이커리","ko":"써브웨이","en":"Subway","location":"","phone":"042-863-7001","schedule":null,"check":true,"note":"공식 목록에서 영업 여부 재확인 필요","reviewed":"2026-12-28"},
  {"id":"N12-pulbitmaru","b":"N12","type":"베이커리","ko":"풀빛마루","en":"Pulbitmaru","location":"1층","phone":"042-350-0365","note":"할랄 메뉴 · 평일 18:30 주문 마감","schedule":{"weekday":"0820-1845","sat":"1120-1500 1600-1830","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"N7-1-oh-salad","b":"N7-1","type":"베이커리","ko":"오샐러드","en":"Oh Salad","location":"1층","phone":"0507-1336-3599","schedule":{"weekday":"0900-2000","sat":"1000-1500","sun":"1000-1900","holiday":"","vac":{"sun":"1000-1500"}},"note":"평일 19:30 주문 마감","reviewed":"2026-12-28"},
  {"id":"E6-california-bakery","b":"E6","type":"베이커리","ko":"캘리포니아 베이커리&카페","en":"California Bakery","location":"1층","phone":"042-350-0899","schedule":{"weekday":"0800-2100","sat":"0800-2000","sun":"0800-2000","holiday":""},"reviewed":"2026-12-28"},
  {"id":"N13-1-quiznos","b":"N13-1","type":"베이커리","ko":"퀴즈노스","en":"Quiznos","location":"1층","phone":"042-861-9987","schedule":{"weekday":"0800-2200","sat":"0800-2200","sun":"0800-2200","holiday":"0800-2200"},"reviewed":"2026-12-28"},
  {"id":"W1-dunkin","b":"W1","type":"베이커리","ko":"던킨도너츠","en":"Dunkin","location":"1층","phone":"042-350-0866","schedule":{"weekday":"0700-2100","sat":"0800-2000","sun":"0800-2000","holiday":""},"reviewed":"2026-12-28"},
  {"id":"W2-travel-agency","b":"W2","type":"기타","ko":"여행사","en":"Travel Agency","location":"1층","phone":"042-867-0300","schedule":{"weekday":"0900-1800","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"N10-bicycle-shop","b":"N10","type":"기타","ko":"자전거 매장","en":"Bicycle Shop","location":"뒤편","phone":"042-861-0418","schedule":{"weekday":"0830-1830","sat":"0900-1800","sun":"","holiday":"","vac":{"weekday":"0900-1800","sat":"","sun":"","holiday":""}},"reviewed":"2026-12-28"},
  {"id":"W2-hair-salon","b":"W2","type":"기타","ko":"미용실","en":"Hair Salon","location":"","phone":"042-350-2061","schedule":{"weekday":"1000-1800","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"N11-barbershop","b":"N11","type":"기타","ko":"이발소","en":"Barbershop","location":"","phone":"042-350-2062","schedule":{"weekday":"0800-1730","sat":"0830-1200","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"E8-east-laundry","b":"E8","type":"기타","ko":"동측 세탁소","en":"East Laundry","location":"세종A관 1층","phone":"042-350-4936","schedule":{"weekday":"0900-1900","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"W4-2-west-laundry","b":"W4-2","type":"기타","ko":"서측 세탁소","en":"West Laundry","location":"나들관 1층","phone":"042-350-4939","schedule":{"weekday":"0900-1900","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"N12-north-laundry","b":"N12","type":"기타","ko":"북측 세탁소","en":"North Laundry","location":"2층","phone":"042-350-4938","schedule":{"weekday":"0000-2400","sat":"0000-2400","sun":"0000-2400","holiday":"0000-2400"},"note":"비대면 접수·출고","reviewed":"2026-12-28"},
  {"id":"W6-mir-laundry","b":"W6","type":"기타","ko":"미르 무인세탁소","en":"Mir Laundry","location":"지하","phone":"042-350-4940","schedule":{"weekday":"0000-2400","sat":"0000-2400","sun":"0000-2400","holiday":"0000-2400"},"reviewed":"2026-12-28"},
  {"id":"W2-kaist-coop-laundry","b":"W2","type":"기타","ko":"KAIST 협동조합 빨래방","en":"KAIST Coop Laundry","location":"1층","phone":"042-350-0391","schedule":{"weekday":"0830-1600","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"W2-computer-repair","b":"W2","type":"기타","ko":"이오닷컴","en":"Computer Repair","location":"1층","phone":"042-350-2068","note":"컴퓨터 조립 및 수리","schedule":{"weekday":"0900-1900","sat":"","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"burger","b":"E5","type":"베이커리","ko":"노브랜드버거","en":"No Brand Burger","phone":"042-350-0870","schedule":{"weekday":"0800-2200","sat":"0800-2100","sun":"0800-2100","holiday":""},"location":"1층","note":"주문 마감 30분 전","reviewed":"2026-12-28"},
  {"id":"bbq","b":"N12","type":"베이커리","ko":"BBQ","en":"BBQ Chicken","phone":"042-867-3465","schedule":{"weekday":"1100-1400 1700-2300","sat":"1700-2300","sun":"1700-2300","holiday":"","vac":{"weekday":"1700-2300"}},"location":"1층","note":"치킨 · 피자 · 떡볶이","reviewed":"2026-12-28"},
  {"id":"general","b":"N13","type":"기타","ko":"잡화점","en":"General Store","phone":"042-350-4959","schedule":{"weekday":"0900-1900","sat":"0930-1500","sun":"","holiday":""},"reviewed":"2026-12-28"},
  {"id":"optics","b":"N13","type":"기타","ko":"안경점","en":"Optician","phone":"042-350-4948","schedule":{"weekday":"0900-1900","sat":"0930-1500","sun":"","holiday":""},"reviewed":"2026-12-28"}
];

// Supplementary directory. Guide entries need on-site confirmation.
const guide='https://kaist-map.pages.dev/';
const shuttle='https://www.kaist.ac.kr/kr/html/kaist/01140202.html';
const olev='https://bus.kaist.ac.kr/route.html?route=olev';
const transportStops=['N11','N3','E11','E7','E21','E19','E1','W1-1','KISTI','W4-3','W11'];
function addPlace(b,type,ko,en,location='',source=guide,tag=''){
  records.push({b,type,ko,en,location,source,id:b+'-'+en.toLowerCase().replace(/[^a-z0-9]+/g,'-'),tag});
}
const osm='https://www.openstreetmap.org/';
const munjiGuide='https://www.kaist.ac.kr/_prog/download/?file_id=jpfl9b6lkc3xtxfv2h92zyje2n40oh';
for(const [k,b] of Object.entries(buildings)){
  if(!b.number||b.campus!=='munji')continue;
  const type=({MJ1:'기타',MJA:'기타',MJ3:'운동',MJ4:'식당',MJ5:'생활관'})[k]||'학업';
  addPlace(k,type,b.ko,b.en,'',munjiGuide,({MJ3:'실내체육관 gym',MJ8:'모빌리티홀 Mobility Hall',MJL:'슈펙스홀 SUPEX'})[k]);
}
for(const code of ['N14','N16','N17','N18','N20','N21','W3','W4','W4-2','W4-3','W4-4','W6','E8','HW'])
  addPlace(code,'생활관',buildings[code].ko,buildings[code].en,'',osm,'기숙사 dorm');
for(const code of ['E11','E3-1','E3-2','E3-5','W1-1','W1-2','W1-3','E6-1','E6-2','E6-3','E6-4','N7-1','N7-2','N25','E14','N4','S9'])
  addPlace(code,'학과',buildings[code].ko,buildings[code].en,'',guide,'강의 학과 department');
for(const code of ['E1','N0','BUS1','BUS2','BUS3','BUS4','MJG','SG'])
  addPlace(code,'교통',buildings[code].ko,buildings[code].en,'',osm,'셔틀 버스 bus stop');
for(const code of transportStops.filter(b=>buildings[b]))
  addPlace(code,'교통','OLEV · '+buildings[code].ko,'OLEV · '+buildings[code].en,'인근 정류장 · 위치 추정',olev,'순환 셔틀 버스');
for(const row of [
 ['E9','학업','도서관','Library','','https://library.kaist.ac.kr/','공부할 곳 열람실 자습 스터디룸 예약 study'],
 ['E9','학업','글로벌 라운지','Global Lounge'],
 ['N13-1','문화','음악연습실','Music Practice Room'],
 ['E9-1','문화','KAIST 미술관','KAIST Art Museum'],
 ['E15','문화','대강당','Auditorium'],
 ['W9','문화','노천극장','Outdoor Theater'],
 ['E9','문화','양승택 오디토리움','Yang Auditorium'],
 ['E21','복지','카이스트 클리닉','KAIST Clinic','','https://clinic.kaist.ac.kr/','의료 병원 진료'],
 ['E21','복지','약국','Pharmacy','','https://clinic.kaist.ac.kr/'],
 ['N13','복지','건강관리실','Health Management Office'],
 ['W2-1','복지','외국인 학자·학생 지원','ISSS','','https://isss.kaist.ac.kr/'],
 ['W2','복지','기도실','Prayer Room'],
 ['W2','복지','모성보호실','Nursing Room'],
 ['N3','운동','피트니스센터','Fitness Center','','https://sports.kaist.ac.kr/','헬스장 운동 체력단련 gym'],
 ['N3','운동','실내 클라이밍장','Climbing Wall','','https://sports.kaist.ac.kr/'],
 ['E15','운동','수영장','Swimming Pool','','https://sports.kaist.ac.kr/'],
 ['W2','운동','탁구장','Table Tennis','지하','https://sports.kaist.ac.kr/'],
 ['E17','운동','동측 운동장','East Field','','https://sports.kaist.ac.kr/'],
 ['P1','주차','창의학습관 인근 주차장','E11 Parking','',osm],
 ['P2','주차','대강당 인근 주차장','E15 Parking','',osm],
 ['P3','주차','자전거 거치대','Bike Parking','',osm],
 ['P4','주차','충전소','Charging Station','',osm,'전기차'],
 ['N13','교통','택시 승차장','Taxi Stand','태울관 옆'],
 ['DUCK','명소','오리연못','Duck Pond','','https://kaist-map.pages.dev/','석림지 거위 산책 사진'],
 ['STATUE','명소','장영실상','Jang Yeong-sil Statue','',osm],
 ['BELL','명소','석림의 종','Carillon','',osm],
 ['E9','명소','KAIST 글자 조형물','KAIST Letters','북서쪽 잔디']
]) addPlace(...row);
for(const code of ['N1','N7','N13-1','E4','E14','E15','E16','N25']){
  addPlace(code,'접근성','장애인 화장실','Accessible WC','2022 조사 · 현장 확인 필요',guide,'휠체어 경사로 엘리베이터 wheelchair restroom ramp lift');
}
for(const code of ['N11','N12','N13','W1'])
  addPlace(code,'접근성',code==='N13'||code==='W1'?'경사로 · 엘리베이터':'경사로','Ramp'+(['N13','W1'].includes(code)?' & lift':''),'2022 조사 · 현장 확인 필요',guide,'휠체어 wheelchair');
const types={
 식당:['utensils','Dining','#ed713f'],카페:['coffee','Cafés','#976242'],매점:['shopping-basket','Stores','#0a9c83'],
 인쇄:['printer','Print','#5974d2'],금융:['landmark','Banking','#387fc2'],베이커리:['croissant','Bakery & fast food','#d68a24'],
 기념품:['gift','Gifts','#c36596'],기타:['store','Services','#73788d'],학업:['book-open','Study','#188da0'],
 교통:['bus','Transit','#505cc2'],운동:['dumbbell','Sports','#328b65'],복지:['heart-pulse','Support','#d05b75'],
 문화:['palette','Culture','#9764c7'],명소:['camera','Sights','#188780'],접근성:['accessibility','Access','#6269b0'],
 학과:['graduation-cap','Academic','#3474b7'],생활관:['bed-double','Dorms','#6376ac'],주차:['square-parking','Parking','#4888af']
};

addPlace('N5','교통','문지 셔틀 승차 지점','Munji shuttle','대강당 건너편 · 위치 추정',shuttle,'버스 정류장');
const features={
 '카이마루 카페테리아':['학생식당 · 자율배식 및 일품','Student meals · buffet & specials'],
 '서맛골':['백반 · 일품요리','Korean meals · specials'],
 '카페드림':['커피 · 차 · 주스 · 간식','Coffee · tea · juice · snacks'],
 '그라지에':['커피 · 디저트 · 주스','Coffee · dessert · juice'],
 '파스쿠찌':['커피 · 디저트 · 샌드위치','Coffee · dessert · sandwiches'],
 '쥬스킹':['생과일주스 · 컵과일 · 케이크','Fresh juice · fruit cups · cakes'],
 '북카페 엔젤리너스':['도서 · 커피 · 베이커리','Books · coffee · bakery'],
 '이디야 문지점':['커피 · 차 · 디저트','Coffee · tea · dessert'],
 '오샐러드':['샐러드볼 · 랩','Salad bowls · wraps'],
 '풀빛마루':['브리또 · 덮밥','Burritos · rice bowls'],
 '퀴즈노스':['샌드위치 · 샐러드','Sandwiches · salad'],
 '던킨도너츠':['도넛 · 커피','Donuts · coffee'],
 '노브랜드버거':['버거 · 치킨 · 샐러드','Burgers · chicken · salad'],
 '북측 세탁소':['드라이클리닝 · 비대면 접수','Dry cleaning · contactless drop-off'],
 '미용실':['커트 · 펌 · 염색','Haircut · perm · coloring'],
 'KAIST 협동조합 빨래방':['세탁 · 익일 배송','Laundry · next-day delivery'],
 '오비기획':['복사 · 인쇄','Copies · printing']
};
const englishNotes={
 '우체국':'Postal services only','우리은행 ATM':'3 ATMs · separate bill payment kiosk 09:00–16:00',
 '서맛골':'Breakfast ₩3,700 · regular lunch/dinner ₩5,500. Prices vary.',
 '동맛골 학생식당':'Check for temporary closures.','교수회관 식당':'2F lunch until 13:00 · 1F ₩5,500, 2F ₩6,500. Prices vary.',
 '카이마루 푸드코트':'Multiple vendors · check the menu for availability.','태울관 식당':'Rice dishes, beef soup and udon',
 '에스와이커뮤니케이션즈':'Digital printing · binding · posters','카페 잇':'Last order 18:30 · coffee, soup',
 '카페 오가다':'Traditional teas · shaved ice · rice cakes','탐앤탐스':'Coffee · pretzels · pizza',
 '써브웨이':'Current operation unconfirmed.','풀빛마루':'Halal options · weekday last order 18:30',
 '오샐러드':'Weekday last order 19:30','북측 세탁소':'Contactless collection','이오닷컴':'Computer assembly & repairs',
 '노브랜드버거':'Last order 30 min before close','BBQ':'Chicken · pizza · spicy rice cakes'
};
for(const x of records){
  const f=features[x.ko];
  if(f)x.tag=[x.tag,...f].join(' ');
  if(x.type==='접근성')x.tag='휠체어 wheelchair '+(x.en==='Accessible WC'?'restroom':'');

}

// Public KAIST dining directory. Missing day = not confirmed.
const orders={
  'W2-1-cafe-eat':{weekday:'1830'},'N12-pulbitmaru':{weekday:'1830'},
  'N7-1-oh-salad':{weekday:'1930'},burger:{before:30}
};
const mealUpdates={
  east1:{weekday:'0800-0900 1130-1330 1730-1900',sat:'0800-0900 1130-1330 1730-1900',sun:'0800-0900 1130-1330 1730-1900'},
  east2:{weekday:'1130-1330 1730-1900',sat:'',sun:'',holiday:''},
  big_cafe:{weekday:'1000-1900',sat:'',sun:'',holiday:''},
  east2_cafe:{weekday:'1130-1400 1730-1900'}
};
for(const x of records){
  if(orders[x.id])x.order=orders[x.id];
  if(mealUpdates[x.menu])Object.assign(x,{schedule:mealUpdates[x.menu],reviewed:'2026-12-29'});
  if(x.menu==='east2_cafe')Object.assign(x,{order:{before:30},reservation:true,note:'예약 우선 · 주말은 단체 사전 문의'});
  if(x.menu==='east1')x.note='평일 셀프라면 14:00–15:30 별도 · 주말 한식';
}
englishNotes['패컬티 클럽']='Reservations preferred. Contact for weekend groups.';
englishNotes['동맛골 학생식당']='Weekday self-service ramen 14:00–15:30. Korean meals on weekends.';
for(const [id,ko,en,weekday,sat,last,vac,tag] of [
 ['byul','별리달리','Byul Lee Dally','1030-1930',null,'',null,'찌개 덮밥 비빔밥'],
 ['table','더큰식탁','Big Table','1030-1330 1630-1900',null,'',{weekday:'1100-1330 1630-1900',sat:'1100-1400'},'돈까스 김밥 떡볶이'],
 ['hanoi','리틀하노이','Little Hanoi','1030-1430 1630-1930','','1920',null,'베트남'],
 ['camto','캠토','Camto','0800-1900','0900-1430','',{sat:''},'토스트 베이글 컵밥'],
 ['well','웰차이','Well Chai','1100-1430 1630-1900','1100-1430','',null,'중식 짜장면 짬뽕'],
 ['onigiri','오니기리와 이규동','Onigiri and Gyudon','0800-1430 1630-1930','0800-1430 1630-1730','',null,'규동 우동 돈부리'],
 ['rolling','롤링파스타','Rolling Pasta','1030-1410 1630-1930','1100-1400','1900',{sat:''},'파스타 피자 샐러드'],
 ['taco','베어스타코','Bears Taco','1030-1930','1030-1430','',null,'타코'],
 ['jesun','제순식당','Jesun','1030-1420 1630-2000','','1930',null,'제육 순두부'],
 ['soup','인생설렁탕','Insaeng Seolleongtang','1030-1420 1630-2000','','1930',null,'국밥 냉면 만두'],
 ['udon','역전우동','Yeokjeon Udon','1030-1420 1630-2000','','1920',null,'우동 돈까스 덮밥']
]){
  const menu=['jesun','soup','udon'].includes(id)?'taeul_cafe':'fclt_cafe';
  const parent=records.find(x=>x.menu===menu);
  records.push({id:'food-'+id,b:parent.b,location:parent.location,type:'식당',menu,ko,en,tag,
    schedule:{weekday,sat,sun:'',holiday:'',vac},order:last?{weekday:last}:null,reviewed:'2026-12-29'});
}
// OLEV weekday timetable, bus.kaist.ac.kr, 2026-03-01 edition.
const busDepartures=[520,535,555,575,595,610,625,645,665,685,705,760,775,795,815,835,850,865,885,905,925,940,955,975,995,1015];
const busOffsets=[0,1,3,4,5,6,7,8,9,10,11];
const busLabels=['학생식당','스포츠컴플렉스','창의학습관','의과학연구센터','클리닉','NNFC','정문','신소재공학동','KISTI','희망·다솔관','외국인교수아파트'];
for(const x of records.filter(r=>r.source===olev))x.ko='OLEV · '+busLabels[transportStops.indexOf(x.b)];
