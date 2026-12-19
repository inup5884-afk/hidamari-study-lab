// Native atlas bounds and chin anchors keep each portrait aligned with the shared clothes.
window.FriendRoster = [
  ['iris','アイリス','#c7ace2',25,24,434,425,239,320,'🦋'],
  ['michelle','ミシェル','#ff99b9',441,25,828,430,644,322,'📖'],
  ['rio','リオ','#d1c2d8',833,22,1245,382,1059,341,'⚙️'],
  ['celine','セリーヌ','#fbc899',10,432,415,827,242,734,'💎'],
  ['noir','ノワール','#742f62',416,436,841,825,652,735,'♠'],
  ['shion','シオン','#473155',844,436,1242,827,1071,733,'⚜️'],
  ['etoile','エトワール','#ff7bac',2,840,432,1235,249,1139,'⭐'],
  ['fiona','フィオナ','#b3bd91',433,838,834,1238,647,1141,'🌿'],
  ['arca','アルカ','#c991db',836,839,1253,1206,1072,1159,'🪐'],
  ['leo','レオ','#f78730',3,0,411,381,233,364,'⚡'],
  ['kyle','カイル','#c1bddd',412,0,800,380,623,362,'🌙'],
  ['yuto','ユウト','#513744',801,0,1192,380,1012,365,'📚'],
  ['haru','ハル','#f8b583',1193,0,1596,380,1415,360,'♫'],
  ['ryu','リュウ','#393055',1597,0,1983,405,1808,363,'🪶'],
  ['aqua','アクア','#cbaae9',0,402,402,776,228,757,'💧'],
  ['gai','ガイ','#c62f44',403,399,814,779,635,761,'🔥'],
  ['sora','ソラ','#aacaff',815,401,1199,780,1023,757,'☁️'],
  ['ren','レン','#71704a',1200,398,1597,781,1422,762,'🧪'],
  ['yulios','ユリオス','#432b49',1598,405,1983,779,1808,765,'♦']
].map(([id,name,tone,x,y,right,bottom,cx,cy,charm],i)=>({
  id,name,tone,x,y,right,bottom,cx,cy,charm,boy:i>=9,level:i<9?12+i*2:11+(i-9)*2
}));

// A separate portrait keeps the secret guest outside the exam atlas and its ordering.
window.FriendRoster.push({
  id:'takuya',name:'タクヤ',tone:'#262338',boy:true,level:1,secret:true,
  sprite:'takuya',x:0,y:13,right:400,bottom:400,cx:201,cy:388
});
