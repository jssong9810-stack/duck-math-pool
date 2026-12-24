export const WORLDS=[
 {id:'garden',name:'햇살 정원',tag:'첫 번째 수영장',answers:0,ducks:1,icon:'🌿',description:'햇살과 나뭇잎 사이, 오리들의 첫 집'},
 {id:'waterpark',name:'구름 워터파크',tag:'두 번째 수영장',answers:12,ducks:9,icon:'🛝',description:'하얀 구름과 무지개 문 사이, 하늘빛 물놀이'},
 {id:'rooftop',name:'달빛 루프탑',tag:'세 번째 수영장',answers:24,ducks:20,icon:'🌙',description:'초승달과 별빛이 반짝이는 푸른 밤의 수영장'},
 {id:'blossom',name:'벚꽃 온천',tag:'네 번째 수영장',answers:30,ducks:26,icon:'🌸',description:'꽃잎이 흩날리는 나무 아래, 분홍빛 물놀이'},
 {id:'snow',name:'눈꽃 겨울왕국',tag:'다섯 번째 수영장',answers:36,ducks:32,icon:'⛄',description:'눈사람과 이글루 사이, 함박눈 내리는 수영장'},
 {id:'space',name:'은하수 정거장',tag:'여섯 번째 수영장',answers:42,ducks:38,icon:'🪐',description:'행성과 로켓 사이, 별빛이 흐르는 우주 수영장'}
];
export const DUCK_TOTAL=43;
export const FACILITIES=[
 {id:'ring',name:'둥실 튜브',price:480,need:0,icon:'◎',file:'float_ring.glb',description:'오리가 튜브에 올라타 느긋하게 빙글빙글 돌아요.'},
 {id:'fountain',name:'춤추는 분수',price:840,need:6,icon:'⛲',file:'fountain.glb',description:'오리가 물줄기를 타고 올라갔다 첨벙 내려와요.'},
 {id:'slide',name:'구름 미끄럼틀',price:1320,need:12,icon:'〰',file:'slide.glb',description:'오리들이 줄을 서서 계단을 오르고 쏙 미끄러져요.'},
 {id:'diving',name:'폴짝 다이빙대',price:900,need:20,icon:'↗',file:'diving_board.glb',description:'조심조심 끝까지 간 뒤, 작은 포물선을 그리며 첨벙!'},
 {id:'parasol',name:'느긋한 쉼터',price:600,need:0,icon:'☂',file:'parasol_set.glb',description:'그늘 아래로 오리들이 모여 쉬어요.'},
 {id:'camera',name:'오늘의 사진관',price:720,need:18,icon:'▣',file:'observation_camera.glb',description:'오리들이 나란히 모여 기념사진 포즈를 잡아요.'},
 {id:'lantern',name:'별빛 아치',price:1080,need:40,icon:'☆',file:'lantern_arch.glb',description:'반짝이는 아치 아래로 오리들이 퍼레이드를 해요.'},
 {id:'picnic',name:'물가 피크닉',price:960,need:30,icon:'♧',file:'picnic_table.glb',description:'간식 오리들이 유난히 좋아하는 아담한 피크닉 자리.'}
];
export const EVENTS=[
 {id:'first-friends',name:'처음 만난 친구',ids:[1,2],kind:'circle',description:'기본 꽥꽥이가 새 친구에게 수영장을 한 바퀴 소개했어요.'},
 {id:'dessert',name:'떠다니는 디저트',ids:[9,10],kind:'picnic',description:'딸기우유와 수박이 만나 물 위에 달콤한 피크닉을 차렸어요.'},
 {id:'royal',name:'왕실의 오후',ids:[5,8],kind:'royal',description:'왕과 신사가 나란히 인사했어요. 왕관의 보석은 병뚜껑이래요.'},
 {id:'charging',name:'거품 충전소',ids:[4,15],kind:'bubbles',description:'거품 목욕을 하던 배터리 오리 주위에 충전 빛이 반짝였어요.'},
 {id:'garden',name:'행운의 작은 정원',ids:[6,19,20],kind:'petals',description:'클로버와 해바라기, 개구리인 척하는 오리가 꽃잎 놀이를 시작했어요.'},
 {id:'snack-club',name:'야식 탐험대',ids:[11,12,13,14],kind:'picnic',description:'달걀후라이, 팝콘, 라면, 민초가 한자리에! 메뉴 회의가 길어지고 있어요.'},
 {id:'magnet',name:'착! 자석 친구',ids:[24,25],kind:'magnet',description:'자석 오리가 다가가자 은빛 로봇 오리가 착 붙었어요.'},
 {id:'rainbow',name:'비 온 뒤 무지개',ids:[16,17,18],kind:'rainbow',description:'작은 비구름 아래로 무지개 배달부가 일곱 빛깔 길을 놓았어요.'},
 {id:'treasure',name:'수상한 보물 상자',ids:[21,22,30],kind:'treasure',description:'해적과 탐정이 택배 오리의 열쇠로 보물 상자를 열었어요.'},
 {id:'sleepover',name:'달빛 잠옷 모임',ids:[3,23,27],kind:'stars',description:'수면 모자, 마법사, 유령이 모이자 물 위에 작은 별이 떴어요.'},
 {id:'orbit',name:'수영장 우주정거장',ids:[26,28],kind:'orbit',description:'우주 오리와 8비트 오리가 수영장에 작은 궤도를 만들었어요.'},
 {id:'dressup',name:'분장실 대소동',ids:[2,29,31],kind:'hearts',description:'화장과 낙서, 정체 모를 변장이 모였어요. 거울도 헷갈릴 것 같아요.'},
 {id:'button',name:'누르지 말랬는데!',ids:[7,32],kind:'geyser',description:'물음표 오리가 빨간 버튼에 다가가자 거대한 물기둥이 솟았어요.'},
 {id:'sixseven',name:'SIX! SEVEN!',ids:[7,33],kind:'sixseven',description:'물음표 오리도 이유는 몰라요. 그냥 여섯, 일곱! 다 같이 폴짝!'},
 {id:'all33',name:'서른세 마리의 축제',ids:Array.from({length:33},(_,i)=>i+1),kind:'finale',description:'모든 오리가 모였어요. 수영장 전체가 작은 축제장이 되었어요.'},
 {id:'winter',name:'한겨울 선물 배달',ids:[34,35],kind:'stars',description:'산타 오리와 눈사람 오리가 수영장에 별빛 선물을 뿌렸어요.'},
 {id:'spring',name:'꽃과 꿀벌',ids:[36,37],kind:'petals',description:'벚꽃 오리를 따라 꿀벌 오리가 윙윙 맴돌았어요.'},
 {id:'birthday',name:'한밤의 생일 파티',ids:[38,40,42],kind:'picnic',description:'요리사가 케이크를 굽고 디제이가 노래를 틀었어요. 오늘도 생일이에요!'},
 {id:'legend',name:'전설의 친구들',ids:[39,41,43],kind:'rainbow',description:'공룡과 유니콘, 황금 천사가 만나 무지개를 띄웠어요.'},
 {id:'all43',name:'마흔세 마리의 대축제',ids:Array.from({length:43},(_,i)=>i+1),kind:'finale',description:'마흔세 마리가 모두 모였어요. 끝까지 해낸 친구를 위한 진짜 마지막 축제예요!'}
];
export const SPECIALS=[{id:21,need:18},{id:23,need:24},{id:25,need:30},{id:26,need:36},{id:32,need:54},{id:33,need:67}];
export const GROUPS=[[2,3,9,10],[4,15,5,8],[6,19,20,7],[11,12,13,14],[24,25,16,17],[18,21,22,30],[23,26,27,28],[29,31,32,33],[34,35,36,37],[38,39,40],[41,42],[43]];
export const SAVE_KEY='duck-math-pool-v1';

export const SNACK_PRICE=50, SHOW_PRICE=200;
// 하트 1~5단계에 필요한 누적 간식 수 (한 마리 15개 = 물방울 750개)
export const LOVE_STEPS=Object.freeze([1,3,6,10,15]);
export const MOODS=Object.freeze([
 {id:'sunset',kind:'sky',icon:'🌇',name:'노을 하늘',price:800},
 {id:'night',kind:'sky',icon:'🌌',name:'별이 뜬 밤하늘',price:1200},
 {id:'mint',kind:'water',icon:'🟢',name:'민트색 물',price:400},
 {id:'pink',kind:'water',icon:'🌸',name:'분홍색 물',price:600},
 {id:'violet',kind:'water',icon:'🔮',name:'보라색 물',price:800},
 {id:'gold',kind:'water',icon:'✨',name:'황금색 물',price:1500},
]);
