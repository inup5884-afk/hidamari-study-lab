// Numeric statistics questions. Use the givens in the prompt, never the
// choice order. Keep the display and the answer check on the same calculation.
(() => {
  'use strict';
  const sum = values => values.reduce((total, x) => total + x, 0);
  const middle = values => values.slice(Math.floor((values.length - 1) / 2), Math.floor(values.length / 2) + 1);
  const median = values => {
    const mid = middle(values);
    return sum(mid) / mid.length;
  };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;

  window.StudyFigures?.register((item, solved, kit) => {
    if (!/^nyushi_sugaku_data-\d+$/.test(item.id)) return null;
    const q = item.prompt.replace(/\s/g, '');
    const match = q.match(/^(?:(\d+)クラスの標本人数|母集団(\d+)人、各クラスの標本人数)?(\d{1,2}(?:,\d{1,2}){4,8})(.+)は？$/);
    if (!match) return null;
    const [, classes, population, raw, topic] = match;
    const values = raw.split(',').map(Number);
    const sorted = [...values].sort((a, b) => a - b);
    const n = values.length, total = sum(values);
    const low = sorted[0], high = sorted[n - 1];
    if (!total || low === high) return null;
    const {ink, blue, mint, warm, pale, gold, line, path, text, circle, arrow} = kit;
    const green = '#d9f5eb', muted = '#abc5d5';
    const rect = (x,y,w,h,fill,stroke='none',rx=5,weight=1.6) =>
      '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+
      '" stroke="'+stroke+'" stroke-width="'+weight+'"/>';
    const formula = (str, y=113) => rect(18,y-15,284,30,gold,'none',12) + text(160,y,str,warm,17);
    const title = str => text(160,20,str,ink,16);
    const position = i => 160 + (i - (n - 1) / 2) * Math.min(48, 300 / n);
    const tile = (i,y,v,selected=false) =>
      rect(position(i)-14,y-14,28,28,selected?gold:pale,selected?warm:'none',7,2)
      + text(position(i),y,v,selected?warm:ink,16);
    const result = (expected, svg, alt, hint, explanation) => {
      if (String(expected) !== String(item.answer).trim()) return null;
      return {svg, alt, caption: solved ? explanation : hint};
    };
    const list = values.join('、');

    // A common zero baseline makes bar height proportional to the value.
    function bars(average, split) {
      const baseline = 94, scale = 52 / high, width = Math.min(28,210/n);
      const y = v => baseline - v * scale;
      let svg = '';
      values.forEach((v,i) => {
        const x = position(i);
        const color = split && i>=split ? mint : blue;
        svg += rect(x-width/2,y(v),width,baseline-y(v),color,'none',3);
        if (average && v > average) svg += rect(x-width/2,y(v),width,y(average)-y(v),warm,'none',2);
        if (average && v < average) svg += rect(x-width/2,y(average),width,y(v)-y(average),'#91dfc7','none',1);
        svg += text(x,113,v,ink,16);
      });
      svg += line(12,baseline,308,baseline,ink,2);
      if (average) svg += line(13,y(average),307,y(average),'white',4) + line(13,y(average),307,y(average),mint,2.5,true);
      return svg;
    }

    if (classes || population) {
      if (classes && (Number(classes)!==n || topic!=='の合計')) return null;
      if (population && (Number(population)<total || topic!=='。抽出率(%)')) return null;
      const rate = population && total*100/Number(population);
      const task = population ? '母集団 '+population+'人' : n+'クラス';
      const alt = task+'。各クラスの標本人数は '+list+' 人。';
      if (!solved) return result(rate || total,title(task+'　各クラスの標本人数')+bars(),alt,
        '棒１本が１クラス。下の数字は人数です。','');
      if (classes) {
        const split = Math.floor(n/2), left = sum(values.slice(0,split));
        const svg = formula(left+' ＋ '+(total-left)+' ＝ '+total+'人',21)+bars(null,split);
        return result(total,svg,alt+'標本は合計'+total+'人。','',
          '青の合計は'+left+'人、緑の合計は'+(total-left)+'人です。');
      }
      const w = 280*total/Number(population);
      let svg = text(20,20,'標本 '+total+'人',blue,16,'start')
        + text(300,20,task,ink,16,'end')
        + rect(20,45,280,30,pale,blue,4)+rect(20,45,w,30,blue,'none',3)
        + formula(total+' ÷ '+population+' × 100 ＝ '+rate+'%');
      for (let j=1; j<10; j++) svg+=line(20+j*28,48,20+j*28,72,'white',2);
      return result(rate,svg,alt+'母集団に占める標本の割合は'+rate+'%。','',
        '棒全体が母集団。１区切りは10%です。');
    }

    if (topic==='の平均') {
      const mean = total/n;
      if (!Number.isInteger(mean)) return null;
      const header = solved ? formula('平均　'+total+' ÷ '+n+' ＝ '+mean,21) : title('同じ高さにならすと？');
      return result(mean,header+bars(solved?mean:null),
        '値 '+list+' の棒グラフ。'+(solved?'平均は'+mean+'。':''),
        '棒の下の数字が、それぞれの値です。','橙の分を薄緑の部分に移すと、平均の高さにそろいます。');
    }

    if (topic==='を並べた中央値') {
      const mid = middle(sorted), med = median(sorted);
      const central = i => Math.abs(i - (n-1)/2) <= .5;
      let svg = '';
      // Preserve the original order while answering. Reveal the permutation
      // and trace the middle value(s) back to the original row afterwards.
      if (solved) {
        const order = values.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v);
        for (const focus of [false,true]) {
          order.forEach(({i},j) => {
            if (central(j)!==focus) return;
            svg += path('M'+position(i)+' 36C'+position(i)+' 48 '+position(j)+' 45 '+position(j)+' 58',
              focus?warm:muted,'none',focus?2.6:1.6);
          });
        }
        values.forEach((v,i)=>{ svg += tile(i,22,v); });
        sorted.forEach((v,i)=>{ svg += tile(i,72,v,central(i)); });
        svg += formula(mid.length===2 ? '('+mid.join(' ＋ ')+') ÷ 2 ＝ '+med : '中央値　'+med);
      } else {
        svg += title('もとの並び');
        values.forEach((v,i)=>{ svg += tile(i,60,v); });
        svg += text(16,106,'小さい',mint,15,'start')+arrow(74,106,246,106,mint)+text(304,106,'大きい',mint,15,'end');
      }
      return result(med,svg,'もとの並びは '+list+'。'+(solved?'小さい順で中央は '+mid.join(' と ')+'。':''),
        '左から小さい順に並べ替えてみよう。',mid.length===2?'偶数個なら、中央の２個を平均します。':'奇数個なら、ちょうど中央の値です。');
    }

    // Dot plots and ranges use the numeric scale, not the rank in the list.
    const xOf = v => 28 + 264*(v-low)/(high-low);
    if (topic==='の最頻値' || topic==='の範囲') {
      const mode = topic==='の最頻値';
      const counts = new Map();
      sorted.forEach(v=>counts.set(v,(counts.get(v)||0)+1));
      const levels = [...counts.keys()];
      const peak = Math.max(...counts.values()), top = levels.filter(v=>counts.get(v)===peak);
      if ((mode && (peak>3 || top.length!==1)) || (!mode && peak!==1)) return null;
      if (levels.some((v,i)=>i && xOf(v)-xOf(levels[i-1])<24)) return null;
      const correct = mode ? top[0] : high-low;
      const heading = mode ? '最頻値　'+correct+'（'+peak+'回）' : '範囲　'+high+' − '+low+' ＝ '+correct;
      let svg = solved ? formula(heading,21) : title(mode?'値ごとの個数':'数直線で見るデータ');
      svg += line(12,92,308,92,ink,2);
      for (const v of levels) {
        const x = xOf(v);
        const focus = solved && (mode ? v===correct : v===low || v===high);
        svg += line(x,92,x,98,ink,2)+text(x,114,v,focus?warm:ink,16);
        for (let j=0;j<counts.get(v);j++) svg += circle(x,81-17*j,6.1,focus?warm:blue,focus?gold:pale,2.3);
      }
      if (!mode && solved) svg += arrow(160,53,28,53,warm)+arrow(160,53,292,53,warm)
        +line(28,60,28,70,warm,2,true)+line(292,60,292,70,warm,2,true);
      return result(correct,svg,'値と個数の図。'+levels.map(v=>v+'が'+counts.get(v)+'個').join('、')+'。',
        mode?'丸１つが１個。同じ値は縦に積みます。':'左端と右端の値を見比べよう。',
        mode?'いちばん高い列の下の数字が最頻値です。':'両端の値の差がデータの範囲です。');
    }

    const q1 = topic==='の第1四分位数Q1', q3 = topic==='の第3四分位数Q3';
    const iqr = topic==='の四分位範囲';
    if (q1 || q3 || iqr) {
      // For an odd number of data points, omit the median from both halves.
      const half = Math.floor(n/2);
      const lower = sorted.slice(0,half), upper = sorted.slice(n-half);
      const a = median(lower), b = median(upper), med = median(sorted);
      const answer = q1?a:q3?b:b-a;
      const ordered = '小さい順に '+sorted.join('、')+'。';
      if (solved && iqr) {
        const five = [low,a,med,b,high];
        if (five.some((v,i)=>i && xOf(v)-xOf(five[i-1])<28)) return null;
        const x1=xOf(a), x2=xOf(b), center=(x1+x2)/2;
        let svg = formula('四分位範囲　'+b+' − '+a+' ＝ '+answer,21)
          +text(x1,53,'Q1',blue,16)+text(x2,53,'Q3',mint,16)
          +arrow(center,53,x1+20,53,warm,2)+arrow(center,53,x2-20,53,warm,2)
          +line(xOf(low),82,xOf(high),82)+line(xOf(low),73,xOf(low),91)+line(xOf(high),73,xOf(high),91)
          +rect(x1,68,xOf(med)-x1,28,pale,blue,1,2.4)
          +rect(xOf(med),68,x2-xOf(med),28,green,mint,1,2.4)
          +line(xOf(med),68,xOf(med),96,ink,3);
        five.forEach((v,i)=>{ svg += text(xOf(v),114,v,i===1?blue:i===3?mint:ink,16); });
        return result(answer,svg,'箱ひげ図。最小値、Q1、中央値、Q3、最大値の順に '+five.join('、')+'。','',
          '箱の幅が四分位範囲です。Q3 から Q1 を引きます。');
      }
      const start = q3?n-half:0;
      const chosen = middle(q3?upper:lower);
      const indices = start + (half-chosen.length)/2;
      let svg = '';
      for (const side of [0,n-half]) {
        const from=position(side)-12, to=position(side+half-1)+12;
        const color = side===0 ? blue : mint;
        svg += text((from+to)/2,19,side===0?'下半分':'上半分',color,15)
          +path('M'+from+' 41V34H'+to+'V41',color,'none',2);
      }
      sorted.forEach((v,i)=>{
        const focus = solved && i>=indices && i<indices+chosen.length;
        svg += i===half && n%2 ? text(position(i),62,v,ink,15) : tile(i,62,v,focus);
      });
      const label=q1?'Q1':q3?'Q3':'Q1 と Q3';
      if (solved) svg += formula(label+' ＝ '+(chosen.length===2?'('+chosen.join(' ＋ ')+') ÷ 2 ＝ ':'')+answer);
      else svg += text(160,108,label+' を考えよう',ink,16);
      return result(answer,svg,ordered+'下半分は '+lower.join('、')+'、上半分は '+upper.join('、')+'。',
        n%2?'全体の中央の１個を除いて、２組に分けます。':'小さい順に並べ、同じ個数ずつ２組に分けます。',
        label+' は'+(q1?'下':'上')+'半分の中央値です。');
    }

    const frequency = topic.match(/^で(\d+)(以下)?の(累積)?相対度数(\(%\))?$/);
    if (!frequency || Boolean(frequency[2])!==Boolean(frequency[3])) return null;
    const target=Number(frequency[1]), cumulative=!!frequency[2], percent=!!frequency[4];
    const select = v => cumulative ? v<=target : v===target;
    const count = values.filter(select).length;
    if (!count || count===n) return null;
    const divisor = gcd(count,n);
    const ratio = percent ? count*100/n : (count/divisor)+'/'+(n/divisor);
    const label = cumulative ? target+'以下' : '値が'+target;
    const calculation = percent ? count+' ÷ '+n+' × 100 ＝ '+ratio+'%'
      : count+'/'+n+(divisor>1?' ＝ '+ratio:'');
    let svg = title(solved ? label+'　'+count+'個 ／ 全体 '+n+'個' : label+'のデータは何個？');
    sorted.forEach((v,i)=>{ svg += tile(i,57,v,solved && select(v)); });
    if (solved) {
      const first = sorted.findIndex(select), x=position(first)-12, right=position(first+count-1)+12;
      svg += path('M'+x+' 77V84H'+right+'V77',warm,'none',2)+formula(calculation);
    } else {
      svg += path('M'+(position(0)-12)+' 80V88H'+(position(n-1)+12)+'V80',blue,'none',2)
        + text(160,112,'全体 '+n+'個',blue,16);
    }
    return result(ratio,svg,'値 '+list+'。'+label+'のデータの割合を求める。',
      cumulative?'指定の値と、それより小さい値を数えます。':'指定の値が何個あるか数えます。',
      percent?'個数を全体の個数で割り、100をかけます。':'対象の個数を分子、全体の個数を分母にします。');
  });
})();
