// Read the on-screen quantities: the long and short versions of a question
// can share an id while using different givens or asking for different units.
(() => {
  'use strict';
  window.StudyFigures?.register((item, solved, kit) => {
    const id = /^(kiso_rika_chikara|kiso_rika_denryu|nyushi_rika(?:_denki|_keisan)?)-(\d+)$/.exec(item.id);
    if (!id) return null;
    const pack = id[1], n = Number(id[2]);
    const q = item.prompt.replace(/\s+/g, ''), answer = String(item.answer).replace(/\s+/g, '');
    const {ink, blue, mint, warm, pale, gold, line, path, circle, text, arrow} = kit;
    const figure = (svg, alt, caption, explanation) => ({svg, alt, caption: solved ? explanation : caption});
    const box = (x, y, w, h, fill=pale, stroke=ink, radius=5) =>
      '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+radius+'" stroke="'+stroke+'" stroke-width="2" fill="'+fill+'"/>';
    const label = solved ? answer : '？';
    const value = (unit) => solved ? answer : '？' + unit;
    const num = v => Math.round(v * 1000) / 1000;
    const valid = (v, unit) => Number.isFinite(v) && num(v) + unit === answer;
    const pad = (title, result) => box(30, 96, 260, 31, solved ? gold : pale, 'none', 11)
      + text(160, 111, title + '　' + result, solved ? warm : ink, 16);
    const clock = (x,y) => circle(x,y,13,mint,'white',2)+path('M'+x+' '+(y-8)+'v8l6 3', mint, 'none', 2);
    const bead = (x,y) => circle(x,y,3,ink,ink,1);
    const resistor = (x,y,r,mark=false) => box(x-31,y-13,62,26,mark ? gold : 'white',mark ? warm : ink,1)
      + text(x,y,r,mark ? warm : ink,16);

    // A single component with its two terminals. Only label measured values;
    // a power or heating problem does not necessarily give the voltage.
    function component(v,i,r,t) {
      const u = answer.replace(/^[\d.]+/, '');
      let calc, title;
      if (u === 'A' && v && r && !i) [calc,title] = [v/r, v+' ÷ '+r];
      if (u === 'V' && i && r && !v) [calc,title] = [i*r, i+' × '+r];
      if (u === 'Ω' && v && i && !r) [calc,title] = [v/i, v+' ÷ '+i];
      if (u === 'W' && v && i) [calc,title] = [v*i, v+' × '+i];
      if (u === 'W' && r && i) [calc,title] = [r*i*i, i+'² × '+r];
      if (u === 'W' && v && r) [calc,title] = [v*v/r, v+'² ÷ '+r];
      if (u === 'J' && i && r && t) [calc,title] = [i*i*r*t, i+'² × '+r+' × '+t];
      if (!valid(calc,u)) return null;
      const current = i ? i+'A' : u==='A' ? value('A') : '電流';
      const voltage = v ? v+'V' : u==='V' ? value('V') : '両端';
      const resistance = r ? r+'Ω' : u==='Ω' ? value('Ω') : '器具';
      const kind = {A:'電流',V:'電圧',Ω:'抵抗',J:'発熱量',W:'電力'}[u];
      const svg = line(29,47,291,47)+bead(29,47)+bead(291,47)
        +arrow(42,47,101,47,blue,3)+text(72,24,current,blue,16)
        +resistor(160,47,resistance,solved && u==='Ω')
        +path('M29 57v19H129 M291 57v19H191',mint,'none',2)
        +text(160,76,voltage,mint,16)
        +(u==='J' ? clock(219,22)+text(264,22,t+'秒',mint) : '')
        +pad(solved ? title+' =' : kind, value(u));
      const details = [r || u==='Ω' ? '抵抗 '+resistance : '器具', i || u==='A' ? '電流 '+current : '',
        v || u==='V' ? '電圧 '+voltage : '', u==='J' ? t+'秒間' : ''].filter(Boolean);
      return figure(svg,details.join('、')+'。'+kind+'は'+value(u),
        '矢印は電流、緑の線は電圧を見る区間。',kind+'は '+title+' で求めます。');
    }

    function circuit(parallel,r,s,v,mode,target) {
      const eq = parallel ? r*s/(r+s) : r+s;
      let calc, unit, formula, name;
      if (mode==='total') [calc,unit,name,formula]=[v/eq,'A','全体の電流',parallel ?
        v+' ÷ '+r+' ＋ '+v+' ÷ '+s : v+' ÷ ('+r+' ＋ '+s+')'];
      if (mode==='resistance') [calc,unit,name,formula]=[eq,'Ω','合成抵抗',parallel ?
        '('+r+' × '+s+') ÷ ('+r+' ＋ '+s+')' : r+' ＋ '+s];
      if (mode==='drop' && (target===r || target===s))
        [calc,unit,name,formula]=[v*target/eq,'V',target+'Ωの電圧',v+' × '+target+' ÷ ('+r+' ＋ '+s+')'];
      if (mode==='branch') [calc,unit,name,formula]=[v/r,'A',r+'Ωの電流',v+' ÷ '+r];
      if (mode==='ratio') [calc,unit,name,formula]=[s/r,'対1','電流の比',s+' ÷ '+r];
      if (!valid(calc,unit)) return null;
      const isDrop = mode==='drop', withSource = v || mode==='ratio';
      const a = r+'Ω', b = s ? s+'Ω' : '他の枝';
      const result = name+'　'+(mode==='ratio' ? label : value(unit));
      let svg = text(160,18,result,solved ? warm : ink,17);
      if (withSource) {
        svg += path('M35 87V49H91 M105 49H285V87') + line(91,36,91,62) + line(105,42,105,56,ink,4)
          + text(73,39,'＋',blue,14) + (v ? box(132,35,56,25,pale,'none') + text(160,47,v+'V',blue,16) : '')
          + (solved ? arrow(265,49,217,49,blue,3) : '');
      }
      if (parallel) {
        const y = withSource ? 81 : 58, bottom = withSource ? 115 : 106;
        svg += path('M35 '+y+'H285V'+bottom+'H35Z') + bead(35,y) + bead(285,y)
          + resistor(137,y,a,mode==='branch') + resistor(137,bottom,b)
          + (withSource ? arrow(58,y,92,y,blue) + arrow(58,bottom,92,bottom,mint) : '');
        if (!withSource) svg += line(14,y,35,y)+line(285,y,306,y);
        if (solved && mode==='total') {
          // Use the exact fraction even when the branch currents repeat.
          const amps = d => Number.isInteger(v/d*100) ? num(v/d)+'A' : v+'/'+d+' A';
          svg += box(186,y-13,77,26,pale,'none') + text(224,y,amps(r),blue)
            + box(186,bottom-13,77,26,'#ddf5ed','none') + text(224,bottom,amps(s),mint);
        }
      } else {
        const x = target===r ? 96 : 224;
        svg += line(35,87,285,87)+resistor(96,87,a,isDrop && x===96)+resistor(224,87,b,isDrop && x===224);
        if (!withSource) svg += bead(35,87)+bead(285,87)+text(160,51,'直列',mint);
        if (isDrop) svg += path('M'+(x-39)+' 96v20h78v-20',warm,'none',2);
        if (solved && mode==='total') svg += text(160,118,'合成抵抗 '+num(eq)+'Ω',mint);
        if (solved && withSource) svg += arrow(133,87,185,87,mint);
      }
      return figure(svg,(parallel ? '並列' : '直列')+'の'+a+'と'+b+(v ? '、電源'+v+'V' : '')+'。'+result,
        parallel ? '上下の枝の両端が同じ点につながります。' : '二つの抵抗を同じ電流が通ります。',
        mode==='ratio' ? '電圧が等しいので、電流の比は抵抗の逆比です。' : formula+' ＝ '+answer);
    }

    function interval(given,secs,type) {
      const rate = type==='仕事率', charge = type==='電流';
      const u = rate ? 'W' : charge ? 'A' : 'J', input = rate ? 'J' : charge ? 'C' : 'W';
      const perSecond = rate || charge;
      if (!valid(perSecond ? given/secs : given*secs,u)) return null;
      const unitWidth = 244/secs;
      if (secs > 60 || secs < 1) return null;
      let svg = clock(47,23)+text(101,23,secs+'秒間',mint,16)
        +text(216,23,(perSecond?'合計 ':'電力 ')+given+input,blue,16)+box(38,47,244,38,pale,blue);
      for (let j=1; j<secs; j++) svg += line(38+j*unitWidth,48,38+j*unitWidth,84,'#94bbdc',1.5);
      if (solved) svg += box(38,47,unitWidth,38,gold,warm,2);
      svg += pad(solved ? given+(perSecond?' ÷ ':' × ')+secs+' =' : type,value(u));
      return figure(svg,secs+'秒、'+given+input+'。'+type+'は'+value(u),'時間を１秒ずつに区切った図です。',
        perSecond ? '合計を秒数で割り、１秒あたりの量を求めます。' : '１秒あたりの電力量に秒数をかけます。');
    }
    function electricity() {
      const numbers = unit => Array.from(q.matchAll(new RegExp('(\\d+(?:\\.\\d+)?)'+unit,'g')),m=>Number(m[1]));
      const [v] = numbers('V'), [i] = numbers('A'), [t] = numbers('秒'), [power] = numbers('W(?!h)');
      const [r,s,target] = numbers('Ω');
      const denki = pack==='nyushi_rika_denki', core = pack==='nyushi_rika';
      const basic = pack==='kiso_rika_denryu';
      if ((denki || basic) && /電力|発熱|ジュール|何J|熱量/.test(q) && !/Wh/.test(q) && power && t && answer.endsWith('J'))
        return interval(power,t,'電力量');
      if (basic && /導線を\d+C/.test(q)) return interval(numbers('C')[0],t,'電流');
      if (denki && /(?:Wh|J)$/.test(answer) && /Wh/.test(q)) {
        const toJ = answer.endsWith('J');
        const [amount,unit] = q.match(/(\d+(?:\.\d+)?)(Wh|kJ|J)/)?.slice(1) || [];
        if (unit !== (toJ ? 'Wh' : 'J') && !(unit==='kJ' && !toJ)) return null;
        const factor = unit==='kJ' ? 3.6 : 3600;
        if (!valid(toJ ? amount*factor : amount/factor,toJ?'J':'Wh')) return null;
        const svg = text(160,23,'電力量の単位',ink,17)
          + box(14,54,103,48,pale,blue)+text(65,78,amount+unit,blue,17)
          + arrow(127,78,193,78,mint,3)+text(160,56,solved?(toJ?'×':'÷')+factor:'換算',mint)
          + box(203,54,103,48,gold,warm)+text(254,78,value(toJ?'J':'Wh'),warm,17);
        return figure(svg,amount+unit+'を'+(toJ?'J':'Wh')+'に換算','時と秒の関係に注目。','1Wh ＝ 3600J ＝ 3.6kJ');
      }
      if ((denki && ((n>=66 && n<=95) || n>=146)) || (core && n===13) || (basic && (n===43 || (n>=66&&n<=70)))) {
        if (!r || !/並列/.test(q)) return null;
        const branch = denki && ((n>=88&&n<=95) || n>=148);
        const other = branch ? (s!==r ? s : null) : s || (/二[本つ個]/.test(q) ? r : null);
        if (!other && !branch) return null;
        return circuit(true,r,other,v,branch ? 'branch' : n===43 ? 'ratio' : answer.endsWith('Ω') ? 'resistance' : 'total');
      }
      if ((denki && n>=31 && n<=65) || (core && n===12) || (basic && n>=61&&n<=65)) {
        if (!r || !/直列|順に/.test(q)) return null;
        if (n===59 && !s && i) return component(null,i,r);
        if (!s) return null;
        return circuit(false,r,s,v,answer.endsWith('Ω')?'resistance':answer.endsWith('V')?'drop':'total',target || (r===s ? r : null));
      }
      if (denki || (basic && n>=51&&n<=95) || (core && [14,16].includes(n)) || (pack==='nyushi_rika_keisan' && n<=15)) {
        if (power && t && !r) return interval(power,t,'発熱量');
        if (r && s && r!==s && !/Ωから\d+Ωに替えた/.test(q)) return null;
        return component(v,i,s||r,t);
      }
      return null;
    }

    function springs(f,cm,next) {
      const extension=next*cm/f;
      if (!valid(extension,'cm')) return null;
      // Draw both springs from the same zero line, with a shared scale.
      const scale=124/Math.max(cm,extension);
      function spring(y,load,delta,unknown) {
        const x = 112+delta*scale;
        let d='M24 '+y+'h6';
        for (let j=1;j<=16;j++) d+='L'+(30+j*(x-32)/17)+' '+(y+(j%2?-9:9));
        const color = unknown ? warm : blue;
        return path(d+'L'+x+' '+y,ink,'none',2)
          +arrow(x,y,x+28,y,color)+text(x+35,y,load+'N',color,15,'start')
          +path('M112 '+(y+14)+'v4H'+x+'v-5',color,'none',1.7)
          +text((112+x)/2,y+30,unknown ? value('cm') : cm+'cm',color,15);
      }
      const svg = line(23,14,23,109,ink,5)+line(112,12,112,45,mint,2,true)+line(112,74,112,106,mint,2,true)
        + spring(26,f,cm,false)+spring(87,next,extension,true);
      return figure(svg,f+'Nで'+cm+'cmのびるばねを'+next+'Nで引くとのびは'+value('cm'),
        '緑の破線から先が、ばねの「のび」です。',cm+' ÷ '+f+' × '+next+' ＝ '+answer+'（のび）');
    }
    function mass(amount,unit,reverse) {
      const massUnit = reverse ? answer.replace(/^[\d.]+/,'') : unit;
      if (!['g','kg'].includes(massUnit)) return null;
      const factor = massUnit==='g' ? 0.01 : 10;
      if (!valid(reverse ? amount/factor : amount*factor,reverse ? massUnit : 'N')) return null;
      const m = reverse ? value(massUnit) : amount+unit, w = reverse ? amount+'N' : value('N');
      const svg = box(32,19,111,48,pale,blue)+text(87,43,m,blue,19)+arrow(87,68,87,120,warm,4)
        +text(168,43,'質量',ink,16,'start')+line(106,96,154,96,warm,1.5,true)
        +text(168,96,'重さ　'+w,warm,17,'start');
      return figure(svg,'質量 '+m+' の物体にはたらく重力 '+w,'物体の質量と、下向きの重力を見比べよう。',
        'この場所では、質量100g あたり約1Nです。');
    }
    function pressure(f,area) {
      if (!valid(f/area,'Pa')) return null;
      let svg=path('M32 80L59 48H286L259 80Z',blue,pale)
        + text(160,64,'面積 '+area+'m²',blue,16)+text(160,22,'合計 '+f+'N',ink,16);
      for (const x of [68,100,220,252]) svg+=arrow(x,17,x,46,warm);
      return figure(svg+pad(solved ? f+' ÷ '+area+' ＝':'圧力',value('Pa')),
        '面積'+area+'m²に垂直に加わる力の合計は'+f+'N。','橙色の矢印は面に垂直な力です。','圧力は１m²あたりにはたらく力です。');
    }
    function movement(distance,force,work,time,speed) {
      const isWork = force || work;
      const u = force ? 'J' : work ? 'N' : time ? 'm/s' : '秒';
      const given = force || work || time || speed;
      const result = force ? force*distance : work ? work/distance : distance/given;
      if (!valid(result,u)) return null;
      const what = force ? '仕事' : work ? '力' : time ? '速さ' : '時間';
      const formula = force ? force+' × '+distance : work ? work+' ÷ '+distance : distance+' ÷ '+given;
      const tag = force ? '力 '+force+'N' : work ? '仕事 '+work+'J' : time ? time+'秒間' : '速さ '+speed+'m/s';
      const cart = x => box(x-24,40,48,20,pale,blue)+circle(x-14,65,5,ink,'white')+circle(x+14,65,5,ink,'white');
      const svg = line(15,71,305,71)+cart(43)+'<g opacity=".45">'+cart(277)+'</g>'
        + arrow(75,50,237,50,warm,3)+text(155,27,tag,warm,16)
        + path('M43 77v7H127 M277 77v7H193',blue,'none',2)+text(160,83,distance+'m',blue,15)
        +pad(solved ? formula+' ＝' : what,value(u));
      return figure(svg,tag+'、移動距離 '+distance+'m。'+what+'は'+value(u),'左から右へ進む様子を表しています。',
        isWork ? '仕事 ＝ 力の大きさ × 力の向きに動いた距離' : '距離 ＝ 速さ × 時間');
    }
    function forces(right,left) {
      const factor = 114/Math.max(right,left);
      const delta = right-left, dir=delta>0?'右':'左';
      const sum = delta ? dir+'向き '+Math.abs(delta)+'N' : '0N';
      if (delta ? ![dir,dir+'向き'+Math.abs(delta)+'N',dir+'向きに'+Math.abs(delta)+'N'].includes(answer)
                : !['0N','つり合う'].includes(answer)) return null;
      const svg = box(140,33,40,35,pale,ink)+arrow(140,50,140-left*factor,50,blue,4)
        +arrow(180,50,180+right*factor,50,mint,4)+text(90,24,left+'N',blue,17)+text(230,24,right+'N',mint,17)
        +line(160,70,160,93,ink,1.5,true) + (solved && delta ? arrow(160,89,160+delta*factor,89,warm,3.5) : '')
        +text(160,115,'合力　'+(solved ? sum : '？'),warm,16);
      return figure(svg,'一直線上に右へ'+right+'N、左へ'+left+'N。','矢印の長さは力の大きさを表します。','反対向きなので、大きい力から小さい力を引きます。');
    }
    function physics() {
      let m;
      if ((m=/(\d+(?:\.\d+)?)Nで(\d+)cmの(?:びる)?ばね(?:に|の)(\d+)N/.exec(q))) return springs(+m[1],+m[2],+m[3]);
      if ((m=/ばね定数(\d+)N\/cmで(\d+)N/.exec(q))) return springs(+m[1],1,+m[2]);
      if ((m=/(\d+(?:\.\d+)?)(kg|g)/.exec(q)) && /重さ|ばねばかり/.test(q) && /N$/.test(answer)) return mass(+m[1],m[2],false);
      if ((m=/(\d+)Nの?(?:物体の)?質量は約/.exec(q))) return mass(+m[1],'N',true);
      if (/圧力|何Pa/.test(q) && /垂直/.test(q)) return pressure(+q.match(/(\d+)N/)?.[1],+q.match(/(\d+)m²/)?.[1]);
      if ((m=/移動方向に(\d+)Nの力を加えて(\d+)m/.exec(q))) return movement(+m[2],+m[1]);
      if ((m=/(\d+)Jの仕事を(\d+)秒/.exec(q))) return interval(+m[1],+m[2],'仕事率');
      if ((m=/(\d+)mを(\d+)(秒|m\/s)で進/.exec(q))) return movement(+m[1],null,null,m[3]==='秒'?+m[2]:null,+m[2]);
      if ((m=/右(?:向き)?(?:にはばねばかりで)?(\d+)N.*左(?:向き)?(?:にはばねばかりで)?(\d+)N/.exec(q))) return forces(+m[1],+m[2]);
      if ((m=/(\d+)N右向きと(\d+)N左向き/.exec(q))) return forces(+m[1],+m[2]);
      if ((m=/(\d+)Nと(\d+)Nの反対向き/.exec(q))) return forces(+m[1],+m[2]);
      if (pack!=='nyushi_rika') return null;
      if (n===9 && /仕事/.test(q) && /力の向き|移動方向/.test(q)) return movement(+q.match(/(\d+)m/)?.[1],null,+q.match(/(\d+)J/)?.[1]);
      if (n===3 && /30°/.test(q) && /斜面/.test(q) && /分力/.test(q)) {
        const w=+q.match(/(\d+)N/)?.[1];
        if (w ? !valid(w*0.5,'N') : answer!=='半分') return null;
        const svg=path('M27 115H204V13Z',blue,pale) +path('M85 115A58 58 0 0 0 77 86',blue)
          +text(104,101,'30°',blue)+ '<g transform="translate(150 44) rotate(-30)">'+box(-18,-24,36,24,gold)+'</g>'
          +arrow(144,34,144,116,ink,3)+text(253,88,'重力'+(w?' '+w+'N':''),ink)
          +arrow(144,34,108.5,54.5,warm,3)+text(69,39,solved ? answer : '分力？',warm)
          +(solved ? line(108.5,54.5,144,116,mint,2,true) : '');
        return figure(svg,'30°の斜面。重力は鉛直下向き、分力は斜面に沿って下向き。','斜面に沿った橙色の矢印に注目。','斜面に沿う力は、重力の大きさ × sin30° です。');
      }
      if (n===8 && /打点/.test(q) && (m=/(\d+)Hz/.exec(q)) && valid(1/m[1],'秒')) {
        let svg = text(160,22,m[1]+'Hz の記録タイマー',ink,16)+box(17,43,286,35,pale,blue);
        for (let x=40;x<=280;x+=40) svg+=circle(x,60,4,ink,ink);
        svg+=path('M120 70v22h40V70',warm,'none',2)+text(140,112,value('秒'),warm,16);
        return figure(svg,m[1]+'Hzで打った隣り合う２点の時間。','橙色で囲んだ１区間にかかる時間を考えよう。','１秒を'+m[1]+'等分すると、１区間は'+answer+'です。');
      }
      if (n>=5 && n<=7 && /水/.test(q)) {
        let svg=box(19,30,282,92,pale,'none') + path('M19 15V122H301V15') + line(19,30,301,30,blue);
        if (n===5 && /底面積/.test(q) && /同じ深さ/.test(q)) {
          const areas = [...q.matchAll(/(\d+)cm²/g)].map(x=>x[1]+'cm²');
          svg+=box(60,48,52,39,'white',ink)+box(197,48,74,39,'white',ink)
            +text(86,67,areas[0]||'小',ink)+text(234,67,areas[1]||'大',ink)
            +line(30,88,290,88,warm,2.5,true)+text(160,105,'同じ深さ',warm);
          return figure(svg,'底面積の異なる２つの物体の底が、同じ深さにある。','破線は２つの底の位置です。','同じ水中なら、深さが等しいところの水圧は同じです。');
        }
        if (n===6 && /水圧/.test(q) && /深さ|水深/.test(q)) {
          const depths = [...q.matchAll(/(\d+)cm/g)].map(x=>x[1]+'cm');
          for (const [j,y] of [66,102].entries()) {
            const x=50+j*100;
            svg+=arrow(x,31,x,y,blue)+text(x+9,y-15,depths[j]||(j?'深さ２倍':'深さ１'),ink,15,'start')
              +line(x,y,297,y,blue,1.5,true)+bead(298,y);
            if (solved) svg+=arrow(298,y,298-24*(j+1),y,warm,3);
          }
          return figure(svg,'水面から異なる深さの２点で水圧を測る。','水面からの深さを見比べよう。','深さが２倍になると、水の重さによる圧力も２倍です。');
        }
        if (n===7 && /浮/.test(q)) {
          svg+=box(125,18,70,39,gold,ink)+text(160,37,q.match(/\d+g/)?.[0]||'物体')
            +text(160,103,solved ? '２力がつり合う' : '水面で静止',ink);
          if (solved) svg+=arrow(97,61,97,17,mint)+text(65,40,'浮力',mint)+arrow(223,17,223,61,warm)+text(254,40,'重力',warm);
          return figure(svg,'水面に浮かび、静止した物体。','上下方向にはたらく力を考えよう。','上向きの浮力と下向きの重力が同じ大きさです。');
        }
      }
      return null;
    }

    function quantities() {
      let m;
      if ((m=/^(質量|密度)([\d.]+)g(?:\/cm³)?・体積(\d+)cm³の/.exec(q))) {
        const massGiven=m[1]==='質量', a=+m[2], volume=+m[3];
        if (!valid(massGiven?a/volume:a*volume,massGiven?'g/cm³':'g')) return null;
        const density = massGiven ? value('g/cm³') : m[2]+'g/cm³';
        const mass = massGiven ? a+'g' : value('g');
        const svg=path('M22 37L46 18H134L110 37Z',blue,'#f3faff')+path('M110 37L134 18V90L110 109Z',blue,'#badff4')
          +box(22,37,88,72,pale,blue,1)+text(66,58,'体積',blue)+text(66,83,volume+'cm³',blue,17)
          +text(217,24,'質量',ink)+text(217,48,mass,massGiven?blue:warm,18)
          +line(157,67,285,67,mint,1.8,true)+text(217,86,'密度',ink)+text(217,110,density,massGiven?warm:blue,17);
        return figure(svg,'体積 '+volume+'cm³、質量 '+mass+'、密度 '+density,'密度は１cm³あたりの質量です。',
          massGiven ? '質量 ÷ 体積 ＝ '+density : '密度 × 体積 ＝ '+mass);
      }
      if ((m=/^飽和(\d+)g\/m³・湿度(\d+)%/.exec(q)) || (m=/^溶質(\d+)gの溶液(\d+)g/.exec(q))) {
        const humid=q.startsWith('飽和'), a=+m[1], b=+m[2];
        if (!valid(humid?a*b/100:a/b*100,humid?'g/m³':'%')) return null;
        const whole = humid?'飽和 '+a+'g/m³':'溶液 '+b+'g', part=humid?'湿度 '+b+'%':'溶質 '+a+'g';
        const span = humid ? 260*b/100 : 260*a/b;
        let svg=text(30,23,part,blue,15,'start')+text(290,23,whole,ink,15,'end')
          +box(30,47,260,30,'white',ink,2)+box(30,47,span,30,pale,blue,1)+line(30+span/2,48,64,37,blue,1.6);
        if (solved) for(let j=1;j<10;j++) svg+=line(30+26*j,68,30+26*j,77,mint,1.4);
        svg+=pad(humid?'水蒸気量':'質量パーセント濃度',value(humid?'g/m³':'%'));
        return figure(svg,whole+'のうち、青い部分が'+part,'棒全体を100%として、青い部分に注目。',
          humid ? a+' × '+b+' ÷ 100 ＝ '+answer : a+' ÷ '+b+' × 100 ＝ '+answer);
      }
      if ((m=/^(銅|マグネシウム)(\d+)gが(?:全てCuO|酸化マグネシウム)になる酸素/.exec(q))) {
        const metal=m[1], grams=+m[2], ratio=metal==='銅' ? 4 : 3;
        if (!valid(grams*(5-ratio)/ratio,'g')) return null;
        const svg = text(105,23,metal,ink,16)+text(105,49,grams+'g',blue,18)
          +text(194,36,'＋',ink,22)+text(248,23,'酸素',ink,16)+text(248,49,value('g'),warm,18)
          + (solved ? Array.from({length:5},(_,j)=>box(31+j*52,72,48,24,j<ratio?pale:gold,j<ratio?blue:warm)).join('')
              +text(160,114,'質量比　'+ratio+'：'+(5-ratio),ink)
              : arrow(160,65,160,88,mint)+text(160,109,metal==='銅'?'酸化銅（CuO）':'酸化マグネシウム',mint,16));
        return figure(svg,metal+' '+grams+'gと結びつく酸素の質量を求める。','金属と酸素が結びつく質量比を考えよう。',
          grams+' ÷ '+ratio+' × '+(5-ratio)+' ＝ '+answer);
      }
      if ((m=/^P波(\d+)km\/s、S波(\d+)km\/s。初期微動継続時間(\d+)秒/.exec(q))) {
        const p=+m[1], s=+m[2], t=+m[3];
        if (p!==2*s || !valid(p*s*t/(p-s),'km')) return null;
        const svg = text(21,18,'発生',ink,14,'start')+text(160,18,'P波の到着',blue,14)+text(275,18,'S波の到着',warm,14)
          +arrow(22,42,304,42,ink,2)+bead(39,42)+circle(160,42,5,blue,blue)+circle(281,42,5,warm,warm)
          +path('M160 53v8h121v-8',mint,'none',2)+text(221,78,'差 '+t+'秒',mint,16)
          +text(88,78,'P波 '+p+'km/s',blue)+text(88,109,'S波 '+s+'km/s',warm)
          +text(226,109,'距離 '+value('km'),ink);
        return figure(svg,'先にP波、次にS波が到着。到着時刻の差は'+t+'秒。','横軸は時刻。２つの波の到着の差に注目。','P波の速さはS波の２倍。P波は'+t+'秒で届くので '+p+' × '+t+' ＝ '+answer);
      }
      return null;
    }

    function symbol() {
      if (pack!=='kiso_rika_denryu' || item.longVersion || !/回路|円の中/.test(q)) return null;
      let svg=line(50,60,270,60);
      if ([1,2,12].includes(n) && /電源|二重線/.test(q)) {
        svg=path('M50 60H149 M171 60H270')+line(149,29,149,91,n===1 ? blue : ink,3)
          +line(171,44,171,76,n===2 ? blue : ink,6);
        if (solved) svg+=text(116,33,'＋',blue,20)+text(201,33,'−',warm,20);
      } else if ([3,15].includes(n) && /長方形/.test(q)) {
        svg+=box(113,42,94,36,'white',ink,1)+(n===15 ? arrow(112,93,211,25,blue) : '');
      } else if (n>=4 && n<=8 && /円|丸/.test(q)) {
        const letter=q.match(/(?:に|にある)([MAGV])/)?.[1];
        if (!letter && !q.includes('×')) return null;
        svg+=circle(160,60,33,ink,'white')+(letter ? text(160,60,letter,blue,27) : path('M137 37L183 83 M137 83L183 37',blue));
      } else if ((n===9 || n===10) && /接点/.test(q)) {
        svg=path('M50 60H117 M203 60H270')+line(117,60,203,n===9 ? 25 : 60,blue,3)
          +circle(117,60,5,ink,'white')+circle(203,60,5,ink,'white');
      } else if (n===16 && /交点/.test(q)) {
        svg+=line(117,24,117,94)+line(203,24,203,94)+circle(117,60,5,blue,blue)+circle(203,60,5,blue,blue);
      } else if (n===17 && /三つ枝/.test(q)) {
        svg+=line(160,60,160,94)+circle(160,60,5,blue,blue);
      } else return null;
      svg+=text(160,113,solved ? answer : '回路記号',solved ? warm : ink,16);
      return figure(svg,solved ? answer+'の回路記号' : '設問にある記号を導線の間に描いた図。',
        '線の長さや、記号の形を見比べよう。','この記号のポイントは「'+answer+'」です。');
    }

    function poles() {
      const magnet=/じしゃく|磁石/.test(q), negative = /N極とS極|正電気と負電気|異種の電気/.test(q);
      if (!/N極同士|N極とS極|同じ極どうし|正電気と負電気|同符号の電荷|[同異]種の電気/.test(q)) return null;
      if (!(negative ? /引き合/ : /反発|しりぞけ/).test(answer)) return null;
      function pole(x, north) {
        return box(x-21,38,42,39,north?gold:pale,north?warm:blue,2)+text(x,57,north?'N':'S',north?warm:blue,19);
      }
      function charge(x,pos) {
        return circle(x,57,23,pos?warm:blue,pos?gold:pale)+text(x,57,pos?'＋':'−',pos?warm:blue,23);
      }
      const svg=(magnet ? pole(54,false)+pole(96,true)+pole(224,!negative)+pole(266,negative) : charge(92,true)+charge(228,!negative))
        + (solved ? arrow(83,94,negative?134:32,94,mint,3)+arrow(237,94,negative?186:288,94,mint,3) : text(160,57,'？',ink,21))
        +text(160,116,solved ? answer : '近づけると？',ink,16);
      return figure(svg,magnet ? (negative?'N極とS極':'N極とN極') : (negative?'正負の電荷':'２つの正の電荷'),
        '向かい合う２つの印に注目。',negative ? '互いに近づく向きに力がはたらきます。' : '互いに離れる向きに力がはたらきます。');
    }

    function friction() {
      if (item.longVersion || !/摩擦/.test(q)) return null;
      const incline = /斜面を下る箱/.test(q);
      if (!incline && !/水平な床を右へ滑る箱|静止した箱を右へ引く力/.test(q)) return null;
      const rest = q.includes('静止'), name=rest?'引く力':'動く向き';
      let svg = '<g transform="translate(160 68) rotate('+(incline?'13':'0')+')">'
        +path('M-122 18H122V27H-122Z',blue,pale,2)
        +box(-29,-19,58,36,gold,ink,2)+arrow(29,-2,112,-2,blue,3)
        +text(70,-18,name,blue);
      if (solved) svg+=arrow(-29,15,-112,15,warm,3)+text(-74,-3,'摩擦力',warm);
      svg+='</g>';
      return figure(svg,(incline?'右下がりの斜面':'水平な床')+'の箱と、'+name+'。','箱と面がふれ合うところに注目。',
        rest?'箱が静止するので、摩擦力が引く力とつり合います。':'摩擦力は面に沿って、滑る向きと逆にはたらきます。');
    }

    if (pack==='kiso_rika_chikara') return physics() || poles() || friction();
    if (pack==='kiso_rika_denryu') return electricity() || symbol() || poles();
    if (pack==='nyushi_rika_keisan') return electricity() || physics() || quantities();
    if (pack==='nyushi_rika_denki') return electricity();
    if (pack==='nyushi_rika') return physics() || electricity() || poles();
    return null;
  });
})();
