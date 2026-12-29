// Building reference points, WGS84. OSM contributors / Mapcarta.
const buildings = {
  "N1": {"ko":"김병호 IT융합센터","en":"IT Convergence Center","point":[36.37419,127.3657]},
  "N6": {"ko":"교수회관","en":"Faculty Hall","point":[36.37464,127.36477]},
  "N7": {"ko":"기계공학동","en":"Mechanical Engineering","point":[36.37245,127.35854]},
  "N7-1": {"ko":"원자력 및 양자공학과","en":"Nuclear & Quantum Engineering","point":[36.37194,127.35897]},
  "N10": {"ko":"교양분관","en":"Undergraduate Library","point":[36.37421,127.36041]},
  "N11": {"ko":"학생식당 (카이마루)","en":"Kaimaru Cafeteria","point":[36.37384,127.35922]},
  "N12": {"ko":"북측 학생회관","en":"North Student Center","point":[36.37422,127.35981]},
  "N13": {"ko":"태울관","en":"Taeul Hall","point":[36.37309,127.35996]},
  "N13-1": {"ko":"장영신학생회관","en":"Chang Young Shin Student Center","point":[36.37318,127.36064]},
  "W1": {"ko":"응용공학동","en":"Applied Engineering","point":[36.36632,127.36147]},
  "W2": {"ko":"서측 학생회관","en":"West Student Center","point":[36.3673,127.36117]},
  "W2-1": {"ko":"인터내셔널센터","en":"International Center","point":[36.36748,127.36046]},
  "W4": {"ko":"나들/여울관","en":"Yeoul & Nadl Hall","point":[36.36682,127.35769]},
  "W4-2": {"ko":"나들관","en":"Nadl Hall","point":[36.36718,127.35726]},
  "W4-3": {"ko":"희망/다솜관","en":"Dasom & Heemang Hall","point":[36.36818,127.35714]},
  "W6": {"ko":"미르/나래관","en":"Mir & Narae Hall","point":[36.37054,127.35599]},
  "W8": {"ko":"교육지원동","en":"Educational Support","point":[36.36992,127.35973]},
  "E3": {"ko":"정보전자공학동","en":"Information Electronics","point":[36.36828,127.36477]},
  "E4": {"ko":"KI빌딩","en":"KI Building","point":[36.36818,127.36387]},
  "E5": {"ko":"교직원회관","en":"Faculty Club","point":[36.36929,127.36358]},
  "E6": {"ko":"자연과학동","en":"Natural Science","point":[36.37002,127.36453]},
  "E8": {"ko":"세종관","en":"Sejong Hall","point":[36.37117,127.36669]},
  "E9": {"ko":"학술문화관","en":"Academic Cultural Complex","point":[36.36935,127.36269]},
  "E16": {"ko":"정문술빌딩","en":"ChungMoonSoul Building","point":[36.3716,127.36191]},
  "E21": {"ko":"메디컬센터","en":"KAIST Clinic","point":[36.36943,127.36965]},
  "N25": {"ko":"산업디자인과","en":"Industrial Design","point":[36.3739,127.36223]},
  "E19": {"ko":"나노종합센터","en":"Nano Fab Center","point":[36.3683,127.3668]},
  "E11": {"ko":"창의학습관","en":"Creative Learning Building","point":[36.37037,127.36254]},
  "E14": {"ko":"본관","en":"Main Administration","point":[36.37057,127.3613]},
  "E2": {"ko":"산업경영학동","en":"Industrial Engineering","point":[36.36733,127.36433]}
};

// Additional OSM reference points. Outlying campus codes are internal IDs.
const campuses={
  main:{ko:"대전 본원",en:"Main",point:[36.3706,127.3623],addr:"대전 유성구 대학로 291",address:"291 Daehak-ro, Daejeon",zoom:16},
  munji:{ko:"문지",en:"Munji",point:[36.39328,127.39964],addr:"대전 유성구 문지로 193",address:"193 Munji-ro, Daejeon",zoom:17},
  hwa:{ko:"화암",en:"Hwaam",point:[36.40794,127.38133],addr:"대전 유성구 화암동 58-1",address:"58-1 Hwaam-dong, Daejeon",zoom:18},
  seoul:{ko:"서울",en:"Seoul",point:[37.59347,127.04630],addr:"서울 동대문구 회기로 85",address:"85 Hoegi-ro, Seoul",zoom:17}
};
for(const [code,ko,en,lat,lng,campus='main',approx=false] of [
  ['E1','정문','Main Gate',36.36584,127.36385],
  ['N0','동문','East Gate',36.37345,127.36676],
  ['N3','류근철 스포츠컴플렉스','Sports Complex',36.37258,127.36159],
  ['N4','디지털인문사회과학부동','Digital Humanities',36.37324,127.3626],
  ['N5','융합연구동','Convergence Research',36.37405,127.36353],
  ['E7','기초융합과학동','Basic Convergence Science',36.37029,127.36545],
  ['E15','대강당','Auditorium',36.37206,127.36304],
  ['E17','동측 운동장','East Field',36.36943,127.3684],
  ['E9-1','미술관','Art Museum',36.36977,127.36271],
  ['E3-5','크래프톤 SoC 빌딩','KRAFTON SoC',36.36779,127.36515],
  ['N14','사랑관','Sarang Hall',36.37378,127.35832],
  ['N16','소망관','Somang Hall',36.37381,127.3575],
  ['N17','성실관','Seongsil Hall',36.37434,127.35887],
  ['N18','진리관','Jilli Hall',36.37473,127.35916],
  ['N20','신뢰관','Silloe Hall',36.37523,127.35893],
  ['N21','지혜관','Jihye Hall',36.37588,127.35856],
  ['W3','갈릴레이관','Galilei Hall',36.36744,127.35816],
  ['W4-4','희망관','Heemang Hall',36.36848,127.35668],
  ['W9','노천극장','Outdoor Theater',36.37084,127.35798],
  ['KISTI','한국과학기술정보연구원','KISTI',36.36585,127.3594,'main',true],
  ['W11','외국인교수아파트','Faculty Apartments',36.37192,127.35611],
  ['W1-1','신소재공학과','Materials Science',36.36534,127.36116],
  ['W1-2','건설 및 환경공학과','Civil Engineering',36.36576,127.36168],
  ['W1-3','생명화학공학과','Chemical Engineering',36.36632,127.36147],
  ['E6-1','수리과학과','Mathematical Sciences',36.36946,127.36441],
  ['E6-2','물리학과','Physics',36.36986,127.36399],
  ['E6-3','생명과학과','Biological Sciences',36.36996,127.36506],
  ['E6-4','화학과','Chemistry',36.37044,127.36439],
  ['N7-2','항공우주공학과','Aerospace Engineering',36.37211,127.35831],
  ['DUCK','오리연못','Duck Pond',36.36814,127.36221],
  ['STATUE','장영실상','Jang Yeong-sil',36.36918,127.36208],
  ['BELL','석림의 종','Carillon',36.36804,127.36264],
  ['BUS1','오리연못 정류장','Duck Pond stop',36.36739,127.36265],
  ['BUS2','본관 정류장','Main Building stop',36.36992,127.36061],
  ['BUS3','대강당 정류장','Auditorium stop',36.37256,127.3631],
  ['BUS4','정문 앞 정류장','Main Gate stop',36.36571,127.36478],
  ['P1','창의학습관 인근','Near E11',36.36992,127.36316],
  ['P2','대강당 인근','Near E15',36.37228,127.3635],
  ['P3','서측 학생회관 앞','By W2',36.36724,127.36056],
  ['P4','교양분관 북측','North of N10',36.37454,127.36033],
  ['MJG','문지캠퍼스 정류장','Munji stop',36.39019,127.40008,'munji'],
  ['HW','화암생활관','Hwaam Dormitory',36.40794,127.38133,'hwa',true],
  ['SU','후생관','Student Union',37.59333,127.04564,'seoul'],
  ['S9','9호관','Building 9',37.59191,127.04769,'seoul'],
  ['SG','홍릉초등학교 정류장','Hongneung stop',37.59171,127.04577,'seoul']
]) buildings[code]={ko,en,point:[lat,lng],campus,approx};
// Munji map numbers and wing letters are public labels. MJ keys keep old links stable.
// Wing points are representative locations on the shared main-building footprint.
const munjiWings={A:'MJA',L:'MJL',R:'MJR',F:'MJF'};
for(const [code,number,ko,en,lat,lng] of [
  ['MJ1','1','대학본관','Main Building',36.39314,127.39949],
  ['MJA','1-1','행정동','Administration Wing',36.39339,127.39948],
  ['MJL','1-2','강의동','Lecture Wing',36.39318,127.39889],
  ['MJF','1-3','학부동','Faculty Wing',36.39336,127.40057],
  ['MJR','1-4','연구동','Research Wing',36.39291,127.40001],
  ['MJ2','2','진리관','Truth Hall',36.39101,127.40081],
  ['MJ3','3','창조관','Creation Hall',36.39091,127.39839],
  ['MJ4','4','식당동','Cafeteria',36.39207,127.40013],
  ['MJ5','5','기숙사','Dormitory',36.39462,127.39937],
  ['MJ6','6','연구1동','Research Building 1',36.39095,127.39664],
  ['MJ7','7','연구2동','Research Building 2',36.39230,127.39675],
  ['MJ8','8','연구3동','Research Building 3',36.39226,127.39788],
  ['MJ9','9','공동구센터실험동','Utility Tunnel Lab',36.39208,127.40110],
  ['MJ11','11','플랜트동','Plant Building',36.39271,127.39716],
  ['MJ12','12','OLEV실험동','OLEV Lab',36.39156,127.40152]
]) buildings[code]={ko,en,point:[lat,lng],campus:'munji',approx:true,number};
for(const [wing,code] of Object.entries(munjiWings))buildings[code].wing=wing;
for(const [code,b] of Object.entries(buildings)){
  b.code=code;
  b.campus ||= 'main';
  if(['W1','W4','W4-3','W6','N13','E6','E3','DUCK'].includes(code)) b.approx=true;
}
buildings['E3-1']={...buildings.E3,code:'E3-1',ko:'전산학부',en:'School of Computing'};
buildings['E3-2']={...buildings.E3,code:'E3-2',ko:'전기및전자공학부',en:'Electrical Engineering'};
