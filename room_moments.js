(() => {
  'use strict';
  const entries={
    cardboard:{title:'箱からテイクオフ',line:'空き箱の飛行場から、紙飛行機が出発だよ！',pose:'wave'},
    zabuton:{title:'ふわり、ひと休み',line:'座布団をぽんとたたいたら、羽が一枚ふわり。',pose:'sit'},
    window:{title:'朝の来客',line:'小鳥たちの声がしたよ。窓を開けて、おはよう！',pose:'wave'},
    'food-bowl':{title:'できたてのごはん',line:'湯気の向こうから、おいしそうなにおいがするよ。',pose:'stand'},
    'makeover-5':{title:'壁を歩くのはだれ？',line:'肉球がひとつ、ふたつ…。壁の上まで続いてる！',pose:'stand'},
    plant:{title:'葉っぱの宝石',line:'水やりのあとの葉っぱに、小さな虹色のしずく。',pose:'sit'},
    curtain:{title:'そよ風のおみやげ',line:'カーテンのすきまから、若葉が一枚舞い込んだよ。',pose:'wave'},
    bookshelf:{title:'星のしおり',line:'星のしおりを挟んだ本、今日はどこまで読もう？',pose:'read'},
    yarn:{title:'毛糸のらくがき',line:'ころころ転がった毛糸の先に、ハートができた！',pose:'sit'},
    'makeover-10':{title:'ひと針ずつ',line:'丸いラグをぐるりと縫ったら、小花が咲いたよ。',pose:'sit'},
    lamp:{title:'あと一ページだけ',line:'ランプの下で、物語の続きをもう少しだけ。',pose:'read'},
    picture:{title:'絵の中のともだち',line:'絵のねこに手を振ったら、ほっぺが赤くなったよ。',pose:'wave'},
    clock:{title:'三時の合図',line:'ちょうど三時。ねこ時計がおやつの歌を歌うよ。',pose:'stand'},
    tower:{title:'てっぺんまでジャンプ',line:'いち、にの、さんっ！ てっぺんの星に届くかな？',pose:'wave'},
    'makeover-15':{title:'お部屋の開幕式',line:'旗を飾って、紙吹雪をぱらり。さあ、お披露目だよ！',pose:'wave'},
    goldfish:{title:'水の中の返事',line:'金魚に声をかけたら、ぷくぷくっと泡が三つ。',pose:'stand'},
    sofa:{title:'夢のつづき',line:'ソファの横でうとうと。本の月が浮かんできた…。',pose:'read'},
    trophy:{title:'ぴかぴかのごほうび',line:'毎日少しずつ磨いたトロフィー、今日もぴかぴか！',pose:'stand'},
    chandelier:{title:'七色のひかり',line:'シャンデリアのしずくが揺れて、光に色がついたよ。',pose:'stand'},
    'makeover-20':{title:'王さまの夜空',line:'今夜は特別。星空の窓に、金色の王冠を見つけたよ。',pose:'sit'},
    picnic:{title:'お部屋でピクニック',line:'虹の旗がひらひら。お部屋の中でも遠足気分だね。',pose:'wave'},
    blossom:{title:'桜の読書会',line:'ひらりと落ちた花びらを、今日のしおりにしよう。',pose:'read'},
    starlight:{title:'ひとつだけお願い',line:'星のライトから流れ星！ 願いごと、間に合った？',pose:'wave'},
    calico:{title:'小さな聞き役',line:'みけねこに読んであげたら、続きが気になるみたい。',pose:'read'},
    bunny:{title:'耳の先のお客さま',line:'うさぎの耳に、ちょうちょがとまりそう。そっとね。',pose:'sit'},
    teddy:{title:'森からのお届けもの',line:'くまさんを追って、森からみつばちが飛んできたよ。',pose:'stand'},
    mint:{title:'肉球のかくれんぼ',line:'マットをよく見て。小さな足あとが増えてるよ！',pose:'stand'},
    peach:{title:'足もとの花畑',line:'足もとの花畑に、今日も新しい花が仲間入り。',pose:'sit'},
    midnight:{title:'床の上の天文台',line:'図鑑を開いて、ラグの星と星をつないでみよう。',pose:'read'}
  };

  // Small illustrations in the original furniture coordinates. All geometry
  // and colours are fixed here, independent of the player's saved data.
  const cream='#fff8dc',gold='#ffdb6a',rose='#ef7d95',mint='#78d7ba';
  function at(x,y,art,angle=0,scale=1){
    return '<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')">'+art+'</g>';
  }
  function shape(d,fill,stroke='none',width=2.5){
    return '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  }
  const line=(d,stroke,width)=>shape(d,'none',stroke,width);
  const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
  const trail=d=>'<g stroke-dasharray="4 8">'+line(d,cream,3)+'</g>';
  function sparkle(x,y,size,color=cream){
    return at(x,y,shape('M0-16Q2-2 13 0Q2 2 0 16Q-2 2-13 0Q-2-2 0-16Z',color,'#ce8b38',1.5),8,size/16);
  }
  function star(x,y,angle=0,scale=1){
    return at(x,y,shape('M0-14 4-5 14-4 7 3 9 13 0 8-9 13-7 3-14-4-4-5Z',gold,'#b16a37',2)+dot(-3,-3,2,cream),angle,scale);
  }
  function paw(x,y,angle,fill,scale=1){
    return at(x,y,shape('M-10 5Q0-10 10 5Q14 14 0 10Q-14 14-10 5',fill)
      +[-10,-4,4,10].map((u,i)=>dot(u,i===0||i===3?-4:-10,3.1,fill)).join(''),angle,scale);
  }
  function heart(x,y,angle,scale=1){
    return at(x,y,shape('M0 13C-30-4-10-20 0-8C10-20 30-4 0 13Z',rose,'#9d4656',2)+line('M-10-4q1-4 5-3',cream),angle,scale);
  }
  function flower(x,y,scale=1){
    return at(x,y,Array.from({length:5},(_,i)=>at(0,0,shape('M0 0Q-14-15 0-19Q14-15 0 0','#ffe7de','#ca6478',1.6),72*i)).join('')
      +dot(0,0,5,gold),20,scale);
  }
  function note(x,y,angle,color){
    return at(x,y,shape('M0 4V-17Q12-16 12-5Q8-9 3-9V6C2 17-15 17-13 9Q-11 2 0 4Z',color,'#764346',2),angle);
  }
  function confetti(x,y,angle,color){
    return at(x,y,shape('M-5-9Q-7-2-3 8L5 6Q1-1 3-10Z',color,'#aa614a',1.4),angle);
  }
  function gem(x,y,fill){
    return at(x,y,shape('M0-13 8 1 0 13-8 1Z',fill,'#b38356',2)+line('M-4 1 0-7',cream,2));
  }
  function bubble(x,y,r){
    return dot(x,y,r+1,'#5b96ba')+dot(x,y,r,'#fff')+dot(x+1,y+1,r*.63,'#99dff5');
  }
  const sketches={
    cardboard:()=>trail('M166 311C95 292 115 237 161 262Q196 286 201 240')
      +shape('M169 225 240 194 214 248 203 227 191 236 192 220Z','#fffcf3','#826147',3)
      +shape('M192 220 235 197 203 227 191 236Z','#b2ddea','#826147',2)+sparkle(151,214,9),
    zabuton:()=>line('M546 322Q589 311 580 325Q572 332 568 325Q565 315 609 294',cream,3)
      +shape('M595 303Q594 276 628 267L620 279 632 273Q620 304 595 303','#fffaf2','#bc8469',2)
      +line('M591 309L617 283','#ce9a7b')+sparkle(572,283,11),
    window:()=>dot(314,118,15,'#fff4a5')
      +Array.from({length:8},(_,i)=>at(314,118,line('M0-21V-26',cream,3),i*45)).join('')
      +line('M437 112Q448 108 455 120Q461 108 474 107M475 136Q481 131 489 140Q496 130 504 131','#4a7282',3.5),
    'food-bowl':()=>line('M329 358C347 337 308 342 326 317M349 363C371 339 333 332 352 301','#fff7de',5)
      +heart(311,288,-14,.82),
    'makeover-5':()=>paw(89,224,42,'#c78161',1.1)+paw(138,203,15,'#b76b5b')+paw(156,156,42,'#a46250',1.18)
      +paw(205,130,31,'#b05d52')+sparkle(232,99,12),
    plant:()=>shape('M210 263Q230 282 219 291C200 302 198 280 210 263Z','#a8e7ef','#448ba2')
      +shape('M204 282Q212 290 221 280Q220 296 208 291Z','#c6bdfa')+line('M207 281L210 274','#fff',3)
      +sparkle(234,268,11)+sparkle(151,244,8),
    curtain:()=>line('M250 145Q178 107 182 139Q184 157 204 150Q210 146 203 141M251 172Q196 149 148 166','#fff9e3',4)
      +shape('M195 185Q218 173 231 193Q208 211 195 185','#91cc83','#547e50')
      +line('M190 182Q211 193 221 192','#547e50',2),
    bookshelf:()=>shape('M690 166H715V212L702 201 690 212Z','#c15e6d','#7e4141',2)
      +star(702,182,2,.59)+sparkle(675,153,12)+sparkle(727,161,8),
    yarn:()=>{
      const thread='M547 405C573 429 594 393 617 400C565 366 611 352 617 375C630 349 666 382 617 400Q642 422 695 397';
      return line(thread,'#99506d',6)+line(thread,'#ffb5d0',3);
    },
    'makeover-10':()=>trail('M283 393Q286 361 349 353')+flower(304,368,.77)+flower(287,401,.55),
    lamp:()=>'<g opacity=".15">'+[70,56,44].map(r=>dot(540,216,r,'#ffe07d')).join('')+'</g>'
      +shape('M520 235H562L614 340Q555 364 482 338Z','#ffeb975e')
      +line('M576 184L589 173M583 202L605 199M589 219L601 222',cream,4)+sparkle(564,266,10),
    picture:()=>heart(155,110,12,1.12)
      +line('M74 152L84 154M113 154L123 152','#fd9a95',5)
      +line('M68 157L58 156M69 162L62 165M126 157L136 156M126 162L134 165',cream,2),
    clock:()=>note(636,105,-12,rose)+note(602,142,14,mint)
      +line('M650 124Q640 138 648 149M642 119Q627 137 639 154','#ad6249',3),
    tower:()=>paw(205,297,-29,'#ba785a',.78)+paw(228,263,25,'#ad674c',.85)
      +trail('M225 249Q202 213 238 191')+star(247,183,-10,.95),
    'makeover-15':()=>confetti(92,92,40,rose)+confetti(130,124,-22,gold)+confetti(168,88,-35,mint)
      +confetti(195,119,33,'#bb9be9')+confetti(232,91,-17,'#8cbce8')
      +line('M570 91Q610 93 595 109Q585 114 584 104Q584 95 609 107Q629 116 618 131','#c67a5a',4),
    goldfish:()=>bubble(674,235,3)+bubble(682,222,5)+bubble(672,206,7)
      +line('M711 254Q714 271 704 277','#dcfcff',3)+sparkle(734,219,11),
    sofa:()=>shape('M605 243A24 24 0 1 0 630 279Q594 280 605 243',gold,'#ae793a',2)
      +sparkle(629,248,11)+sparkle(561,275,8)+dot(583,234,3,cream),
    trophy:()=>sparkle(195,129,23)+sparkle(254,148,14)+sparkle(184,174,8)
      +star(224,166,0,.7)+line('M200 149V177','#fff3bd',3),
    chandelier:()=>line('M355 35V65M447 35V65M330 51V76M470 51V76','#e1b94f',2)
      +gem(355,69,'#f89cb1')+gem(447,69,'#8edbdd')+gem(330,80,'#a6d499')+gem(470,80,'#c8acee')
      +sparkle(318,56,9)+sparkle(484,49,10),
    'makeover-20':()=>line('M472 114L481 135 521 125 521 104 505 119 493 99 486 125Z','#ffe483',2.6)
      +[[472,114],[481,135],[521,125],[521,104],[505,119],[493,99],[486,125]].map(([x,y])=>dot(x,y,3.4,cream)).join('')
      +sparkle(493,99,11)+sparkle(529,87,7),
    picnic:()=>line('M146 65Q128 69 118 54M152 77Q122 87 106 68M615 63Q633 76 652 61M610 80Q638 99 665 74','#ffefd1',4)
      +confetti(164,102,-28,gold)+confetti(598,109,20,mint)+confetti(630,124,-15,rose),
    blossom:()=>[[195,96,27],[151,140,44],[207,187,-18],[546,104,81],[602,162,13],[558,187,38]].map(([x,y,a])=>
      at(x,y,shape('M0 12Q-15-2-5-12L0-7 5-12Q14 0 0 12','#ffcedd','#c06885',1.7),a)).join(''),
    starlight:()=>shape('M435 105Q501 104 591 71L591 83Q511 111 435 105Z','#ffe9a3')
      +line('M485 117Q538 113 590 92','#fff6d7',2.5)+star(598,75,17,1.25)
      +sparkle(553,117,10)+sparkle(621,98,7),
    calico:()=>heart(140,310,18,1.12)+heart(111,279,-14,.67)
      +line('M32 327L21 314M46 320L42 303',cream,4),
    bunny:()=>trail('M62 244Q130 235 145 282Q156 311 119 320')
      +at(111,316,shape('M0 0C-29-31-32 4-12 4C-23 18-3 23 0 3C7 23 24 12 14 3C38-5 18-29 0 0Z','#c0adff','#684389')
        +line('M0-5L0 9','#724757',4)+dot(-13,-4,3,cream)+dot(13,-4,3,cream),-13),
    teddy:()=>trail('M43 280C83 258 94 308 69 307Q53 301 83 288Q124 276 148 312')
      +at(150,315,shape('M0 0C-32-17-2-31 0-9C14-32 26-9 0 0','#eafcfd','#78929d',2)
        +shape('M-16 2C-17-13 16-13 16 2S-16 16-16 2Z',gold,'#724735')
        +line('M-6-6Q-2 1-7 10M2-6Q6 2 2 10','#724735',4)+dot(11,1,2,'#492d2b'),20),
    mint:()=>paw(212,461,-40,cream,.67)+paw(237,435,-23,'#baffe6',.6)
      +paw(267,454,-48,cream,.73)+sparkle(298,438,9),
    peach:()=>flower(511,448,.9)+flower(480,465,.64)+flower(539,466,.53)
      +shape('M496 464Q502 451 513 464Q508 474 496 464M525 452Q531 437 543 443Q542 454 525 452',mint,'#3a8270',2),
    midnight:()=>line('M225 451L264 433 288 456 260 473 225 451 197 464','#ffeab7',2)
      +star(225,451,18,.75)+star(288,456,-4,.68)+dot(197,464,4,cream)+dot(264,433,4,cream)+dot(260,473,4,cream)
  };
  function accent(room,id){
    if(!Object.hasOwn(sketches,id))return;
    const layer=document.createElementNS('http://www.w3.org/2000/svg','g');
    layer.setAttribute('data-room-accent',id);
    layer.setAttribute('aria-hidden','true');
    layer.setAttribute('pointer-events','none');
    layer.setAttribute('stroke-linecap','round');
    layer.setAttribute('stroke-linejoin','round');
    layer.innerHTML=sketches[id]();
    room.querySelector(':scope > [data-room-accent]')?.remove();
    room.append(layer);
  }
  window.RoomMoments={entries,accent};
})();
