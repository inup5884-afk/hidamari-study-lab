// Entrance exam geometry. Match the full question rather than relying on pack order.
(() => {
  'use strict';
  const rad = degrees => degrees * Math.PI / 180;
  const polar = ([x,y], r, deg) => [x+r*Math.cos(rad(deg)), y+r*Math.sin(rad(deg))];
  const between = ([x,y], [u,v], t=.5) => [x+(u-x)*t, y+(v-y)*t];
  const xy = ([x,y]) => x.toFixed(2)+' '+y.toFixed(2);

  window.StudyFigures?.register((item, solved, kit) => {
    if (!/^nyushi_sugaku_(?:zukei|soji)-\d+$/.test(item.id)) return null;
    const {ink,blue,mint,warm,pale,gold,line,path,circle,text,arrow} = kit;
    const p = item.prompt;
    const answer = solved ? item.answer : '？';
    const result = (svg,alt,caption,solution) => ({svg,alt,caption: solved ? solution : caption});
    const edge = (a,b,color=ink,w=2.5,dash=false) => line(...a,...b,color,w,dash);
    const poly = (points,fill=pale,stroke=ink,w=2.5) => path('M'+points.map(xy).join('L')+'Z',stroke,fill,w);
    const dot = (a,color=ink) => circle(...a,2.4,color,color,1);
    const arc = (o,r,a,b,color=blue,w=2.5) => path('M'+xy(polar(o,r,a))+'A'+r+' '+r+' 0 0 1 '+xy(polar(o,r,b)),color,'none',w);
    const label = (at,dx,dy,value,color=ink) => text(at[0]+dx,at[1]+dy,value,color);
    const right = ([x,y],r=9) => path('M'+xy([x,y-r])+'h'+r+'v'+r,mint,'none',2);
    function ticks(a,b,n) {
      const t = Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
      let signs = '';
      for(let j=0;j<n;j++){
        const m = polar(between(a,b),(j-(n-1)/2)*5,t);
        signs += edge(polar(m,5,t+90),polar(m,5,t-90),ink,2);
      }
      return signs;
    }
    let m;

    if ((m = p.match(/^正(\d+)角形の(内角の和|1内角|1外角)は？$/))) {
      const n = +m[1], mode = m[2], step = 360/n;
      if (n<3 || n>24) return null;
      const vertices = Array.from({length:n},(_,i)=>polar([76,68],53,-90+step/2+step*i));
      let svg = poly(vertices);
      if (mode === '内角の和') {
        if (solved) for (let i=2;i<n-1;i++) svg += edge(vertices[0],vertices[i],mint,1.5);
        svg += text(222,45,'正'+n+'角形',blue,17)+text(222,85,solved?'三角形 '+(n-2)+' 個':'内角の和 ？',warm,17);
        return result(svg,'正'+n+'角形の内角','内角は各頂点の内側にある角。','1つの頂点から対角線を引くと、三角形が'+(n-2)+'個。');
      }
      const outer = mode==='1外角', vertex = [213,39];
      const next = polar(vertex,62,step);
      svg += circle(...vertices[0],5,warm,gold,2.5)+edge([148,39],vertex)+edge(vertex,next);
      if (outer) svg += edge(vertex,[300,39],mint,2,true);
      svg += arc(vertex,37,outer?0:step,outer?step:180,warm,4)
        +text(222,117,(outer?'外角 ':'内角 ')+answer,warm,16);
      return result(svg,'正'+n+'角形の頂点を拡大した図','右は印をつけた頂点の拡大図。',outer?'外角の和360°を'+n+'等分する。':'内角は180°から外角を引いた角。');
    }
    if ((m=p.match(/^三角形の2角が(\d+)°と(\d+)°なら残りは？$/)) ||
        (m=p.match(/^三角形の外角が(\d+)°。となりでない内角が(\d+)°なら、もう1つは？$/))) {
      const outer=p.includes('外角'), left=outer?+m[2]:+m[1], rightAngle=outer?180-m[1]:+m[2];
      if (left<=0 || rightAngle<=0 || Math.max(left,rightAngle)>=90) return null;
      const a=1/Math.tan(rad(left)), b=1/Math.tan(rad(rightAngle)), h=Math.min(74,165/(a+b));
      const x=outer?66:160-h*(a+b)/2;
      const A=[x,106], B=[x+h*(a+b),106], C=[x+h*a,106-h];
      let svg=poly([A,B,C])+arc(A,18,-left,0)+arc(B,18,outer?180+rightAngle:180,outer?360:180+rightAngle,blue)
        +arc(C,16,rightAngle,180-left,warm)+label(A,-19,-14,left+'°',blue)+label(C,0,-14,answer,warm);
      if(outer) svg+=edge(B,[283,106],mint,2,true);
      svg+=label(B,outer?41:20,-16,(outer?m[1]:m[2])+'°',blue);
      return result(svg,'三角形の頂点と角度','オレンジの角を求めよう。',outer?'外角は、となり合わない2つの内角の和。':'3つの内角の和が180°になる。');
    }
    if (p==='四角形の3角が80°、95°、110°なら残りは？') {
      const A=[110,108], B=[210,108], D=polar(A,87,-80);
      const t=B[1]-D[1]-(B[0]-D[0])*Math.tan(rad(25));
      const C=polar(B,t/(Math.sin(rad(85))+Math.cos(rad(85))*Math.tan(rad(25))),-85);
      let svg=poly([A,B,C,D])+arc(A,16,-80,0)+arc(B,16,180,275)+arc(C,16,95,205)+arc(D,16,25,100,warm);
      if (solved) svg+=edge(A,C,mint,2,true);
      svg+=label(A,-24,-4,'80°',blue)+label(B,25,-4,'95°',blue)+label(C,30,1,'110°',blue)+label(D,-24,-1,answer,warm);
      return result(svg,'3つの内角が分かる四角形','オレンジの角が分からない角。','対角線で三角形が2つ。内角の和は360°。');
    }
    if ((m=p.match(/^平行線の1組の同位角。一方が(\d+)°なら他方は？$/))) {
      const a=+m[1];
      if (a<40||a>80) return null;
      const top=[160+25/Math.tan(rad(a)),43], bottom=[320-top[0],93];
      let svg=line(52,43,268,43)+line(52,93,268,93)+edge(polar(bottom,34,180-a),polar(top,34,-a),mint)
        +arc(top,22,-a,0,blue)+arc(bottom,22,-a,0,warm)
        +label(top,51,-16,a+'°',blue)+label(bottom,51,-16,answer,warm);
      if (solved) svg+=edge(polar(top,21,-a/2),polar(bottom,21,-a/2),mint,1.5,true);
      return result(svg,'平行な2本の線と、それを横切る直線','2つの交点の右上の角に注目。','平行線では同じ位置の角が等しい。');
    }
    if ((m=p.match(/^弧に対する中心角(\d+)°の円周角は？$/))) {
      const a=+m[1], O=[101,68], A=polar(O,54,90-a/2), B=polar(O,54,90+a/2), C=[101,14];
      if (a<20 || a>180) return null;
      const svg=circle(...O,54,ink,'white')+poly([C,A,B],pale,'none')+edge(C,A)+edge(C,B)
        +edge(O,A,blue)+edge(O,B,blue)+dot(O,blue)+arc(O,15,90-a/2,90+a/2,blue)
        +arc(C,24,90-a/4,90+a/4,warm,4)+arc(O,54,90-a/2,90+a/2,mint,solved?6:4)
        +text(230,46,'中心角 '+a+'°',blue)+text(230,87,'円周角 '+answer,warm);
      return result(svg,'同じ弧を見込む中心角と円周角','緑の弧の両端と、角の頂点に注目。','同じ弧を見込む円周角は中心角の半分。');
    }

    // A representative pair of squares or cubes. The grid appears only after answering.
    if ((m=p.match(/^(?:相似図形の辺の比|相似立体の辺の比|相似な図形で辺の比|相似比（小:大）)(\d+):(\d+)の(面積比|体積比)は？$/)) ||
        (m=p.match(/^相似比(\d+):(\d+)の小の面積(\d+)cm²なら大は？$/))) {
      const a=+m[1], b=+m[2], volume=m[3]==='体積比', area=p.includes('小の面積');
      if (!a || a>b || b>12) return null;
      function model(x,n,color) {
        const l=(volume?62:82)*n/b;
        const A=[x-l*(volume ? .72 : .5),58+l*(volume ? .65 : .5)], B=[A[0]+l,A[1]];
        const C=[B[0],B[1]-l], D=[A[0],A[1]-l];
        let svg=poly([A,B,C,D],pale,color,2);
        const back=([u,v])=>[u+l*.44,v-l*.30];
        if (volume) svg+=poly([D,C,back(C),back(D)],'white',color,2)+poly([C,B,back(B),back(C)],gold,color,2);
        if (solved) for (let j=1;j<n;j++) {
          const t=j/n, top=between(D,C,t), rightEdge=between(B,C,t);
          svg+=edge(top,between(A,B,t),color,1)+edge(rightEdge,between(A,D,t),color,1);
          if (volume) svg+=edge(top,back(top),color,1)+edge(rightEdge,back(rightEdge),color,1)
            +edge(between(D,back(D),t),between(C,back(C),t),color,1)+edge(between(C,back(C),t),between(B,back(B),t),color,1);
        }
        return svg;
      }
      let svg=model(61,a,blue)+model(259,b,mint)+text(160,25,'辺の比')+text(160,54,a+' : '+b,ink,18);
      if (area) svg+=text(61,117,m[3]+'cm²',blue)+text(259,117,answer,warm);
      else svg+=text(160,84,m[3],warm)+text(160,107,answer,warm,16);
      return result(svg,(volume?'立方体':'正方形')+'の辺の比が'+a+'対'+b,
        (volume?'立方体':'正方形')+'の例で比べよう。',volume?'縦・横・高さに同じ比を使うので3乗。':'縦・横に同じ比を使うので面積の比は2乗。');
    }
    if ((m=p.match(/^相似比(\d+):(\d+)で(短い辺|小の周)(\d+)cmなら(?:長い辺|大の周)は？$/)) ||
        (m=p.match(/^相似な三角形で対応辺が(\d+)cmと(\d+)cmのとき、小:大の比は？$/))) {
      const a=+m[1], b=+m[2], perimeter=m[3]==='小の周', ratio=!m[3];
      if (!a || a>=b) return null;
      const triangle=(x,k,color,legend)=>{
        const A=[x-54*k,96], B=[x+54*k,96], C=[x-16*k,96-78*k];
        return poly([A,B,C],pale,perimeter?color:ink)+edge(A,B,color,4)+text(x,114,legend,color);
      };
      const svg=triangle(68,a/b,blue,(perimeter?'周 ':'')+(ratio?a:m[4])+'cm')
        +triangle(252,1,warm,(perimeter?'周 ':'')+(ratio?b+'cm':answer))
        +text(160,36,'辺の比')+text(160,60,ratio?answer:a+' : '+b,ink,17);
      return result(svg,'対応する辺をそろえた相似な三角形',perimeter?'周は三角形を囲む3辺の合計。':'下の辺どうしが対応している。',perimeter?'周の長さも対応する辺と同じ割合で変わる。':'長さの比は、小さい方から順に並べる。');
    }

    const conditions = [
      '3辺が順に等しい2つの三角形は？',
      '2つの三角形で、2辺とその間の角が順に等しければ？',
      '2つの三角形の3角がそれぞれ等しいとき、必ずいえるのは？',
      '相似で対応辺の比が1:1なら？',
      '2つの三角形で、対応する2組の辺比とその間の角が等しいとき、必ずいえるのは？'
    ];
    const kind=conditions.indexOf(p);
    if (kind>=0) {
      function example(x,k){
        const A=[x-59*k,107],B=[x+59*k,107],C=[x-23*k,107-81*k];
        let svg=poly([A,B,C]);
        if(kind===0||kind===3) svg+=ticks(A,B,1)+ticks(A,C,2)+ticks(B,C,3);
        if(kind===1) svg+=ticks(A,B,1)+ticks(A,C,2);
        if(kind===4) svg+=edge(A,B,blue,4)+edge(A,C,mint,4);
        if(kind===1||kind===2||kind===4) svg+=arc(A,18,-66,0,warm);
        if(kind===2) svg+=arc(B,20,180,225,blue)+arc(C,14,45,114,mint);
        return svg;
      }
      const similar=kind===2||kind===4;
      const svg=example(80,similar ? .7 : 1)+example(235,1);
      return result(svg,'対応する辺や角に印をつけた三角形',kind===4?'同じ色の辺どうしが対応する。':'同じ印は同じ長さや角度を表す。',similar?'形がそろっても大きさは同じとは限らない。':'形も大きさもそろい、ぴったり重なる。');
    }
    if ((m=p.match(/^△ABCで辺AB上にD、辺AC上にE、DE∥BC。AD(\d+)、DB(\d+)、AE(\d+)cmならECは？$/))) {
      const ad=+m[1], db=+m[2], ae=+m[3], t=ad/(ad+db);
      if (!(t>0 && t<1 && ae>0)) return null;
      const h=Math.min(86,168*ad/ae), A=[35,30], B=polar(A,h,75), C=[35+h*ae/ad,30];
      const D=between(A,B,t), E=between(A,C,t);
      let svg=poly([A,B,C],'white')+poly([A,D,E],solved?gold:pale,'none')
        +edge(A,D,blue,3)+edge(A,E,blue,3)+edge(D,B,mint,3)+edge(E,C,mint,3)
        +edge(D,E,warm,3)+edge(B,C,warm,3)+dot(D)+dot(E)
        +label(A,-13,-9,'A')+label(B,-11,3,'B')+label(C,10,0,'C')+label(D,-13,0,'D')+label(E,0,-12,'E');
      svg+=text(260,25,'AD = '+ad+'cm',blue)+text(260,54,'DB = '+db+'cm',mint)+text(260,83,'AE = '+ae+'cm',blue)
        +text(260,112,'EC = '+answer,warm);
      return result(svg,'△ABCの2辺を平行線DEで分けた図。単位はcm。','DEとBCが平行。長さの単位はcm。','平行線が2辺を同じ比に分ける。AD : DB = AE : EC');
    }
    if ((m=p.match(/^△ABCでAB=(\d+)cm。ACとBCの中点を結ぶ線分は何cm？$/))) {
      const A=[58,104], B=[262,104], C=[146,20], M=between(A,C), N=between(B,C);
      let svg=poly([A,B,C]);
      if(solved) svg+=poly([M,N,C],gold,ink);
      svg+=edge(M,N,warm,3)+edge(A,B,blue,3)+ticks(A,M,1)+ticks(M,C,1)+ticks(B,N,2)+ticks(N,C,2)
        +dot(M)+dot(N)+label(A,-14,0,'A')+label(B,14,0,'B')+label(C,-17,-2,'C')
        +text(153,77,answer,warm)+text(160,119,m[1]+'cm',blue);
      return result(svg,'三角形の2辺の中点を結んだ線分','同じ印で区切った辺の長さは等しい。','小さな三角形の辺は元の三角形の半分。');
    }

    // Fit the legs at the same scale. A long, thin triangle stays long and thin.
    function rightTriangle(w,h,base,side,diagonal,letters=false,rect=false) {
      if (!(w>0 && h>0)) return null;
      const s=Math.min(196/w,72/h), W=w*s, H=h*s;
      const C=[(rect?148:160)-W/2,68+H/2], B=[C[0]+W,C[1]], A=[C[0],C[1]-H], D=[B[0],A[1]];
      const hypotenuse=diagonal===answer;
      let svg=rect?poly([A,D,B,C],'white'):poly([A,B,C],solved?gold:pale);
      if (rect&&solved) svg+=poly([A,B,C],pale);
      svg+=edge(A,C,side===answer?warm:blue,3)+edge(B,C,base===answer?warm:blue,3)
        +edge(A,B,hypotenuse?warm:mint,3)+right(C,Math.min(9,H/3,W/3));
      if(letters) svg+=label(A,-12,-10,'A')+label(B,14,0,'B')+label(C,-12,11,'C');
      const diag=between(A,B);
      svg+=text(C[0]-10,68,side,side===answer?warm:blue,15,'end') +label(C,W/2,14,base,base===answer?warm:blue);
      if (rect) {
        const end=[B[0]+16,46];
        svg+=edge(diag,end,ink,1.5,true)+text(end[0]+6,end[1],diagonal,hypotenuse?warm:mint,15,'start');
      } else svg+=label(diag,22,-20,diagonal,hypotenuse?warm:mint);
      return result(svg,(rect?'長方形の対角線':'直角三角形の辺')+'。横'+base+'、縦'+side+'、斜め'+diagonal,
        'オレンジが求める長さ。小さな四角は直角の印。',hypotenuse?'直角をはさむ2辺の2乗の和が斜辺の2乗。':
          rect?'正方形の対角線は、1辺の長さの√2倍。':'斜辺の2乗から、分かっている辺の2乗を引く。');
    }
    if ((m=p.match(/^直角に(\d+)cmと(\d+)cmなら斜辺は？$/)) ||
        (m=p.match(/^∠C=90°、CA(\d+)cm、CB(\d+)cmならABは？$/)) ||
        (m=p.match(/^直角をはさむ2辺が(\d+)cmと(\d+)cmの直角三角形の斜辺は？$/)) ||
        (m=p.match(/^縦(\d+)cm横(\d+)cmの長方形の対角線は？$/))) {
      return rightTriangle(+m[2],+m[1],m[2]+'cm',m[1]+'cm',answer,p.startsWith('∠C'),p.startsWith('縦'));
    }
    if ((m=p.match(/^直角三角形で、?斜辺(\d+)cm、(?:他の1|一)辺(\d+)cmなら残りの辺は？$/))) {
      const c=+m[1], b=+m[2], a=Math.sqrt(c*c-b*b);
      return a>b ? rightTriangle(a,b,answer,b+'cm',c+'cm') : rightTriangle(b,a,b+'cm',answer,c+'cm');
    }
    if ((m=p.match(/^(?:1目盛り1cmの座標平面で)?点\((\d+),(\d+)\)と原点の距離は？$/))) {
      const x=+m[1],y=+m[2],s=Math.min(80/y,168/x);
      if (!x || !y) return null;
      const O=[111,104], P=[111+x*s,104-y*s], B=[P[0],O[1]];
      let svg=solved?poly([O,P,B],gold,'none'):'';
      svg+=arrow(79,104,268,104,ink,2)+arrow(111,115,111,10,ink,2)
        +edge(P,[111,P[1]],blue,2,true)+edge(P,B,blue,2,true)+edge(O,P,warm,3)
        +dot(O)+dot(P,warm)+label(O,-14,13,'O')+text(97,P[1],y,blue,15,'end')+label(B,0,15,x,blue)
        +text(P[0]+10,P[1],'('+x+', '+y+')',warm,15,'start');
      if(solved) svg+=path('M'+xy([B[0]-8,B[1]])+'v-8h8',mint,'none',2);
      return result(svg,'座標平面の原点Oと点('+x+','+y+')','オレンジの線が原点からの距離。','横と縦の移動量を2辺とする直角三角形になる。');
    }
    if ((m=p.match(/^1辺が(\d+)cmの正方形の対角線の長さは？$/)) || (m=p.match(/^対角線が(\d+√2)cmの正方形の1辺の長さは？$/))) {
      const askSide=p.startsWith('対角線');
      return rightTriangle(1,1,askSide?answer:m[1]+'cm',askSide?answer:m[1]+'cm',askSide?m[1]+'cm':answer,false,true);
    }
    if ((m=p.match(/^1辺が(\d+)cmの正三角形の(高さ|面積)は？$/))) {
      const h=m[2]==='高さ', A=[106,105], B=[214,105], C=[160,105-54*Math.sqrt(3)],M=between(A,B);
      let svg=poly([A,B,C],h?pale:gold);
      if (h||solved) svg+=edge(M,C,warm,2,true)+right(M);
      svg+=label(between(A,C),-28,0,m[1]+'cm',blue)+text(160,119,m[1]+'cm',blue);
      if (solved) svg+=text(245,64,'高さ '+(h?answer:m[1]/2+'√3cm'),warm);
      return result(svg,'1辺'+m[1]+'cmの正三角形',h?'頂点から底辺に垂線を下ろした図。':'3辺の長さが同じ三角形。','高さで二等分すると、底辺は'+m[1]/2+'cmずつ。');
    }
    if ((m=p.match(/^30°・60°・90°の直角三角形(の3辺の比（短い順）は|で斜辺が8cmのとき最も短い辺は|で最も短い辺が5cmのとき斜辺は|で斜辺12cmのとき2番目に長い辺は)？$/)) ||
        p==='45°・45°・90°の直角三角形の3辺の比は？' || p==='斜辺が10cmの直角二等辺三角形の面積は？' ||
        p==='直角をはさむ2辺がともに8cmの直角三角形の面積は？' ||
        p==='最小のピタゴラス数の辺の比は？' || /^斜辺(13|17)のピタゴラス数の比は？$/.test(p)) {
      const triple=p.includes('ピタゴラス'), iso=!triple&&!m, area=p.includes('面積');
      const [h,w]=triple ? p.includes('13')?[5,12]:p.includes('17')?[8,15]:[3,4] : [1,iso?1:Math.sqrt(3)];
      const W=78*w/h,C=[113-W/2,107],B=[C[0]+W,107],A=[C[0],29];
      let svg=poly([A,B,C],area&&solved?gold:pale)+right(C);
      if (iso) svg+=ticks(A,C,1)+ticks(B,C,1);
      if (!triple && !area) svg+=label(A,2,-11,iso?'45°':'60°',blue)+label(B,16,-11,iso?'45°':'30°',blue);
      let rows,goal;
      if (p.includes('8cmのとき')) {rows=['斜辺 8cm','短辺 '+answer];goal=[A,C];}
      else if (p.includes('12cmのとき')) {rows=['斜辺 12cm','長辺 '+answer];goal=[C,B];}
      else if (p.includes('5cmのとき')) {rows=['短辺 5cm','斜辺 '+answer];goal=[A,B];}
      else if (area) {rows=[p.includes('10cm')?'斜辺 10cm':'2辺 各8cm','面積 '+answer];goal=null;}
      else {rows=[triple&&!p.startsWith('最小')?'斜辺 '+p.slice(2,4):'辺の比',answer];goal=null;}
      if(goal) svg+=edge(...goal,warm,4);
      if(solved && area) svg+=edge(A,C,blue,3)+edge(B,C,mint,3);
      svg+=text(259,46,rows[0],blue)+text(259,84,rows[1],warm);
      return result(svg,iso?'直角二等辺三角形':'直角三角形','小さな四角は直角の印。',triple?'短い2辺の2乗の和が斜辺の2乗。':area?'直角をはさむ2辺をかけ、2で割る。':iso?'直角をはさむ2辺は同じ長さ。':'30°の向かいが最短辺。斜辺はその2倍。');
    }

    if ((m=p.match(/^半径(\d+)cmの(円周の長さ|円の面積)は？$/)) ||
        (m=p.match(/^半径(\d+)cm・中心角(\d+)°の(弧|扇形の面積)は？$/))) {
      const r=+m[1], sector=!!m[3], angle=sector?+m[2]:360, area=p.includes('面積');
      if (!r || angle<=0 || (sector&&angle>180)) return null;
      const O=[92,68], R=54, a=-angle/2, b=angle/2;
      const A=polar(O,R,a), B=polar(O,R,b);
      let svg=circle(...O,R,ink,sector?'white':area?(solved?gold:pale):'white');
      if (sector) {
        svg+=path('M'+xy(O)+'L'+xy(A)+'A54 54 0 0 1 '+xy(B)+'Z',blue,area?(solved?gold:pale):'white')
          +arc(O,18,a,b,mint)+arc(O,R,a,b,area?blue:warm,area?2.5:5);
      } else {
        if(!area) svg+=circle(...O,R,warm,'none',4);
        svg+=edge(O,[O[0]+R,O[1]],blue,3);
        if (solved&&!area) svg+=edge(O,[O[0]-R,O[1]],blue,2,true);
      }
      svg+=dot(O)+text(228,sector?49:68,'半径 '+r+'cm',blue,16);
      if(sector) svg+=text(228,88,'中心角 '+angle+'°',mint);
      return result(svg,'半径'+r+'cmの円'+(sector?'と中心角'+angle+'°の扇形':''),
        area?'色のついた部分の面積を求めよう。':'オレンジの線の長さを求めよう。',
        sector?(area?'円の面積':'円周の長さ')+'に '+angle+'/360 をかける。':area?'半径を2乗し、円周率をかける。':'直径は半径の2倍。直径に円周率をかける。');
    }
    if ((m=p.match(/^縦(\d+)cm、横(\d+)cm、高さ(\d+)cmの直方体の(体積|表面積)は？$/)) ||
        (m=p.match(/^1辺(\d+)cmの立方体の表面積は？$/))) {
      const cube=!m[2], d=+m[1], w=cube?d:+m[2], h=cube?d:+m[3], surface=m[4]!=='体積';
      if(!w||!h||!d) return null;
      const scale=Math.min(144/(w+.58*d),102/(h+.36*d)), W=w*scale,H=h*scale;
      const A=[98-(W+.58*d*scale)/2,68+(H+.36*d*scale)/2];
      const B=[A[0]+W,A[1]], C=[B[0],A[1]-H],D=[A[0],C[1]];
      const back=([x,y])=>[x+.58*d*scale,y-.36*d*scale];
      let svg=poly([A,B,C,D],surface&&solved?pale:'white')+poly([C,D,back(D),back(C)],surface&&solved?gold:pale)
        +poly([B,C,back(C),back(B)],'#c5efe7');
      if(solved) {
        if (!surface) svg+=poly([A,B,back(B),back(A)],gold,'none');
        for (const end of [A,back(D),back(B)]) svg+=edge(back(A),end,ink,1.5,true);
      }
      svg+=edge(A,B,blue,4)+text(242,cube?68:33,(cube?'1辺 ':'横 ')+w+'cm',blue,16);
      if(!cube) svg+=edge(B,back(B),mint,4)+edge(A,D,warm,4)
        +text(242,68,'縦 '+d+'cm',mint,16)+text(242,103,'高さ '+h+'cm',warm,16);
      return result(svg,cube?'1辺'+d+'cmの立方体':'縦'+d+'cm、横'+w+'cm、高さ'+h+'cmの直方体',
        cube?'どの辺も同じ長さ。':'色分けした3辺の長さを確認しよう。',
        cube?'同じ大きさの正方形が6面。':surface?'向かい合う面は同じ大きさ。3組の面積を足す。':'底面積は縦×横。これに高さをかける。');
    }
    if ((m=p.match(/^底半径(\d+)cm高(\d+)cmの(円柱|円錐)の(体積|表面積)は？$/))) {
      const r=+m[1], h=+m[2], cone=m[3]==='円錐', surface=m[4]==='表面積';
      if (!r||!h||(cone&&surface)) return null;
      const s=Math.min(66/r,105/(h+.52*r)), R=r*s, H=h*s, ry=.26*R;
      const x=99,y=68+H/2, top=y-H;
      const half=(cy,lower)=>'A'+R+' '+ry+' 0 0 '+(lower?'0':'1')+' '+xy([x+R,cy]);
      const ellipse=cy=>'M'+xy([x-R,cy])+half(cy,false)+'A'+R+' '+ry+' 0 0 1 '+xy([x-R,cy])+'Z';
      let svg=path('M'+xy([x-R,y])+half(y,true)+'L'+(cone?xy([x,top]):xy([x+R,top])+'L'+xy([x-R,top]))+'Z',ink,pale);
      if (!cone) svg+=path(ellipse(top),ink,solved&&surface?gold:'white');
      if (solved) svg+=path(ellipse(y),'none',gold);
      svg+=path('M'+xy([x-R,y])+half(y,false),ink,'none',1.5,true)
        +edge([x,top],[x,y],warm,2.5,true)+edge([x,y],[x+R,y],blue,3)+dot([x,y])
        +text(237,48,'底面の半径 '+r+'cm',blue)+text(237,86,'高さ '+h+'cm',warm,16);
      if (solved && cone) {
        svg+=path(ellipse(top),mint,'none',1.5,true)
          +line(x-R,y,x-R,top,mint,1.5,true)+line(x+R,y,x+R,top,mint,1.5,true);
      }
      return result(svg,'底面の半径'+r+'cm、高さ'+h+'cmの'+m[3],
        '青は底面の半径、オレンジの点線は高さ。',
        cone?'同じ底面・高さの円柱と比べると体積は3分の1。':surface?'円2枚と、横が円周の長さの長方形を合わせる。':'円の面積に高さをかけると体積になる。');
    }
    return null;
  });
})();
