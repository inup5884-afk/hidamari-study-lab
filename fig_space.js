// Geometry illustrations. The solid views are schematic; labels carry the
// measurements. Arcs, angles, rotations and Cartesian points use actual values.
(() => {
  'use strict';
  const rad = a => a * Math.PI / 180;
  const at = (x,y,r,a) => [x+r*Math.cos(rad(a)), y-r*Math.sin(rad(a))];
  const polygon = pts => 'M'+pts.join('L')+'Z';
  function arc(x,y,r,start,degrees){
    const cmd = span => 'A'+r+' '+r+' 0 '+(span>180?1:0)+' 0 ';
    const from = 'M'+at(x,y,r,start);
    if(degrees===360)return from+cmd(180)+at(x,y,r,start+180)+cmd(180)+at(x,y,r,start);
    return from+cmd(degrees)+at(x,y,r,start+degrees);
  }
  const wedge = (x,y,r,start,angle) => arc(x,y,r,start,angle)+'L'+x+' '+y+'Z';

  // These sketches depend on the exact givens in non-parametric items. A
  // replacement question with the same number must not inherit an old sketch.
  const flatPrompts={
    1:"2点を結ぶ最短の部分を何という？",
    2:"1つの点から一方の方向にのみ延びる直線を何という？",
    3:"まっすぐに両方向へ延びる図形を何という？",
    4:"2直線が交わってできる、向かい合う2つの角を何という？",
    5:"平行な2直線を一直線が横切るとき、位置が同じ側の角は？",
    6:"平行な2直線の間で、Z字に見える位置の角は？",
    7:"2つの角の和が180°の関係を何という？",
    8:"2つの角の和が90°の関係を何という？",
    9:"角の大きさを表す単位は？",
    10:"1周を360°とするとき、直角は何度？",
    11:"1周の半分の角の大きさは？",
    12:"2本の半直線が1点で出会う図形を何という？",
    13:"角の頂点は何を指す？",
    14:"角ABCの頂点はどの点？",
    15:"105°の角は何という角？",
    16:"65°の角は何という角？",
    17:"二等辺三角形の頂角が40°なら底角は？",
    18:"平行な2直線と1本の横断線でできる角は全部で何個か",
    19:"1つの角を2つの等しい角に分ける半直線を何という？",
    20:"直線に対して傾きが同じ直線の関係は？",
    21:"直線に対して90°で交わる関係は？",
    22:"三角形の3つの内角の和は？",
    23:"多角形の外角の和は？",
    24:"四角形に引ける対角線は何本？",
    25:"2直線が垂直に交わるときできる4つの角は？",
    26:"平行線の間の距離はどの部分でも？",
    27:"同じ平面で、2直線がそれぞれ同じ直線と直角に交わるとき、2直線の関係は？",
    28:"2直線が平行なとき、同位角の大きさは？",
    29:"2直線が平行なとき、錯角の大きさは？",
    30:"点から直線に下ろす最短の線分と直線の関係は？",
    31:"点から直線に下ろした垂線が交わる点の呼び方は？",
    32:"三角形の頂点から対辺に下ろした垂線を何という？",
    33:"長方形の4辺のうち向かい合う辺の関係は？",
    34:"長方形の隣り合う辺の関係は？",
    35:"平行四辺形の向かい合う辺は？",
    36:"向かい合う1組の辺だけが平行な四角形を何という？",
    37:"平行線と横断線で、同側の内角2つの和は？",
    38:"2直線が平行でないとき、1本の横断線が作る同位角は？",
    39:"垂直な2直線の一方と鋭角40°をなす直線が、もう一方となす鋭角は？",
    40:"平行な直線a、bがある。直線cがaと直角に交わるとき、cとbの関係は？",
    41:"長方形の2本の対角線の長さは？",
    42:"ひし形の2本の対角線の関係は？",
    43:"正方形は、長方形のうち4つの辺の長さがすべて？",
    44:"平面上で直線lに平行な別の直線は、lと？",
    45:"作図で長さや角の大きさを写すときに使う道具は？",
    46:"図形を一定方向に等しいだけ動かす移動は？",
    47:"図形を一定の点のまわりに回す移動は？",
    48:"直線を軸として図形を裏返す移動は？",
    49:"図形を平行移動したとき、元の図形と変わるものは？",
    50:"回転移動で変わらないのは？",
    51:"対称移動後の図形と元の図形は？",
    52:"対称移動の軸上の点は、移動後どこに移る？",
    53:"点Aを点Bに重ねる平行移動の向きは？",
    54:"右向きの矢印を、点Oのまわりに180°回すと先はどちらか",
    55:"線対称な図形で、対称の軸で折ったとき重なり合う点を何という？",
    56:"平行移動で頂点(1,2)が(4,2)に移ったときの移動量は？",
    57:"平行移動で頂点(2,5)が(2,1)に移ったときの移動量は？",
    58:"原点を中心に反時計回りに90°回転した点(3,0)の像は？",
    59:"原点中心に180°回転した点(2,0)の像は？",
    60:"x軸に関する対称移動で点(3,2)の像は？",
    61:"y軸に関する対称移動で点(3,2)の像は？",
    62:"原点に関する対称移動で点(2,-1)の像は？",
    63:"図形を一定の角度だけ回すとき、動かさずに固定する点を何という？",
    64:"図形を折り返して裏返すとき、折り目になる直線を何という？",
    65:"平行移動・回転移動・対称移動の3つに共通して保存されるものは？",
    66:"点Oのまわりに180°だけ回転する移動を、特に何移動という？",
    67:"点(2, 3)を右に4、下に1だけ平行移動した点の座標は？",
    68:"線分を対称移動すると長さは？",
    69:"同じ直線lについて対称移動を2回続けると、図形はどうなる？",
    70:"点を回転移動で動かすとき、中心との距離は？",
    71:"線分ABの垂直二等分線上の点は？",
    72:"角の二等分線上の点は？",
    73:"コンパスと定規で基本的な図形を作ることを何という？",
    74:"垂直二等分線を作図するとき、同じ半径の円弧を描く中心は？",
    75:"与えられた角と同じ大きさの角を別の場所に作るには？",
    76:"三角形の3辺の垂直二等分線が1点で交わるとき、その点から3つの頂点までの距離は？",
    77:"三角形の3つの角の二等分線が1点で交わるとき、その点から3つの辺までの距離は？",
    78:"円の中心と円周上の点を結ぶ線分は？",
    79:"円周上の2点を結ぶ線分は？",
    80:"円の中心を通る直径は弦のうち？",
    81:"線分ABの垂直二等分線は、線分ABのどの点を通る？",
    82:"60°の角に角の二等分線を引くと、分かれた1つの角は何度？",
    83:"点Pから直線lまでの距離を表す線分はどれ？",
    84:"線分ABと同じ長さの線分を写すとき、コンパスを開く幅は？",
    85:"直線lに平行で、点Pを通る直線の作図の基本は？",
    86:"線分ABの中点Mを作図するとき、使う基本作図は？",
    87:"直線l上にない点Pを通るlの垂線を作図するとき、最初にすることは？",
    88:"1辺ABから正方形を作図するとき、AとBからABに対して引く線は？",
    89:"線分の垂直二等分線を作図するとき、コンパスで描く円弧の半径は線分の長さに対してどうする？",
    90:"円弧を描く道具は？",
    91:"角の大きさを測る道具は？",
    92:"定規とコンパスで60°を作図するとき、もとにする図形は？",
    93:"直線上の点を通る垂線を作図することは、その点での何°の角の二等分線と同じ？",
    94:"同じ大きさの2つの円が点Pで外から接するとき、2つの中心とPは？",
    95:"円をかくとき、コンパスを開く幅は円のどの長さと同じ？",
    113:"おうぎ形の面積公式（半径r、中心角n°）は？",
    114:"おうぎ形の弧の長さの公式（半径r、中心角n°）は？",
    115:"半径を固定して中心角だけ広げたとき面積は？",
    116:"半径が2倍になると面積（同じ角度）は？",
    117:"半径を3倍にすると円の面積は何倍？",
    118:"円周は直径dを使うとどう表せる？",
    119:"直径6cmの円の半径は？",
    127:"同じ半径で中心角が2倍なら弧の長さは？",
    128:"おうぎ形の周りの長さは、弧の長さと何の和？",
    131:"円と1点だけで交わる直線を何という？",
    132:"接線と半径が接点でなす角は？",
    133:"円の外の点から引ける接線は？",
    134:"円の中心から弦に垂線を下ろすと、弦はどう分けられる？",
    135:"円の外の点Pから円に2本の接線を引くとき、Pから2つの接点までの長さの関係は？",
    136:"直径の長さは半径の何倍？",
    137:"おうぎ形で、2本の半径が作る角を何という？",
    138:"円と直線の共有点が0個のとき、その直線はどうか",
    139:"中心が同じで半径の長さが違う円を何という？",
    140:"円周上の1点で接線は何本引ける？",
    141:"円の外部にある点と中心の距離は、半径より？",
    142:"円の接線と、接点を通る半径とが作る角は何度？",
    143:"接線上の点（接点以外）は円に対して？",
    144:"半径5cmの円で、中心から4cmの点は円に対して？",
    145:"半径5cmの円で、中心から5cmの点は？",
    146:"半径5cmの円で、直径の両端から引いた2本の接線の関係は？",
    147:"円の内部の点からその円に引ける接線は？",
    148:"円周上の2点A, Bを結ぶ線分ABと、AからBまでの円周の部分をそれぞれ何という？",
    149:"円の中心と円周上の点を結ぶ半径は、円周と何点共有する？",
    150:"円の中心を通る弦を特に何という？"
  };
  const solidPrompts={
    119:"一つの面を水平に置いた立方体を真上から見ると？",
    120:"底面の直径4cm、高さ6cmの縦向きの円柱を正面から見ると？",
    121:"正面から見た球の形は？",
    122:"底面を水平に置いた正五角柱を真上から見ると？",
    123:"底面が1辺3cmの正三角形で高さ5cmの三角柱の側面1つはどんな形？",
    124:"底面を下に置いた三角柱を真上から見ると？",
    125:"頂点が底面中心の真上にある四角錐を正面から見ると？",
    126:"底面が正六角形の縦向きの正六角柱を真上から見ると？",
    127:"長方形を1辺の周りに1回まわした立体は？",
    128:"半円を直径の周りにまわした立体は？",
    129:"直角三角形を、直角をはさむ一辺を軸にまわすと？",
    130:"縦5cm、横3cmの長方形を縦の辺を軸に1回転させた円柱の体積は？",
    131:"縦6cm、横2cmの長方形を縦の辺を軸に1回転させた円柱の側面積は？",
    132:"底辺3cm、高さ4cmの直角三角形を高さの辺を軸に1回転させた円錐の体積は？",
    133:"3辺が5cm・12cm・13cmの直角三角形を12cmの辺を軸に回転させた円錐の側面積は？",
    134:"上底2cm・下底5cm・高さ4cmの直角台形を高さの辺を軸に1回転させた立体は？",
    135:"1辺3cmの正方形を1辺を軸に1回転させた円柱の底面積は？",
    136:"長方形を1辺を軸に1回転させた円柱を、軸に垂直な平面で切った切り口は？",
    137:"直角三角形を直角をはさむ1辺を軸に1回転させた円錐を、軸を含む平面で切った切り口は？",
    138:"縦6cm・横4cmの長方形を縦の辺を軸に1回転させた円柱の底面の直径は？",
    139:"直方体で向かい合う面の、平行でない2辺は？",
    140:"立方体で1つの辺とねじれの位置にある辺は何本？",
    141:"直方体で1つの辺に平行な辺は、自分以外に何本？",
    142:"立方体で1頂点に集まる2辺は？",
    143:"直線ℓが平面Pに垂直なとき、平面P上でℓと交わる直線とℓのなす角は？",
    144:"同じ直線上にない異なる3点を通る平面はいくつ？",
    145:"直方体でAの真上がE、Bの真上がFのとき底辺ABとEFは？",
    146:"直方体で1つの面に垂直な面はいくつ？",
    147:"空間で交わらず平行でもない2直線は？",
    148:"立方体で1つの頂点に集まる面の数はいくつ？",
    149:"三角柱の底面の1辺とねじれの位置にある辺は何本？",
    150:"奥の壁に正対して立てかけ、足元が壁から離れた梯子の支柱と壁・床の交線は？"
  };
  window.StudyFigures?.register((item,solved,k) => {
    const solid = /^nyushi_sugaku_kukan-\d{3}$/.test(item.id);
    if(!solid && !/^kiso_sugaku_heimen-\d{3}$/.test(item.id))return null;
    const q=item.prompt,no=Number(item.id.slice(-3));
    if(no<1||no>150||typeof q!=='string')return null;
    if((q.match(/\d+(?=cm)/g)||[]).some(n=>+n<1||+n>99))return null;
    const {line,path,circle,text,arrow,ink,blue,warm,mint,gold,pale}=k;
    const light='#9dbacb',sea='#c0f3e6',tint='#c1e3f9',white='#fff';
    const dot=(x,y,c=ink)=>circle(x,y,3.4,c,c,1);
    const dash=(x,y,u,v,c=light)=>line(x,y,u,v,c,1.8,true);
    const square=(x,y,size=8)=>path('M'+x+' '+(y-size)+'h'+size+'v'+size,mint,'none',1.9);
    const tag=(x,y,s,c=ink)=>text(x,y,s,c,15);
    const join=(a,b,c=ink,w=2.5)=>line(...a,...b,c,w);
    const out=(svg,alt,hint,why)=>({svg,alt,caption:solved&&why?why:hint});
    const row=(x,y,c,s)=>line(x,y,x+13,y,c,4)+text(x+22,y,s,c,15,'start');
    const ellipse=(x,y,r,h,stroke,fill='none')=>path('M'+(x-r)+' '+y+'a'+r+' '+h+' 0 1 1 '+(2*r)+' 0a'+r+' '+h+' 0 1 1 '+(-2*r)+' 0Z',stroke,fill,2);
    const angle=(x,y,start,span,r=20,c=blue)=>path(wedge(x,y,r,start,span),c,c===warm?gold:c===mint?sea:pale,1.8);
    const tri=(left,right,apex)=>path(polygon([left,right,apex]),ink,pale);
    const ifDone=s=>solved?s:'';
    const pi=n=>(n===1?'':n)+'π';
    // The rectangle keeps the actual circumference : height ratio. Its green
    // edge is exactly as tall as the seam on the cylinder alongside it.
    function cylinderNet(r,h,turned=false){
      const factor=Math.min(128/(2*Math.PI*r),64/h);
      const radius=r*factor,w=2*Math.PI*radius,height=h*factor;
      const left=203-w/2,right=203+w/2,top=64-height/2,bottom=64+height/2;
      const circumference=pi(2*r),x=54-radius,y=54+radius,e=Math.max(4,radius*.36);
      const rim='M'+x+' '+bottom+'a'+radius+' '+e+' 0 0 ';
      const s=path('M'+x+' '+top+'V'+bottom+'H'+y+'V'+top+'Z',ink,gold)+
        ellipse(54,top,radius,e,blue,white)+line(54,top,y,top,blue,2.4)+circle(54,top,2,blue,blue,1)+
        ellipse(54,bottom,radius,e,'none',gold)+
        path(rim+'1 '+(radius*2)+' 0',blue,'none',1.7,true)+
        path(rim+'0 '+(radius*2)+' 0',blue,'none',2.7)+
        line(y,top,y,bottom,mint,3.5)+tag(54,118,'半径 '+r+'cm',blue)+
        arrow(92,64,125,64,warm,3)+
        path(polygon([[left,top],[right,top],[right,bottom],[left,bottom]]),mint,gold,3.5)+
        line(left,top,right,top,blue,3.5)+line(left,bottom,right,bottom,blue,3.5)+
        tag(203,17,'円周 '+circumference+'cm',blue)+tag(203,64,'側面',ink)+
        tag(right+24,54,'高さ',mint)+tag(right+24,74,h+'cm',mint)+
        tag(205,118,circumference+' × '+h+' = '+pi(2*r*h)+'cm²',warm);
      return out(s,'円柱の側面を開いた長方形。横は底面の円周'+circumference+'cm、縦は高さ'+h+'cm。',
        turned?'回す前の横 '+r+'cm が半径。開いた側面の横は底面の円周になる。':
          '青い辺は底面を1周した長さ。直径 '+(2*r)+'cm に π をかけるよ。');
    }
    // A base is blue, a perpendicular height green and a slant length orange.
    const rimHeight=(r,h)=>Math.min(15,r*.32,h*.2);
    function roundSolid(x,y,r,h,cone=false,slant=false,side=false){
      const e=rimHeight(r,h),a=y-h/2,b=y+h/2;
      const base='M'+(x-r)+' '+b+'a'+r+' '+e+' 0 0 1 '+(2*r)+' 0';
      const front='M'+(x-r)+' '+b+'a'+r+' '+e+' 0 0 0 '+(2*r)+' 0';
      const edge=cone?'L'+x+' '+a:'V'+a+'H'+(x-r);
      let s=path(front+edge+'Z',ink,side?gold:pale);
      if(!cone)s+=ellipse(x,a,r,e,ink,white);
      s+=ellipse(x,b,r,e,'none',solved&&!side?tint:'#e5f3fd')+
        path(base,blue,'none',1.9,true)+path(front,blue,'none',2.5);
      if(slant)s+=line(x,a,x+r,b,warm,3.5);
      else s+=dash(x,b,x,a,mint)+dot(x,a,mint)+ifDone(square(x,b));
      return s+line(x,b,x+r,b,blue,3.4)+dot(x,b,blue);
    }
    function sphere(x,y,r,withRadius=true){
      return circle(x,y,r,ink,pale)+path(arc(x,y,r,199,124)+'Q'+x+' '+(y+r*.4)+' '+at(x,y,r,199),'none',tint)+
        path('M'+(x-r)+' '+y+'a'+r+' '+(r*.31)+' 0 0 1 '+(2*r)+' 0',blue,'none',1.8,true)+
        path('M'+(x-r)+' '+y+'a'+r+' '+(r*.31)+' 0 0 0 '+(2*r)+' 0',blue,'none',2)+
        circle(x-r*.44,y-r*.52,r*.13,'none',white)+(withRadius?line(x,y,x+r,y,warm,3)+dot(x,y,warm):'');
    }
    function pyramid(x,compare=false){
      const pts=[[x-73,117],[x+34,117],[x+73,80],[x-34,80]],t=[x,compare?31:14];
      let guide='';
      if(compare){
        const upper=pts.map(([a,b])=>[a,b-67.5]);
        guide=path(polygon(upper),warm,'none',1.8,true)+pts.map((p,i)=>dash(...p,...upper[i],warm)).join('');
      }
      return guide+path(polygon([pts[0],t,pts[2],pts[1]]),ink,pale)+
        path(polygon([t,pts[2],pts[1]]),ink,tint)+
        path(polygon(pts),'none',solved?sea:'#e3f4ff')+join(pts[0],pts[1],blue,3)+join(pts[1],pts[2],blue,3)+
        path('M'+pts[2]+'L'+pts[3]+'L'+pts[0],blue,'none',2,true)+dash(...pts[3],...t);
    }
    // In the net, arc length = base circumference, even for reflex angles.
    function coneNet(radius,slant,findAngle){
      const theta=360*radius/slant,x=232,y=66,r=51,start=90-theta/2;
      const s=roundSolid(67,55,25+radius/slant*25,67,true,true,true)+
        tag(65,118,'底半径 '+radius+'cm',blue)+tag(130,24,'母線 '+slant+'cm',warm)+
        arrow(132,69,164,69,light)+circle(x,y,r,light,'none',1.4)+
        path(wedge(x,y,r,start,theta),warm,solved?gold:pale)+
        path(arc(x,y,r,start,theta),blue,'none',3.8)+dot(x,y,warm)+
        (findAngle?tag(x,y-36,solved?theta+'°':'?',ink):'');
      return out(s,'底半径'+radius+'cm、母線'+slant+'cmの円錐と広げた側面。',
        'オレンジは母線。青い弧を底面のふちに合わせよう。',
        findAngle?'青い弧は円周の '+radius+'/'+slant+'。中心角も 360° × '+radius+' ÷ '+slant+'。':
          '扇形の面積は、弧 '+pi(2*radius)+' × 半径 '+slant+' ÷ 2。');
    }
    if(solid){
      let m=q.match(/^底辺(\d+)cm・高さ(\d+)cmの三角形を底面、長さ(\d+)cmの三角柱の体積は？$/);
      if(m){
        const [,a,b,c]=m.map(Number);
        const h=Math.max(27,Math.min(68,b/a*86)),dx=Math.min(55,24+c*2),dy=28;
        const A=[16,115],B=[105,115],T=[55,115-h],D=[16+dx,115-dy],E=[105+dx,115-dy],F=[55+dx,115-h-dy];
        const key=solved?row(174,24,blue,'底辺 '+a+'cm')+row(174,49,mint,'高さ '+b+'cm')+
          row(174,74,warm,'長さ '+c+'cm')+tag(236,109,'底面積 '+(a*b/2)+'cm²',blue):
          row(176,33,blue,'底辺 '+a+'cm')+row(176,68,mint,'高さ '+b+'cm')+row(176,103,warm,'長さ '+c+'cm');
        const s=path(polygon([A,D,F,T]),ink,'#eef9ff')+path(polygon([T,F,E,B]),ink,tint)+
          path(polygon([A,B,T]),blue,solved?gold:pale)+line(55,115,...T,mint,2.5,true)+square(55,115,7)+
          join(A,B,blue,3.5)+join(B,E,warm,3.5)+key;
        return out(s,'手前の三角形は底辺'+a+'cm、高さ'+b+'cm。柱の長さ'+c+'cm。',
          '手前の三角形が底面。緑の高さと柱の長さを区別しよう。','黄色の三角形は '+a+' × '+b+' ÷ 2。柱の長さ '+c+' をかけよう。');
      }
      m=q.match(/^半径(\d+)cm高さ(\d+)cmの(円柱|円錐)の(体積|側面積)は？$/);
      if(m){
        const r=+m[1],h=+m[2],cone=m[3]==='円錐',side=m[4]==='側面積';
        if(cone&&side)return null;
        if(side&&solved)return cylinderNet(r,h);
        const ry=Math.max(34,Math.min(82,68*Math.sqrt(h/(2*r)))),rx=Math.max(18,Math.min(65,45*Math.sqrt(2*r/h)));
        const y=65-ry/2,e=rimHeight(rx,ry);
        let s='';
        if(solved&&cone)s=path('M'+(87-rx)+' '+(y+ry)+'v-'+ry+'a'+rx+' '+e+' 0 0 1 '+(2*rx)+' 0v'+ry,warm,'none',1.8,true)+
          path('M'+(87-rx)+' '+y+'a'+rx+' '+e+' 0 0 0 '+(2*rx)+' 0',warm,'none',1.8,true);
        s+=roundSolid(87,65,rx,ry,cone,false,side);
        if(solved&&!cone){
          for(const t of ry<50?[.5]:[1/3,2/3])s+=path('M'+(87-rx)+' '+(y+ry*t)+'a'+rx+' '+e+' 0 0 0 '+(2*rx)+' 0',blue,'none',1.5,true);
        }
        if(solved)s+=row(171,22,blue,'半径 '+r+'cm')+row(171,49,mint,'高さ '+h+'cm')+
          tag(235,81,'底面積 '+pi(r*r)+'cm²',blue)+tag(235,109,pi(r*r)+' × '+h+(cone?' ÷ 3':''),warm);
        else s+=row(174,35,blue,'半径 '+r+'cm')+row(174,67,mint,'高さ '+h+'cm');
        return out(s,'半径'+r+'cm、高さ'+h+'cmの'+m[3]+'。緑の破線は底面に垂直。',
          side?'黄色の側面を切って平らに広げてみよう。':'青は底面の半径。緑の破線が高さ。',
          cone?'円錐の体積は、同じ底面と高さの円柱（破線）の3分の1。':'同じ円が高さの分だけ重なるよ。底面積 × 高さで求めよう。');
      }
      m=q.match(/^底面積(\d+)cm²、高さ(\d+)cmの四角錐の体積は？$/);
      if(m){
        const s=pyramid(89,solved)+dash(89,solved?31:14,89,98.5,mint)+dot(89,98.5,mint)+ifDone(square(89,98.5))+
          row(173,solved?28:42,blue,'底面積 '+m[1]+'cm²')+row(173,solved?63:80,mint,'高さ '+m[2]+'cm')+
          ifDone(tag(237,102,m[1]+' × '+m[2]+' ÷ 3',warm));
        return out(s,'底面積'+m[1]+'cm²、高さ'+m[2]+'cmの四角錐。','高さは頂点から底面にまっすぐ下ろした長さ。','破線の角柱と底面も高さも同じ。四角錐の体積はその3分の1。');
      }
      m=q.match(/^半径(\d+)cmの球の(体積|表面積)は？$/);
      if(m){
        const volume=m[2]==='体積';
        const s=sphere(88,68,53)+row(168,48,warm,'半径 '+m[1]+'cm')+
          tag(228,85,solved?(volume?'4πr³ ÷ 3':'4πr²'):(volume?'中身の大きさ':'表面の広さ'),blue);
        return out(s,'半径'+m[1]+'cmの球。中心を通る円を青で表示。','中心から表面までが半径 r。',volume?'球の体積は半径の3乗を使う。':'球の表面積は半径が同じ円の面積の4倍。');
      }
      m=q.match(/^底半径(\d+)cm、?母線(\d+)cmの円錐の(展開図の中心角|側面積)は？$/);
      if(m&&+m[1]>0&&+m[1]<+m[2])return coneNet(+m[1],+m[2],m[3]==='展開図の中心角');
      m=q.match(/^底面の周(\d+)cm高さ(\d+)cmの角柱の側面積は？$/);
      if(m){
        const w=+m[1],h=+m[2],ww=Math.min(200,76*w/h),hh=ww*h/w,x=140-ww/2,y=71-hh/2;
        let s=path('M'+x+' '+y+'h'+ww+'v'+hh+'h-'+ww+'Z',ink,solved?gold:pale);
        for(let i=1;i<4;i++)s+=dash(x+ww*i/4,y,x+ww*i/4,y+hh);
        s+=line(x,y,x+ww,y,blue,3)+line(x+ww,y,x+ww,y+hh,mint,3)+
          tag(140,y-14,'底面の周 '+w+'cm',blue)+tag(x+ww+35,71,h+'cm',mint);
        return out(s,'四角柱の側面を開いた例。横'+w+'cm、高さ'+h+'cm。','側面を開いた例。破線は折り目。','底面の周の長さと高さをかけよう。');
      }
      m=q.match(/^底面が一辺(\d+)cmの正方形で4側面の高さがすべて(\d+)cmの四角錐の側面積は？$/);
      if(m){
        const a=+m[1],h=+m[2],r=53/(1+2*h/a),len=r*2*h/a;
        let s=path('M'+(84-r)+' '+(68-r)+'h'+(2*r)+'v'+(2*r)+'h-'+(2*r)+'Z',ink,white);
        for(const deg of [0,90,180,270])s+='<g transform="rotate('+deg+' 84 68)">'+
          path(polygon([[84-r,68-r],[84+r,68-r],[84,68-r-len]]),blue,solved?gold:pale)+'</g>';
        s+=dash(84,68-r,84,68-r-len,mint)+row(159,44,blue,'底面の辺 '+a+'cm')+row(159,83,mint,'側面の高さ '+h+'cm');
        return out(s,'正方形の各辺に底辺'+a+'cm、高さ'+h+'cmの三角形が付く展開図。','中央の白い正方形は底面。','三角形1枚の面積を求めて、4枚分にしよう。');
      }
      return solidPrompts[no]===q?spatialRelations():null;
    }

    function spatialRelations(){
      const x=87,cy=42;
      const frame=(n)=>{
        const start=n===4?45:90,R=n===4?62:61;
        const pts=Array.from({length:n},(_,i)=>[x+R*Math.cos(rad(start+360*i/n)),cy-26*Math.sin(rad(start+360*i/n))]);
        const low=pts.map(([a,b])=>[a,b+58]);
        let s='';
        for(let i=0;i<n;i++){
          const j=(i+1)%n;
          if(pts[i][0]<pts[j][0])s+=path(polygon([pts[i],pts[j],low[j],low[i]]),ink,i%2?pale:tint);
        }
        for(let i=0;i<n;i++){
          const j=(i+1)%n;
          if(pts[i][0]>pts[j][0]){
            s+=dash(...low[i],...low[j]);
            if(pts[(i+n-1)%n][0]>pts[i][0])s+=dash(...pts[i],...low[i]);
          }
        }
        return s+path(polygon(pts),ink,solved?gold:pale);
      };
      const views=[
        [119,4,true,'正方形'],[120,0,false,'長方形'],[121,0,false,'円'],
        [122,5,true,'正五角形'],[123,3,false,'長方形'],[124,3,true,'三角形'],
        [125,0,false,'三角形'],[126,6,true,'正六角形']
      ];
      const v=views.find(row=>row[0]===no);
      if(v){
        const [,n,top,answer]=v,side=no===123;
        let s=n?frame(n):no===120?roundSolid(87,68,33,84):no===121?sphere(85,68,48,false):pyramid(86);
        const label=top?'真上から':side?'側面の形':'正面から';
        if(side)s=path('M63 36L87 13L111 36V116H63Z',ink,pale)+line(63,36,111,36,blue,3)+
          line(111,36,111,116,mint,3)+tag(40,36,'3cm',blue)+tag(138,77,'5cm',mint);
        if(no===120)s+=line(54,110,120,110,blue,3)+tag(159,107,'直径 4cm',blue)+tag(148,63,'6cm',mint);
        s+=tag(240,31,label)+tag(240,109,solved?answer:'？',warm);
        if(!solved)s+=top?arrow(240,51,240,85):arrow(258,80,219,58);
        else if(answer==='円')s+=circle(240,68,23,warm,gold);
        else if(answer==='長方形')s+=path('M225 45H255V91H225Z',warm,gold);
        else if(answer==='三角形')s+=path('M240 45L270 90H210Z',warm,gold);
        else s+=path(polygon(Array.from({length:n},(_,i)=>at(240,68,25,(n===4?45:90)+360*i/n))),warm,gold);
        return out(s,'立体の見取り図。'+(side?'側面に注目。':label+'見た形を考える。'),top?'上から見て、重なる辺を考えよう。':side?'底面の一辺と柱の高さに注目。':'奥行きをなくして、輪郭をたどろう。',side?'側面は'+answer+'。':label+'見ると'+answer+'。');
      }
      // Profile to the right of the rotation axis. Only reveal the result on review.
      const turns=[
        [127,'rect'],[128,'half'],[129,'tri'],[130,'rect',3,5],[131,'rect',2,6],
        [132,'tri',3,4],[133,'tri',5,12,13],[134,'trap',5,4,2],[135,'rect',3,3],
        [136,'rect'],[137,'tri'],[138,'rect',4,6]
      ];
      const turn=turns.find(row=>row[0]===no);
      if(turn){
        const [,kind,w,h,extra]=turn,a=63,b=106,width=w?76*w/h:48,top=kind==='trap'?76*extra/h:width;
        if(solved&&no===131)return cylinderNet(w,h,true);
        let s=kind==='half'?path('M63 30A38 38 0 0 1 63 106Z',blue,pale):
          path(polygon([[a,b],[a+width,b],[a+(kind==='tri'?0:top),30],[a,30]]),blue,pale);
        s+=line(a,12,a,114,mint,3)+path('M39 22C36 11 91 11 86 22Q82 27 71 25M76 20L71 25L78 29',warm);
        if(w)s+=tag(a+width/2,120,w+'cm',blue)+tag(34,69,h+'cm',mint);
        else s+=tag(35,69,'軸',mint);
        if(extra)s+=kind==='trap'?tag(114,19,'2cm',blue):tag(111,61,'13cm',blue);
        s+=arrow(166,68,190,68,light);
        if(!solved)s+=tag(251,51,'緑の軸で',mint)+tag(251,84,'1回転',warm);
        else if(kind==='half')s+=sphere(250,68,44,false);
        else if(kind==='trap')s+=path('M228 33L200 98A50 14 0 0 0 300 98L272 33Z',ink,pale)+ellipse(250,33,22,9,blue,white)+ellipse(250,98,50,14,blue);
        else {
          const radius=w?Math.min(52,Math.max(22,width)):40;
          s+=roundSolid(250,68,radius,78,kind==='tri',!!extra);
          if(no===136)s+=ellipse(250,68,radius,10,warm,gold);
          if(no===137)s+=path('M210 107L250 29L290 107Z',warm,gold);
          if(no===138)s+=line(250-radius,107,250+radius,107,warm,3.5);
        }
        const reason={
          130:'横の3cmが半径。底面積 9π に高さ5をかける。',
          132:'底辺の3cmが半径。底面積 9π × 高さ4 ÷ 3。',
          133:'母線は斜辺の13cm。側面積は π × 半径5 × 母線13。',
          135:'軸から外の辺までの3cmが半径。底面積は π × 3²。',
          136:'軸に垂直に切ると、底面と同じ円が現れる。',
          137:'軸を通る切り口では、左右の斜めの辺の長さが同じ。',
          138:'横の4cmは半径。直径はその2倍。'
        };
        return out(s,'元の平面図形を左側の緑の軸のまわりに回す。','軸から横に測った長さに注目しよう。',reason[no]||'軸から離れた点が円を描くよ。');
      }
      const width=[140,142,148].includes(no)?63:102;
      const A=[56,115],B=[56+width,115],C=[103+width,82],D=[103,82],E=[56,52],F=[56+width,52],G=[103+width,19],H=[103,19];
      const box=path(polygon([A,B,C,G,H,E]),ink,pale)+path(polygon([B,C,G,F]),ink,tint)+
        path(polygon([E,F,G,H]),ink,white)+dash(...A,...D)+dash(...D,...C)+dash(...H,...D);
      const a=join(A,B,blue,4),mark=(u,v)=>join(u,v,warm,4);
      const edgeHint='青とオレンジの辺を延ばすと、交わるかな？';
      switch(no){
        case 139:case 147:
          return out(box+a+mark(F,G),'手前下の横辺と、上面の奥へ向かう辺。',edgeHint,'同じ平面にのらず、平行でもない2直線。');
        case 140:
          return out(box+a+ifDone(mark(E,H)+mark(F,G)+mark(C,G)+mark(D,H)),'立方体の手前下の辺が青。','青の辺と交わる辺や平行な辺を除こう。','上の奥行き方向の2本と奥の縦2本。');
        case 141:
          return out(box+a+ifDone(mark(E,F)+mark(H,G)+mark(D,C)),'直方体の手前下の辺が青。','青と同じ向きの辺を探そう。','上面に2本、底面の奥に1本。');
        case 142:
          return out(box+a+mark(A,E)+ifDone(square(56,115,13)),'手前左下の頂点から伸びる2辺。','手前の面だけを取り出して見よう。','正方形の隣り合う2辺は直角。');
        case 143:case 144:{
          const points=no===144;
          const s=path('M54 115L109 55H270L215 115Z',blue,pale)+tag(224,70,'P',blue);
          return out(s+(points?dot(124,73)+dot(113,96)+dot(191,91):line(96,88,223,88,blue)+line(159,14,159,88,warm)+dot(159,88)+tag(179,25,'ℓ',warm)+ifDone(square(159,88,12))),
            points?'平面上の一直線に並ばない3点。':'平面Pと直線ℓ。','面を斜めから見た図。',points?'3点でできる三角形が面を決める。':'垂線は足を通る面上の直線と直角になる。');
        }
        case 145:
          return out(box+a+mark(E,F)+tag(39,115,'A')+tag(174,119,'B')+tag(40,50,'E')+tag(177,57,'F'),'ABの真上にEFがある。','四角形ABFEに注目しよう。','ABとEFは長方形の向かい合う辺。');
        case 146:
          return out(box+path(polygon([E,F,G,H]),blue,tint)+ifDone(path(polygon([E,F,B,A]),warm,gold)),'青い上面を基準にした直方体。','青い面と辺を共有する面を探そう。','オレンジの手前の面と、奥・左右の面。');
        case 148:
          return out(box+dot(...F,warm)+ifDone(mark(E,F)+mark(F,G)+mark(F,B)),'手前右上の頂点を強調した立方体。','印のついた点に触れる面を数えよう。','上面・手前・右の面が集まる。');
        case 149:
          return out(frame(3)+line(34.17,113,139.83,113,blue,4)+ifDone(path('M34.17 55L87 16L139.83 55M87 16V74',warm,'none',3.5)),
            '底面の一辺を青で示した三角柱。','青と交わる辺や平行な辺を除こう。','上の三角形に2本、奥に縦の辺が1本。');
        case 150:{
          let s=path('M47 16H226V82H47Z',light,pale)+path('M47 82H226L276 120H97Z',light,white)+
            line(47,82,226,82,blue,4)+tag(78,47,'壁')+tag(232,104,'床');
          for(let i=1;i<=5;i++)s+=line(122+i*8,21+i*15,151+i*8,21+i*15,ink,2);
          return out(s+line(122,21,170,111,warm,4)+line(151,21,199,111,ink,4),'壁に立てかけた梯子。青が壁と床の境目。','支柱の足元は壁から離れている。','支柱は青い線と交わらず、平行でもない。');
        }
      }
      return null;
    }

    // Flat geometry. Only given measurements are labeled before the answer.
    const sector=(x,y,r,d,arcOnly=false)=>{
      const base=circle(x,y,r,light,white,1.8);
      const slice=d===360?circle(x,y,r,blue,solved?gold:pale):path(wedge(x,y,r,0,d),blue,arcOnly?white:solved?gold:pale);
      return base+slice+line(x,y,x+r,y,blue,3)+path(arc(x,y,r,0,d),arcOnly?warm:blue,'none',arcOnly?4:2.5)+dot(x,y);
    };
    const sec=q.match(/^(?:半径(\d+)cm、)?中心角(\d+)°の(?:おうぎ形の|扇形の|扇形は、)?(面積は|弧の長さは|円全体の何分のいくつ)？$/);
    if(sec&&+sec[2]>0&&+sec[2]<=360){
      const [,r,d,ask]=sec,edge=ask==='弧の長さは';
      let s=sector(90,68,53,+d,edge)+tag(225,67,'中心角 '+d+'°',ink);
      if(r)s+=tag(225,34,'半径 '+r+'cm',blue);
      let a=360,b=+d;
      while(b)[a,b]=[b,a%b];
      const parts=360/a,fraction=parts===1?'1':(+d/a)+'/'+parts;
      if(solved){
        if(parts<=12)for(let i=1;i<parts;i++){
          if(i*a!==+d)s+=dash(...at(90,68,10,i*a),...at(90,68,52,i*a),light);
        }
        s+=tag(225,101,d+' ÷ 360 = '+fraction,warm);
      }
      return out(s,(r?'半径'+r+'cm、':'')+'中心角'+d+'°の扇形。',edge?'オレンジの弧は円周のどれだけかな？':'色のついた部分を円全体と比べよう。',
        r?(edge?'円周 '+pi(2*r)+'cm':'円の面積 '+pi(r*r)+'cm²')+' に中心角の割合 '+fraction+' をかける。':'1周360°のうち'+d+'°。約分すると '+fraction+'。');
    }
    if(flatPrompts[no]!==q)return null;
    const C=circle(144,68,48,ink,pale),O=dot(144,68),radius=line(144,68,192,68,blue,3);
    const base=line(52,111,260,111),vline=dash(139,111,139,26,mint);
    const rect=path('M82 27H238V109H82Z',ink,pale);
    const cross=line(65,32,255,32)+line(65,103,255,103)+line(122,123,198,12,ink);
    const slope=Math.atan2(111,76)*180/Math.PI,u=198-20*76/111,v=122+20*76/111;
    const oblique=path('M53 109L107 27H244L190 109Z',ink,pale);
    const arcAB=path(arc(144,68,48,30,120),warm,'none',4),chord=line(...at(144,68,48,30),...at(144,68,48,150),blue,3);
    const rays=(degrees,divide=false)=>{
      const x=147,y=109;
      return angle(x,y,0,degrees,31)+line(x,y,260,y)+line(x,y,...at(x,y,94,degrees))+
        (divide?line(x,y,...at(x,y,101,degrees/2),warm,3):'')+dot(x,y);
    };
    const coord=/^.*?\((\d+), ?(-?\d+)\)/.exec(q);
    switch(no){
      case 1:case 2:case 3:{
        const l=no===3,r=no!==1;
        return out((l?arrow(160,68,55,68):line(83,68,160,68,blue)+dot(83,68))+
          (r?arrow(160,68,265,68):line(160,68,237,68,blue)+dot(237,68)),
          'まっすぐな線の端を点や矢印で表示。','点は端、矢印はその先も続く印。','端の点が何個あるかで区別しよう。');
      }
      case 4:
        return out(path('M66 115L254 21M66 21L254 115',ink)+angle(160,68,-26.565,53.13,36)+angle(160,68,153.435,53.13,36,warm),
          '交差する直線と向かい合う2つの角。','色のついた2か所に注目。','向かい合う角の大きさは等しい。');
      case 5:case 6:case 18:case 28:case 29:case 37:case 85:{
        const z=no===6||no===29||no===85,inside=no===37;
        let s=cross;
        if(no!==18)s+=angle(u,32,z?180:inside?180+slope:0,inside?180-slope:slope,20)+angle(v,103,0,slope,20,warm);
        if(no===85)s+=dot(u,32)+tag(u-23,19,'P')+tag(268,102,'l');
        return out(s,'2本の平行線を1本の直線が横切る図。','上と下の交点を見比べよう。',no===18?'交点1つにつき4個の角ができる。':inside?'片方を移すと一直線の角になる。':'青とオレンジの角は同じ大きさ。');
      }
      case 38:
        return out(line(62,32,255,32)+line(65,117,255,79)+line(122,123,198,12)+angle(u,32,0,slope,19)+angle(135.795,102.84,11.31,slope-11.31,20,warm),
          '平行ではない2直線に横断線を引いた例。','色のついた2つの角を比べよう。');
      case 7:case 8:case 39:case 93:{
        const full=no===7||no===93,d=no===93?90:full?58:40,x=144,y=106;
        const s=angle(x,y,0,d,34)+angle(x,y,d,(full?180:90)-d,34,warm)+line(x,y,259,y)+
          line(x,y,full?45:x,full?y:17)+line(x,y,...at(x,y,86,d));
        return out(s+(no===39?tag(208,86,'40°',blue)+tag(169,53,solved?'50°':'？',warm):''),'ひとつの角を青とオレンジの2つに分けた図。',
          '2つの角を合わせて考えよう。',no===39?'2つで直角。オレンジの角は 90° − 40° ＝ 50°。':full?'一直線が作る角は180°。':'直角は90°。');
      }
      case 9:case 12:case 13:case 14:case 15:case 16:case 19:case 72:case 82:case 91:{
        const degrees=no===15?105:no===16?65:60;
        let s=rays(degrees,[ 19,72,82 ].includes(no));
        if(no===14){
          s+=dot(...at(147,109,94,60))+dot(260,109);
          if(solved)s+=tag(209,25,'A')+tag(133,117,'B',warm)+tag(274,110,'C');
          return out(s,'2本の線と3つの点。','2本の線が出会う点はどこかな？','角の名前の真ん中の文字が頂点を表すよ。');
        }
        if(no===15||no===16){
          s+=tag(84,65,degrees+'°',blue)+ifDone(dash(147,109,147,14,mint)+square(147,109,13));
          return out(s,degrees+'°の開きを示した角。','直角と比べてみよう。',no===15?'緑の破線の90°より大きく、180°より小さいので鈍角。':'緑の破線の90°より小さく、0°より大きいので鋭角。');
        }
        if(no===82){
          s+=tag(84,65,'60°',blue);
          if(solved)s+=angle(147,109,30,30,31,warm)+tag(206,49,'30°',warm)+tag(227,88,'30°',blue);
          return out(s,'60°の角を同じ大きさに分けた図。','2つの角は同じ大きさ。','60° ÷ 2 ＝ 30°。どちらも30°になるよ。');
        }
        if(no===72)s+=dot(...at(147,109,63,30),warm)+ifDone(dash(201.56,77.5,201.56,109,mint)+dash(201.56,77.5,174.28,61.75,mint));
        return out(s,'同じ点から2本の線が伸びる図。','2本の線が作る開きに注目。',no===72?'2辺に垂線を下ろして比べよう。':'角の大きさは線の開きで決まる。');
      }
      case 10:case 11:{
        const d=no===10?90:180;
        const s=solved?sector(91,68,53,d)+(no===10?line(38,68,91,68,blue)+line(91,68,91,121,blue):'')+
          tag(224,48,'360° ÷ '+360/d)+tag(224,84,'= '+d+'°',warm):sector(160,68,53,d);
        return out(s,'円の一部を色で表示。','1周を何等分した角かな？','1周360°を'+360/d+'等分した1つ分。');
      }
      case 17:{
        const left=at(160,23,98,250),right=at(160,23,98,290);
        return out(tri(left,right,[160,23])+angle(160,23,250,40,23,warm)+tag(220,39,'40°',warm)+
          tag(104,109,solved?'70°':'？',blue)+tag(217,109,solved?'70°':'？',blue)+
          ifDone(angle(...left,0,70,18)+angle(...right,110,70,18)+dash(160,23,160,left[1],mint)),
          '頂角が40°の二等辺三角形。','下の2つの角は同じ大きさ。','残りを2等分。（180° − 40°）÷ 2 ＝ 70°。');
      }
      case 20:case 26:case 27:case 40:case 44:{
        let s=path('M59 34H259M59 101H259',blue);
        if(no===26)s+=dash(110,34,110,101,mint)+dash(210,34,210,101,mint);
        if(no===27||no===40)s+=line(140,13,140,122)+square(140,101)+ifDone(square(140,42));
        if(no===40)s+=tag(40,35,'a')+tag(40,101,'b')+tag(159,17,'c');
        if(no===44)s+=tag(44,34,'l');
        return out(s,'上下に伸びる2本の直線。','左から右へ、2本の線の間隔を見よう。','平行な2直線の間隔はどこでも一定。');
      }
      case 21:case 25:
        return out(line(74,68,246,68)+line(160,15,160,121,blue)+square(160,68,16),'縦横に交わる2本の直線。','小さな四角の印に注目。','向かいの角も隣の角も90°。');
      case 22:
        return out(tri([61,110],[260,110],[122,23])+angle(61,110,0,54.96)+angle(260,110,147.77,32.23,24,warm)+angle(122,23,234.98,92.79,23,mint)+
          ifDone(dash(56,23,255,23,blue)+angle(122,23,180,54.98,23)+angle(122,23,327.77,32.23,23,warm)),
          '三角形の3つの内角を色で表示。','色のついた3つの角に注目。','破線と底辺は平行。同じ色の角は等しく、上に並べると180°。');
      case 23:{
        let s=rect;
        for(const [x,y,t] of [[82,27,90],[238,27,0],[238,109,270],[82,109,180]]){
          s+=line(x,y,...at(x,y,17,t),warm,2)+angle(x,y,t-90,90,14,warm);
        }
        return out(s,'長方形の各辺を延ばして外側に作った角。','長方形の例。角ごとに進む向きが変わるよ。','一周すると向きはもとに戻る。');
      }
      case 24:case 33:case 34:case 41:{
        const s=no===41||no===24&&solved?path('M82 27L238 109M82 109L238 27',warm):no===34?path('M82 27H238V109',warm,'none',4):
          no===33?path('M82 27H238M82 109H238',blue,'none',4):dot(82,27)+dot(238,109);
        return out(rect+s,'長方形とその辺・頂点。',no===24?'隣り合わない頂点を結んでみよう。':'色のついた線の位置や長さに注目。');
      }
      case 30:case 31:case 32:case 83:case 87:{
        let s=base+dot(139,26)+tag(120,21,'P')+tag(273,111,'l');
        if(no===32)s+=tri([52,111],[260,111],[139,26]);
        if(no===87)s+=ifDone(path(arc(139,26,92,223,94),blue)+dash(139,26,139,111,mint));
        else s+=vline+dot(139,111,mint)+ifDone(square(139,111,11));
        if(no===30||no===83)s+=line(139,26,220,111,light);
        return out(s,'点Pと下の直線。',no===87?'点Pから直線上の2点まで同じ距離を取ろう。':'点Pの真下の位置に注目。','点から直線までの距離は、垂線の長さ。');
      }
      case 35:case 36:
        return out((no===35?oblique:path('M53 109L107 27H214L244 109Z',ink,pale))+
          path(no===35?'M107 27H244M53 109H190':'M107 27H214M53 109H244',blue,'none',4),
          '上と下に向かい合う辺を青で強調。','青い2辺を左右に延ばしてみよう。');
      case 42:
        return out(path('M60 68L160 17L260 68L160 119Z',ink,pale)+line(60,68,260,68,blue)+line(160,17,160,119,warm)+ifDone(square(160,68,12)),'ひし形の頂点どうしを結んだ図。','2本の線が出会うところに注目。');
      case 43:case 88:
        return out(path('M114 110V22H202V110Z',blue,pale)+line(114,110,202,110,warm,3)+tag(98,111,'A')+tag(218,111,'B')+ifDone(square(114,110,12)),
          'ABを一辺とする正方形。','ABとほかの辺を比べてみよう。');
    }

    switch(no){
      case 46:case 49:case 53:case 65:{
        const s=tri([41,108],[104,108],[58,55])+path('M196 81H259L213 28Z',blue,solved?gold:pale)+
          arrow(109,96,186,82,warm);
        return out(s+(no===53?tag(57,38,'A')+tag(191,24,'B')+dash(58,55,213,28):''),'左の三角形を右上へずらした例。','2つの三角形の頂点を見比べよう。','向きや形を変えずに、どの点も同じだけ動く。');
      }
      case 47:case 50:case 54:case 63:case 66:case 70:{
        const pointer=no===54;
        let s=pointer?arrow(186,68,254,68,blue)+ifDone(arrow(134,68,66,68,warm)):
          tri([198,39],[254,39],[198,68])+path('M122 97H66L122 68Z',warm,gold);
        s+=path(arc(160,68,36,0,180),mint,'none',2,true)+path('M119 60L124 68L130 60',mint)+dot(160,68)+tag(160,86,'O');
        if(no===70)s+=dash(160,68,198,68)+dash(160,68,122,97);
        return out(s,'Oを中心に半回転する図。','点Oは動かさずに考えよう。','半回転ではOをはさんで反対側に移る。');
      }
      case 48:case 51:case 52:case 55:case 64:case 68:case 69:{
        let s=dash(160,10,160,126,mint)+tag(176,20,'l')+dash(98,36,222,36)+
          line(98,36,59,101,blue,3)+line(222,36,261,101,warm,3);
        if(no!==68)s+=path('M98 36L160 77L59 101Z',blue,pale)+path('M222 36L160 77L261 101Z',warm,gold);
        s+=dot(98,36,blue)+dot(222,36,warm)+ifDone(dot(160,77,mint));
        return out(s,'緑の破線をはさんで向かい合う2つの形。','緑の破線で折り重ねてみよう。','破線から同じ距離にある点どうしが重なる。');
      }
      case 56:case 57:case 58:case 59:case 60:case 61:case 62:case 67:{
        const x=+coord[1],y=+coord[2],u=+item.id.slice(-3);
        const destination={56:[4,2],57:[2,1],58:[-y,x],59:[-x,-y],60:[x,-y],61:[-x,y],62:[-x,-y],67:[x+4,y-1]};
        if(!destination[u])return null;
        const [a,b]=destination[u];
        const dy=Math.max(0,b,y),low=Math.min(0,b,y),r=Math.min(22,88/(dy-low),121/Math.max(x,Math.abs(a)));
        const origin=u===59?80:68+(dy+low)*r/2,pt=(p,t)=>[148+p*r,origin-t*r];
        let s='';
        for(let p=-Math.floor(125/r);p<=Math.floor(125/r);p++)s+=line(148+p*r,15,148+p*r,121,tint,1.2);
        for(let t=-Math.floor((120-origin)/r);t<=Math.floor((origin-15)/r);t++)s+=line(20,origin-t*r,276,origin-t*r,tint,1.2);
        s+=arrow(16,origin,286,origin,u===60?mint:ink,1.9)+arrow(148,123,148,12,u===61?mint:ink,1.9)+
          tag(302,origin,'x')+tag(134,18,'y')+dot(...pt(x,y),blue);
        const rotation=u===58||u===59;
        if(solved&&rotation){
          const t=u===58?90:180;
          s+=path(arc(148,origin,x*r,0,t-7),warm)+arrow(...at(148,origin,x*r,t-7),...pt(a,b),warm)+dot(...pt(a,b),warm);
        }else if(solved||u<58)s+=arrow(...pt(x,y),...pt(a,b),warm,2.5)+dot(...pt(a,b),warm);
        return out(s,'1目盛り1の座標平面。青い出発点は（'+x+'，'+y+'）。','1目盛りは1。青が出発点。',
          (rotation?'原点との距離を変えずに回転。':'横がx座標、縦がy座標。')+'移動先は（'+a+'，'+b+'）。');
      }
      case 45:case 71:case 73:case 74:case 81:case 84:case 86:case 89:case 90:{
        const s=line(92,68,228,68)+dot(92,68)+dot(228,68)+tag(76,69,'A')+tag(245,69,'B')+
          path(arc(92,68,79,-44,88),blue)+path(arc(228,68,79,136,88),warm);
        const show=no===71||no===81||solved;
        return out(s+(show?dash(160,12,160,124,mint)+dot(160,68,mint):'')+
          (no===71?dot(160,27,mint)+ifDone(path('M92 68L160 27L228 68',mint)):''),'線分ABの両側から描いた同じ大きさの円弧。','2本の円弧が出会うところに注目。','同じ開きで描いた円弧の交点はAとBから等距離。');
      }
      case 75:
        return out(rays(60)+'<g transform="translate(-126 0)">'+rays(60)+'</g>','離れた場所に同じ開きの角を描いた例。','同じ開きの角を写そう。');
      case 76:case 77:{
        const inside=no===77,s=tri([88,107],[232,107],[160,11]);
        const y=inside?71:86;
        const lines=inside?'M160 11V107M88 107L192.73 54.64M232 107L127.27 54.64':'M160 107V12M124 59L188 107M196 59L132 107';
        return out(s+path(lines,blue,'none',1.6,true)+dot(160,y,warm)+ifDone(inside?circle(160,y,36,warm,'none',2):path('M88 107L160 86L232 107M160 86V11',warm,'none',2)),
          '三角形の中の3本の破線が1点で交わる。',inside?'交点から各辺へ下ろす垂線を考えよう。':'交点から各頂点までを比べよう。');
      }
      case 92:
        return out(tri([107,112],[213,112],[160,20.2])+angle(107,112,0,60,26)+tag(155,94,'60°'),'60°の角を作る図。','3つの辺の長さを見比べよう。');
      case 94:
        return out(circle(115,69,45,blue,pale)+circle(205,69,45,warm,gold)+dot(115,69)+dot(205,69)+dot(160,69)+tag(160,33,'P')+ifDone(line(85,69,235,69,mint)),
          '点Pだけで接する同じ大きさの2つの円。','黒い3点の並び方を見よう。');
      case 113:case 114:case 128:case 137:
        return out(sector(107,68,52,108,no===114||no===128)+tag(132,86,'r',blue)+tag(123,46,no===137?'？':'n°'),
          '円の中に描いた扇形。','2本の青い線と円周の一部に注目。','弧の長さと扇形の面積は、どちらも中心角に比例する。');
      case 115:case 116:case 117:case 127:{
        const full=no===117,grow=full||no===116,edge=no===127;
        return out(sector(83,68,grow?(full?17:25.5):51,full?360:50,edge)+arrow(147,68,173,68,light)+sector(234,68,51,full?360:grow?50:100,edge),
          grow?'半径を大きくした図。':'中心角を大きくした図。','左から右へ、変わる部分を比べよう。',grow?'面積は半径の2乗に比例する。':'弧の長さと面積は中心角に比例する。');
      }
      case 78:case 95:case 149:
        return out(C+radius+O+dot(192,68,blue),'中心から円周までを青く表示。','青い線の両端を見てみよう。');
      case 79:case 134:case 148:
        return out(C+chord+(no===148?arcAB+tag(89,35,'A')+tag(199,35,'B'):no===134?O+line(144,68,144,44,warm)+ifDone(square(144,52)):''),
          '円周上の2点を青い線で結んだ図。','青の線分と円周の位置に注目。');
      case 80:case 118:case 119:case 136:case 150:{
        const s=C+line(96,68,192,68,blue,3)+O;
        return out(s+(no===80?chord:no===118?tag(144,49,'d'):no===119?tag(144,49,'6cm'):'')+ifDone(line(144,68,192,68,warm,3)),
          '円の中心を通り、両端が円周上にある線分。','真ん中の点は円の中心。','中心から両端までの長さは同じ。');
      }
      case 131:case 132:case 140:case 142:case 143:case 146:{
        const s=C+O+line(144,68,144,116,blue)+dot(144,116,warm);
        return out(s+(no===140&&!solved?'':line(46,116,263,116,warm))+
          (no===143?dot(238,116)+tag(238,98,'P'):no===146?line(46,20,263,20,warm)+line(144,20,144,68,blue)+tag(235,45,'半径 5cm',blue):'')+
          ifDone(square(144,116,11)), '円のいちばん下の点と半径。','円のふちの印に注目。','接線は接点を通る半径と直角に交わる。');
      }
      case 133:case 135:case 147:{
        const p=no===147?171:240,connect=no===135||solved&&no===133;
        let s=C+O+dot(p,68,warm)+tag(p+13,57,'P');
        if(connect)for(const d of [-60,60]){
          const a=at(144,68,48,d);
          s+=line(p,68,...a,warm)+dot(...a,warm)+ifDone(line(144,68,...a,blue));
        }
        return out(s,'円と点P。','点Pを通り、円と1点で出会う直線を考えよう。','接点への半径は接線に垂直になる。');
      }
      case 138:
        return out(C+line(224,15,224,121,warm),'円と縦の直線。','円と直線の間を見てみよう。');
      case 139:
        return out(C+circle(144,68,26,blue,white)+O,'大きさの違う2つの円と中心の点。','黒い点から2つの円のふちまでを比べよう。');
      case 141:case 144:case 145:{
        const r=no===141?7:no===144?4:5,x=144+r*9.6;
        return out(C+O+line(144,68,x,68,warm)+dot(x,68,warm)+tag(Math.max(209,x+14),55,'P',warm)+
          (r===7?'':tag(253,82,'半径 5cm',blue)+tag(253,106,'OP '+r+'cm',warm))+tag(129,68,'O'),
          '円の中心Oから点Pまでの距離と半径を比べる図。','中心からの距離と半径を比べよう。');
      }
    }
    return null;
  });
})();
