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

  // Details are in the original furniture coordinates. Soft highlights let
  // the artwork underneath supply the material, texture and contours.
  const cream='#fff9de',gold='#ffdf96';
  function at(x,y,art,angle=0,scale=1){
    return '<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')">'+art+'</g>';
  }
  function shape(d,fill,stroke='none',width=1.4){
    return '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  }
  const line=(d,stroke,width)=>shape(d,'none',stroke,width);
  const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
  const trail=d=>'<g stroke-dasharray="2 6" opacity=".65">'+line(d,cream,1.8)+'</g>';
  let serial=0;
  function glow(x,y,size,color=gold){
    const key='moment-light-'+(++serial);
    return '<radialGradient id="'+key+'"><stop stop-color="'+color+'" stop-opacity=".65"/>'
      +'<stop offset=".44" stop-color="'+color+'" stop-opacity=".24"/>'
      +'<stop offset="1" stop-color="'+color+'" stop-opacity="0"/></radialGradient>'
      +dot(x,y,size,'url(#'+key+')');
  }
  function light(x,y,size,color=gold){
    return glow(x,y,size*1.85,color)
      +at(x,y,shape('M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10Z','#fffef2'),8,size/10);
  }
  function mote(x,y,size,color=gold){
    return glow(x,y,size*3.4,color)+dot(x,y,size,cream);
  }
  function paw(x,y,angle,fill,scale){
    return at(x,y,shape('M-10 5Q0-10 10 5Q14 14 0 10Q-14 14-10 5',fill)
      +[-10,-4,4,10].map((u,i)=>dot(u,i===0||i===3?-4:-10,3.1,fill)).join(''),angle,scale);
  }
  function heart(x,y){
    return glow(x,y,16,'#ffb4a1')+at(x,y,
      shape('M0 10C-19-4-7-13 0-5C7-13 19-4 0 10Z','#f78a87c0','#fff0e0c9',1.2)
      +line('M-7-3q1-3 4-2',cream),12);
  }
  function flower(x,y){
    return at(x,y,Array.from({length:5},(_,i)=>at(0,0,shape('M0 0Q-6-7 0-10Q6-7 0 0','#fff2e0be'),72*i)).join('')
      +dot(0,0,2.8,gold),20);
  }
  function note(x,y,angle){
    return at(x,y,shape('M0 4V-17Q12-16 12-5Q8-9 3-9V6C2 17-15 17-13 9Q-11 2 0 4Z',cream,'#a9755a96',1.2),angle,.63);
  }
  function bubble(x,y,r){
    return at(x,y,'<circle r="6" fill="#edfaff21" stroke="#defaffb0" stroke-width="1.2"/>'
      +line('M-4 0Q-4-3-1-4','#fff',1.7)+line('M1 5Q4 4 5 2','#b4f6ff',1),0,r/6);
  }
  const sketches={
    cardboard:()=>trail('M166 311C95 292 115 237 161 262Q196 286 201 240')
      +shape('M169 225 240 194 214 248 203 227 191 236 192 220Z','#fffcf3','#927b6499')
      +shape('M192 220 239 195 203 227 191 236Z','#bdd5e2')+shape('M191 236 203 227 198 223Z','#8394af'),
    zabuton:()=>line('M566 323Q595 317 610 287','#fff7da8c')
      +shape('M595 303Q594 276 623 267L616 278 625 273Q620 300 595 303','#fff8eac9')
      +line('M590 309Q606 295 618 273','#fffef5')+mote(577,306,2),
    window:()=>glow(314,118,31)+line('M441 116Q448 111 455 120Q460 111 468 111M474 136Q481 132 486 140Q490 132 497 133','#544252ab',2),
    'food-bowl':()=>line('M329 358C347 337 308 342 326 317M349 363C371 339 333 332 352 301','#fff7de87',3)
      +glow(341,351,24,'#fff9de'),
    'makeover-5':()=>paw(111,208,42,'#a0503042',.68)+paw(138,179,15,'#a0503052',.7)
      +paw(173,159,31,'#a050305c',.73)+light(198,131,6),
    plant:()=>bubble(211,279,7)+light(216,274,7,'#c1f9f2')+mote(184,263,2,'#dfccfc'),
    curtain:()=>line('M243 150Q190 122 185 142Q184 156 202 149M233 165Q198 152 172 163','#fff9e393',1.6)
      +shape('M192 180Q200 167 215 176Q205 188 192 180','#9bc46fc9')
      +line('M188 182L210 176','#f3fcc888',1),
    bookshelf:()=>shape('M697 165H707V199L702 194 697 199Z','#a43448cb')
      +shape('M702 172L704 176 708 176 705 179 706 183 702 181 698 183 699 179 696 176 700 176Z',gold)
      +light(701,176,5),
    yarn:()=>{
      const thread='M547 405C573 429 594 393 617 400C565 366 611 352 617 375C630 349 666 382 617 400Q642 422 695 397';
      return line(thread,'#97506da9',4.5)+line(thread,'#ffb6c9',2.4);
    },
    'makeover-10':()=>trail('M285 391Q286 364 331 358')+flower(303,367),
    lamp:()=>glow(540,222,69,'#ffd788')+glow(540,235,26,cream)+mote(565,260,2.2),
    picture:()=>heart(148,115),
    clock:()=>note(634,109,-12)+note(609,132,14),
    tower:()=>light(247,184,9)+mote(232,199,2.2)+mote(256,173,1.7),
    'makeover-15':()=>line('M130 111L134 118M197 99L192 106M578 86L582 95','#ffcf8bbd',3)
      +line('M106 91L103 97M220 121L225 126M609 109L614 102','#f59791b0',3),
    goldfish:()=>bubble(674,235,3.4)+bubble(682,222,4.5)+bubble(672,206,6),
    sofa:()=>glow(602,264,27)+shape('M606 251A14 14 0 1 0 621 271Q601 273 606 251','#fff8cfd9')+mote(623,249,2.2),
    trophy:()=>light(195,129,10)+light(251,148,6)+mote(192,150,2),
    chandelier:()=>mote(355,69,3,'#ffb099')+mote(447,69,3.2,'#9ce6f7')
      +mote(330,80,2,'#aeeec9')+mote(470,80,2.5,'#ccb8fd')+mote(393,60,3.8),
    'makeover-20':()=>line('M472 114L481 135 521 125 521 104 505 119 493 99 486 125Z','#ffe5ac7d',1.25)
      +[[472,114],[481,135],[521,125],[521,104],[505,119],[486,125]].map(([x,y])=>mote(x,y,1.7)).join('')
      +light(493,99,6),
    picnic:()=>mote(162,68,2.6)+light(202,93,5)+mote(612,84,2),
    blossom:()=>[[170,117,44],[207,172,-18],[546,104,81],[594,159,13]].map(([x,y,a])=>
      at(x,y,shape('M0 12Q-15-2-5-12L0-7 5-12Q14 0 0 12','#ffdcdfc9'),a,.57)).join(''),
    starlight:()=>shape('M474 106Q530 102 595 74L596 78Q530 106 474 106Z','#fff2c496')
      +light(598,75,9)+mote(553,107,1.7),
    calico:()=>heart(136,312),
    bunny:()=>at(111,316,shape('M0 0C-29-31-32 4-12 4C-23 18-3 23 0 3C7 23 24 12 14 3C38-5 18-29 0 0Z','#c7b1efe6','#fdf1ff')
      +line('M0-5L0 9','#885c73',2)+dot(-13,-4,3,cream)+dot(13,-4,3,cream),-13,.67),
    teddy:()=>at(150,315,shape('M0 0C-32-17-2-31 0-9C14-32 26-9 0 0','#eafcfdba','#fff9f4')
      +shape('M-16 2C-17-13 16-13 16 2S-16 16-16 2Z',gold,'#926656')
      +line('M-6-6Q-2 1-7 10M2-6Q6 2 2 10','#724735',4)+dot(11,1,2,'#492d2b'),20,.65),
    mint:()=>paw(228,450,-32,'#fff8dba1',.54)+paw(254,457,-49,'#fff8db9f',.5),
    peach:()=>flower(511,448)+mote(492,457,2),
    midnight:()=>line('M225 451L264 433 288 456 260 473 225 451 197 464','#ffeab791',1.3)
      +light(225,451,5)+light(288,456,4)+mote(197,464,1.8)+mote(264,433,1.7)+mote(260,473,1.6)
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
