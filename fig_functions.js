// Coordinate plots for the entrance exam function pack. Each axis has its own
// linear scale. Labels always name actual coordinates, not the pixel grid.
(() => {
  'use strict';
  const num = x => String(x).replace(/-/g,'−');
  const coefficient = a => a===1 ? '' : a===-1 ? '−' : num(a);
  const equation = (a,b) => 'y = '+coefficient(a)+'x'+(b ? (b>0?' + ':' − ')+Math.abs(b) : '');
  const squared = a => 'y = '+coefficient(a)+'x²';
  const readSlope = a => a==='' ? 1 : a==='-' ? -1 : +a;
  const point = (x,y) => '('+num(x)+', '+num(y)+')';
  const pixels = n => Number(n.toFixed(3));

  window.StudyFigures.register((item,solved,kit) => {
    if (!/^nyushi_sugaku_kansu-\d+$/.test(item.id)) return null;
    const p=item.prompt.replace(/マイナス|−/g,'-').replace(/\+\((\d+)\)/g,'+$1');
    const {ink,blue,mint,warm,pale,gold,path,line,circle,text,arrow}=kit;
    const grid='#c6dce9', soft='#eff8ff';
    const box=(x,y,w,h,r,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
    const chart=(svg,rows,alt,caption)=>{
      const gap=rows.length===4 ? 31 : 42;
      rows.forEach(([value,color=ink],i)=>{
        const y=68+(i-(rows.length-1)/2)*gap;
        const last=i===rows.length-1;
        if (last) svg+=box(202,y-14,110,28,10,solved?gold:pale);
        svg+=text(257,y,value,color,last?16:15);
      });
      return {svg,alt:alt+'。'+rows.map(r=>r[0]).join('、'),caption};
    };

    // Graph area x=45..169, y=30..101. Values are marked on the margins so
    // steep lines and narrow parabolas never cross the coordinate labels.
    function plane(x0,x1,y0,y1) {
      const L=45,R=169,T=30,B=101;
      const X=x=>pixels(L+(x-x0)*(R-L)/(x1-x0));
      const Y=y=>pixels(B-(y-y0)*(B-T)/(y1-y0));
      const coords=(x,y)=>X(x)+' '+Y(y);
      const ox=X(0),oy=Y(0);
      const labels=new Map();
      let under=box(L,T,R-L,B-T,3,soft);
      let plot='',marks='';
      const segment=(x,y,u,v,color,w=2.5,dash=false)=>line(X(x),Y(y),X(u),Y(v),color,w,dash);
      function xTick(value,color=ink) {
        const x=X(value);
        if(!labels.has('x'+value) && value!==0) under+=line(x,T,x,B,grid,1.2);
        labels.set('x'+value,text(x,118,num(value),color,14));
      }
      function yTick(value,color=ink) {
        const y=Y(value);
        if(!labels.has('y'+value) && value!==0) under+=line(L,y,R,y,grid,1.2);
        labels.set('y'+value,text(num(value).length>=4?40:37,y,num(value),color,14,'end'));
      }
      function mark(x,y,color=warm,open=false) {
        marks+=circle(X(x),Y(y),4.3,color,open?'white':color,2.2);
        if (!open) marks+=circle(X(x),Y(y),1.5,'white','white',0);
      }
      function project(x,y,color=warm) {
        if (x) marks+=segment(0,y,x,y,color,1.8,true);
        if (y) marks+=segment(x,0,x,y,color,1.8,true);
      }
      function straight(a,b,color=blue) {
        // Clip the line algebraically to the plot rectangle.
        const l=Math.max(x0,Math.min((y0-b)/a,(y1-b)/a));
        const r=Math.min(x1,Math.max((y0-b)/a,(y1-b)/a));
        if (l<r) plot+=segment(l,a*l+b,r,a*r+b,color,2.8);
      }
      function parabola(a,l,r) {
        // Exact quadratic Bézier. Endpoint tangents meet at ((l+r)/2, a·l·r).
        plot+=path('M'+coords(l,a*l*l)+'Q'+coords((l+r)/2,a*l*r)+' '+coords(r,a*r*r),blue,'none',2.9);
      }
      function inverse(k) {
        // Only the positive branch is used for these positive input examples.
        let d='';
        for (let i=0;i<=72;i++) {
          const x=k/y1+(x1-k/y1)*i/72;
          d+=(i?'L':'M')+coords(x,k/x);
        }
        plot+=path(d,blue,'none',2.9);
      }
      function area(x,y) {
        under+=box(ox,Y(y),X(x)-ox,oy-Y(y),0,gold);
      }
      function highlightYAxis() {
        under+=line(ox,T,ox,B,'#a5e7d8',11);
        marks+=arrow(ox+38,T+14,ox+5,T+14,mint,2);
      }
      function step(x,y,u,v,secant=false) {
        marks+=segment(x,y,u,y,mint,2.2,true)+segment(u,y,u,v,warm,2.2,true);
        if (secant) marks+=segment(x,y,u,v,warm,2.8);
      }
      function render() {
        const axes=arrow(L-4,oy,R+13,oy,ink,1.8)+arrow(ox,B+4,ox,11,ink,1.8)
          +text(R+22,oy,'x',ink,15)+text(ox+13,18,'y',ink,15);
        return under+axes+plot+marks+Array.from(labels.values()).join('');
      }
      return {xTick,yTick,mark,project,straight,parabola,inverse,area,highlightYAxis,step,render};
    }

    function substitution(x,y,known,formula,g,caption) {
      const knownX=known==='x';
      g.xTick(0);
      if (solved || knownX) g.xTick(x,knownX?mint:warm);
      if (solved || !knownX) g.yTick(y,knownX?warm:mint);
      if (solved) {g.project(x,y);g.mark(x,y);}
      return chart(g.render(),[[formula,blue],[known+' = '+num(knownX?x:y),mint],
        [(knownX?'y':'x')+' = '+(solved?num(knownX?y:x):'？'),warm]],
        solved?'グラフ上の点'+point(x,y):'与えられた式のグラフ',
        solved?caption:knownX?'指定の x から縦にたどり、交わる点を探そう。':'指定の y から横にたどり、交わる点を探そう。');
    }
    let m;
    if ((m=p.match(/^比例y=(-?\d+)x、x=(\d+)のyは？$/)) ||
        (m=p.match(/^y=(-?\d*)x([+-]\d+)で([xy])=(-?\d+)のとき([xy])は？$/))) {
      const prop=p.startsWith('比例'), a=readSlope(m[1]), b=prop?0:+m[2];
      const known=prop?'x':m[3], given=prop?+m[2]:+m[4];
      if (!a || known===m[5]) return null;
      const x=known==='x'?given:(given-b)/a, y=a*x+b;
      if (!(x>0) || !Number.isInteger(x)) return null;
      const lo=Math.min(0,b,y),hi=Math.max(0,b,y), margin=.15*(hi-lo);
      const g=plane(0,x*1.25,lo-margin,hi+margin);
      g.straight(a,b);
      return substitution(x,y,known,equation(a,b),g,prop?
        '比例の直線は原点を通る。点線をたどって y を読む。':
        known==='x'?'交わる点から横にたどり、y の値を読む。':'交わる点から縦にたどり、x の値を読む。');
    }

    if ((m=p.match(/^y=(\d+)\/xで([xy])=(\d+)のとき([xy])は？$/)) ||
        (m=p.match(/^x=(\d+)でy=(\d+)ならy=□\/xの□は？$/))) {
      const askProduct=p.startsWith('x='), known=m[2];
      const k=askProduct?+m[1]*+m[2]:+m[1];
      const x=askProduct?+m[1]:known==='x'?+m[3]:k/m[3],y=k/x;
      if (!k || !Number.isInteger(x) || !Number.isInteger(y) || !(x>0) || known===m[4]) return null;
      const g=plane(0,x*2.1,0,y*2.1);
      if (solved || !askProduct) g.inverse(k);
      if (solved) g.area(x,y);
      if (askProduct) {
        g.xTick(0);g.xTick(x,mint);g.yTick(y,mint);g.project(x,y,mint);g.mark(x,y);
        return chart(g.render(),[['y = □ / x',blue],[point(x,y),mint],['□ = '+(solved?k:'？'),warm]],
          '反比例のグラフ上の点',solved?'長方形の面積は x × y。反比例ではこの積が一定。':'この点を通る反比例の式を考えよう。');
      }
      return substitution(x,y,known,'y = '+k+' / x',g,'正の部分を拡大。長方形の面積 x × y は '+k+'。');
    }

    if ((m=p.match(/^2点\((-?\d+),(-?\d+)\)と\((-?\d+),(-?\d+)\)(の直線|を通る傾き)は？$/))) {
      const x=+m[1],y=+m[2],u=+m[3],v=+m[4], askLine=m[5]==='の直線';
      if (u<=x || y===v) return null;
      const a=(v-y)/(u-x), b=y-a*x;
      if (!Number.isInteger(a)) return null;
      const left=Math.min(x,0),lo=Math.min(0,b,y,v),hi=Math.max(0,b,y,v),pad=(hi-lo)*.1;
      const g=plane(left,(u-left)*.13+u,lo-pad,hi+pad);
      g.xTick(x,mint);g.yTick(y,mint);g.xTick(u,warm);g.yTick(v,warm);
      if (solved) {g.straight(a,b);g.step(x,y,u,v);}
      g.mark(x,y,mint);g.mark(u,v);
      const rows=solved?[['x の差 '+num(u-x),mint],['y の差 '+num(v-y),warm],
        ...(askLine?[['傾き '+num(a)]]:[]),[askLine?equation(a,b):'傾き '+num(a),blue]]:
        [[point(x,y),mint],[point(u,v),warm],[askLine?'直線の式 ？':'傾き ？',ink]];
      return chart(g.render(),rows,'2点'+point(x,y)+'と'+point(u,v),
        solved?'傾きは y の増加量 ÷ x の増加量。'+(askLine?'切片は '+num(b)+'。':''):'左の点から右の点へ、横と縦にどれだけ動くかな。');
    }
    if ((m=p.match(/^直線y=(-?\d*)x([+-]\d+)?の切片は？$/)) ||
        (m=p.match(/^傾き(-?\d+)切片(-?\d+)の直線の式は？$/))) {
      const a=readSlope(m[1]), b=+(m[2]||0), askIntercept=p.startsWith('直線');
      if (!a) return null;
      const span=Math.max(Math.abs(b)*1.35,Math.abs(a)*1.4);
      const g=plane(-1.65,1.65,Math.min(b-span,0),Math.max(b+span,0));
      g.xTick(0,mint);
      if (!askIntercept || solved) {g.yTick(b,warm);g.mark(0,b);}
      else g.highlightYAxis();
      if (solved) {
        g.straight(a,b);
        if (!askIntercept) {g.xTick(1,mint);g.step(0,b,1,a+b);g.mark(1,a+b,mint);}
      }
      const formula=equation(a,b);
      return chart(g.render(),askIntercept?[[formula,blue],['x = 0',mint],['切片 '+(solved?num(b):'？'),warm]]:
        [['傾き '+num(a),mint],['切片 '+num(b),warm],[solved?formula:'直線の式 ？',blue]],
        solved?'直線と y 軸の交点'+point(0,b):'切片を考えるための座標軸',
        askIntercept?'切片は y 軸と交わる点の y 座標。':'切片から右へ1進むと、y は '+num(a)+' だけ変わる。');
    }
    if ((m=p.match(/^y=(-?\d*)x([+-]\d+)?とy=(-?\d*)x([+-]\d+)?の交点のxは？$/))) {
      const a=readSlope(m[1]), b=+(m[2]||0), c=readSlope(m[3]), d=+(m[4]||0);
      if (!a||!c||a===c) return null;
      const x=(d-b)/(a-c),y=a*x+b;
      if (!Number.isInteger(x)||!x) return null;
      const first=equation(a,b), second=equation(c,d);
      if(!solved) {
        const svg=box(14,16,140,44,10,pale)+box(14,76,140,44,10,'#d9f6ef')
          +text(84,38,first,blue,17)+text(84,98,second,mint,17)
          +arrow(161,38,199,61,blue)+arrow(161,98,199,75,mint)
          +text(257,49,'共通の点')+text(257,83,'(？, ？)',warm,18);
        return {svg,alt:first+'と'+second+'の共通の点',caption:'2つの直線の交点では、x も y も同じ値になる。'};
      }
      const r=Math.abs(x),lo=Math.min(b,d,y,0),hi=Math.max(b,d,y,0),pad=(hi-lo)*.3;
      const g=plane(Math.min(0,x-r*.7),Math.max(0,x+r*.7),lo-pad,hi+pad);
      g.xTick(0);g.xTick(x,warm);g.yTick(y,warm);
      g.straight(a,b);g.straight(c,d,mint);g.project(x,y);g.mark(x,y);
      return chart(g.render(),[[first,blue],[second,mint],[point(x,y),warm]],'2直線の交点',
        '交点から縦にたどると、x = '+num(x)+'。');
    }

    if ((m=p.match(/^放物線y=(-?\d*)x²、x=(\d+)のyは？$/))) {
      const a=readSlope(m[1]),x=+m[2],y=a*x*x;
      if (!y) return null;
      const end=x*1.25;
      const g=plane(-end,end,Math.min(0,a*end*end),Math.max(0,a*end*end));
      g.parabola(a,-end,end);
      return substitution(x,y,'x',squared(a),g,'x を先に2乗してから、係数 '+num(a)+' をかける。');
    }
    if ((m=p.match(/^放物線y=(-?\d*)x²、x:(\d+)→(\d+)の変化の割合は？$/))) {
      const a=readSlope(m[1]), x=+m[2], u=+m[3], y=a*x*x, v=a*u*u;
      if(!a || x>=u) return null;
      const end=u*1.1;
      const g=plane(0,end,Math.min(0,a*end*end),Math.max(0,a*end*end));
      g.parabola(a,0,end);
      g.xTick(x,mint);g.xTick(u,warm);
      if(solved) {
        g.yTick(y,mint);g.yTick(v,warm);
        g.step(x,y,u,v,true);
        g.mark(x,y,mint);g.mark(u,v);
      }
      const rows=solved?[[squared(a),blue],['x の差 '+num(u-x),mint],['y の差 '+num(v-y),warm],
        ['割合 '+num((v-y)/(u-x)),ink]]:[[squared(a),blue],['x: '+x+' → '+u,mint],['変化の割合 ？',ink]];
      return chart(g.render(),rows,solved?'放物線の2点'+point(x,y)+'と'+point(u,v)+'を結んだ線':'放物線の正の側と比較する2つの x 座標',
        solved?'2点を結ぶ直線の傾き。'+num(v-y)+' ÷ '+(u-x)+' = '+num((v-y)/(u-x))+'。':'両端の x に対応する y をそれぞれ求めよう。');
    }

    // Only the domain is shown before answering: a curve would disclose
    // whether the function increases and at which endpoint it is largest.
    if ((m=p.match(/^放物線y=(-?\d*)x²\(x≥0\)の最小のyは？$/)) ||
        (m=p.match(/^y=(-?\d*)x²、x>0でxが増えるとyは？$/)) ||
        (m=p.match(/^y=(-?\d*)x²、0≤x≤(\d+)のyの最大は？$/))) {
      const a=readSlope(m[1]), open=p.includes('x>0'), bounded=!!m[2], end=bounded?+m[2]:2;
      if (!a || !end || (!bounded&&!open&&a<0)) return null;
      const domain=bounded?'0 ≤ x ≤ '+end:open?'x > 0':'x ≥ 0';
      if (!solved) {
        const svg=box(20,13,125,34,9,pale)+text(82,30,squared(a),blue,17)+text(232,30,domain,mint,17)
          +arrow(27,81,280,81,ink,2)+text(295,81,'x')
          +(bounded?line(84,81,231,81,mint,5):arrow(84,81,268,81,mint,4))
          +circle(84,81,5.5,mint,open?'white':mint,2.5)+text(84,106,'0')
          +(bounded?circle(231,81,5.5,mint,mint)+text(231,106,end):'');
        return {svg,alt:squared(a)+'の範囲 '+domain,caption:open?'白い丸の位置は範囲に含めない。':'緑の線と塗りつぶした端点が x の範囲。'};
      }
      const y=a*end*end,limit=bounded?end:end*1.12;
      const h=a*limit*limit;
      const g=plane(0,limit*1.06,Math.min(0,h),Math.max(0,h));
      g.parabola(a,0,limit);g.xTick(0);
      g.mark(0,0,!open&&(!bounded||a<0)?warm:mint,open);
      if(open){
        g.xTick(1,mint);g.yTick(a,mint);g.mark(1,a,mint);
      }
      if (bounded||open) {
        g.xTick(end);g.yTick(y);
        const color=open||a>0?warm:mint;
        g.project(end,y,color);g.mark(end,y,color);
      } else g.yTick(0,warm);
      const rows=open?[[squared(a),blue],['x: 1 → 2',mint],['y: '+num(a)+' → '+num(y)],[a>0?'増加':'減少',warm]]:
        [[squared(a),blue],[domain,mint],[bounded?'最大値 '+Math.max(0,y):'最小値 0',warm]];
      const caption=open?'x が正の部分で、右へ進むと y は'+(a>0?'増える。':'減る。'):
        bounded?'両端を比べると、x = '+(a>0?end:0)+' のとき最大。':'原点を含むので、x = 0 のとき y は最小。';
      return chart(g.render(),rows,'区間 '+domain+' での放物線',caption);
    }
    return null;
  });
})();
