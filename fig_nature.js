// Study a specimen before classifying it. For recall questions where the
// specimen would disclose the answer, only show it during the explanation.
(() => {
  'use strict';
  const names=['メダカ','サケ','カエル','イモリ','トカゲ','ヘビ','スズメ','カラス','ネズミ','イヌ','サメ','クジラ',
    'ペンギン','カメ','ウサギ','アユ','シダの葉の裏','コケの仲間','シダの仲間','イチョウの葉','マツの枝とまつかさ','どんぐり','トマトの花と実','発芽したインゲンマメ'];
  const rows=new Map();
  function register(numbers,index,note,reviewOnly=false){
    for(const n of numbers)rows.set(n,{index,note,reviewOnly});
  }
  register([130],0,'ひれを使って泳ぎ、えらで呼吸するよ。');
  register([131],1,'サケは海でも川でも、えらで呼吸するよ。');
  register([132],2,'幼生はえら、成体は主に肺と皮膚で呼吸するよ。');
  register([133],3,'イモリの皮膚は湿っているよ。トカゲの乾いたうろこと比べよう。');
  register([134],4,'体の表面に、乾いたうろこが並んでいるよ。');
  register([135],5,'あしがなくても、乾いたうろこや肺呼吸はトカゲと共通だよ。');
  register([136],6,'くちばしがあり、体は羽毛でおおわれているよ。');
  register([137],7,'翼の先と尾に並ぶ、大きな羽に注目しよう。');
  register([138],8,'体に毛が生えていて、母乳で子を育てるよ。');
  register([139],9,'子を産み、母乳で育てるのが特徴だよ。');
  register([143],10,'頭の後ろにある縦の切れ目は、えらから水が出るところ。');
  register([144],11,'水中で暮らしても、肺で呼吸し、母乳で子を育てるよ。');
  register([145],12,'空を飛べなくても、羽毛とくちばしがあり、卵を産むよ。');
  register([146],13,'甲羅だけでなく、あしをおおう乾いたうろこも見てみよう。');
  register([149],14,'毛におおわれ、母乳で子を育てるよ。');
  register([150],15,'ひれがあり、水中でえらを使って呼吸するよ。');
  register([34,35,50],16,'茶色い点の一つ一つは、胞子のうが集まったもの。');
  register([32,33,57],17,'維管束がなく、体の表面から水を吸収するよ。');
  register([41],17,'乾くと体の水分が失われやすいので、湿った場所に多いよ。');
  register([48,49],17,'細い柄の先にある袋の中で、胞子がつくられるよ。');
  register([40],18,'緑の葉で光を受け、光合成で養分をつくるよ。');
  register([43,58],18,'シダの仲間には、根・茎・葉の区別と維管束があるよ。',true);
  register([45,59],18,'葉の裏に胞子のうをつけ、地下に茎をのばす種類もあるよ。');
  register([46],19,'イチョウは、胚珠が子房に包まれずに種子になるよ。');
  register([38,55],20,'マツの胚珠は、雌花のりん片の上にむき出しでつくよ。');
  register([39],21,'コナラやクヌギの仲間がつける実が、どんぐりだよ。');
  register([53,56],22,'花の子房が育って果実になり、その中に種子ができるよ。');
  register([60],23,'種子から先に白い根が伸び、水を吸えるようになるよ。',true);
  for(const [i,n] of [[123,130],[124,132],[125,134],[126,136],[127,138]]){
    const {index,note}=rows.get(n);
    register([i],index,names[index]+'の例　'+note,true);
  }
  window.StudyFigures?.register((item,solved)=>{
    const match=/^kiso_rika_shokubutsu-(\d+)$/.exec(item.id);
    const row=match&&rows.get(Number(match[1]));
    if(!row||(!solved&&row.reviewOnly))return null;
    const {index,note}=row;
    const col=index%4, line=Math.floor(index%12/4);
    return {alt:names[index]+'の観察図',caption:solved?note:'',
      art:{sheet:index<12?'fauna':'flora',position:(100*col/3)+'% '+(50*line)+'%'}};
  });
})();
