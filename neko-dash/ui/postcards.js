// A postcard is composed from the current leader, the route's guest and earned stars.
// Store no screenshots or image data in the player's save.
function createPostcards({garden,songs,nameOf,stage,sheet,feel}){
  const $=id=>document.getElementById(id);
  const titles=['朝の丘で','花びらの小道','おやすみ、雲の上','木もれ日の森','虹のかかる湖','花火とねこまつり'];
  const colors=[
    ['#74cef0','#fff6b9','#95c975','#ffe88d','#cf6637'],
    ['#ffb6bd','#fff2d7','#b6cf8d','#ffc387','#af485f'],
    ['#5551ad','#efbde7','#bdbfea','#fce2fc','#755298'],
    ['#73caac','#fffbc9','#80bf7d','#dfeb95','#357b63'],
    ['#7dcbeb','#fbf9de','#75bfc1','#a1e5da','#286e95'],
    ['#20254f','#986298','#434179','#8873a8','#9e3858']
  ];
  const starNames=['こねこ座','ハート座','音符座','おさかな座','おほしさま座','王冠座'];
  const has=i=>!!(garden.medals[i]&1);
  const nightReady=i=>has(i)&&garden.starBest[i]===5;
  const count=()=>garden.medals.filter(v=>v&1).length;
  const tab=active=>'<nav class="tabrow travelTabs">'+
    [['collection','ねこ図鑑',garden.cats.length,12,false],['album','絵はがき',count(),6,true],
     ['mailbox','お手紙',garden.gifts.filter(n=>n===3).length,12,'mail']]
    .map(([attr,label,got,total,key])=>'<button data-'+attr+' aria-pressed="'+(active===key)+'"><b>'+label+'</b><span>'+got+'/'+total+'</span></button>').join('')+'</nav>';
  const read=src=>{const image=new Image();image.src=src;return image};
  const cats=stage.portraits.map(read),pins=stage.pins.map(read);
  const tau=Math.PI*2;
  const font='"Hiragino Maru Gothic ProN","Yu Gothic","Meiryo",sans-serif';
  function paint(c,i,lead,wear,medals,hidden,starry){
    const g=c.getContext('2d'),gold=medals===7;
    const [sky,sunset,hill,field,ink]=colors[i],night=i===5||i===2;
    const paper='#fff9e7',cream='#fff9df',foils=['#fbc349','#ffef9e','#dc8930'];
    let seed=211+i*31;
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const pick=items=>items[Math.floor(rand()*items.length)];
    g.scale(c.width/1200,c.width/1200);
    function rect(x,y,w,h,color,r=0){
      g.fillStyle=color;
      if(!r){g.fillRect(x,y,w,h);return}
      g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
    }
    function oval(x,y,a,b,color,angle=0){
      g.beginPath();g.ellipse(x,y,a,b,angle,0,tau);g.fillStyle=color;g.fill()
    }
    function path(x,y,q,r,toX,toY,color,width){
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(q,r,toX,toY);
      g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.stroke()
    }
    function star(x,y,r,color,points=4,rotation=0){
      g.beginPath();
      for(let j=0;j<points*2;j++){
        const a=Math.PI*j/points-Math.PI/2+rotation,s=j%2?r*(points===4?.29:.51):r;
        g.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s)
      }
      g.closePath();g.fillStyle=color;g.fill()
    }
    function label(text,x,y,size,color,align='left'){
      g.fillStyle=color;g.textAlign=align;g.font='900 '+size+'px '+font;g.fillText(text,x,y)
    }
    function cloud(x,y,k,color){
      oval(x,y,130*k,30*k,color);
      for(const [dx,r] of [[-64,37],[-20,62],[44,43],[82,25]])oval(x+dx*k,y-16*k,r*k,r*k,color)
    }
    function bloom(x,y,size,color){
      const a=rand()*tau;
      for(let p=0;p<5;p++){
        const l=a+p*tau/5;
        oval(x+size*.58*Math.cos(l),y+size*.58*Math.sin(l),size*.54,size*.39,color,l)
      }
      oval(x,y,size*.3,size*.3,'#ffb52c')
    }
    const border=g.createLinearGradient(0,0,1110,760);
    ['#bc7422','#ffde6b','#fff2b2','#ec9629','#fff1a5','#d68427'].forEach((s,n)=>border.addColorStop(n/5,s));
    rect(0,0,1200,800,gold?border:paper);
    rect(13,13,1174,774,paper,16);
    const grad=g.createLinearGradient(0,0,0,560);
    grad.addColorStop(0,sky);grad.addColorStop(1,sunset);
    g.save();g.beginPath();g.roundRect(35,35,1130,590,18);g.clip();
    rect(30,30,1140,600,grad);
    if(i===0){
      for(let n=0;n<18;n++){
        const a=n*tau/18;
        path(857+Math.cos(a)*125,157+Math.sin(a)*125,857+Math.cos(a)*146,157+Math.sin(a)*146,857+Math.cos(a)*164,157+Math.sin(a)*164,'#fff2a9',11)
      }
      oval(857,157,98,98,'#ffdd68');oval(857,157,83,83,'#fff4a9')
    }
    if(i===4){
      ['#fd897f','#ffb950','#fff683','#86ddad','#74c6f5','#b39bf0'].forEach((s,j)=>{
        g.beginPath();g.arc(600,550,466-j*25,Math.PI,2*Math.PI);g.strokeStyle=s;g.lineWidth=26;g.stroke()
      })
    }
    if(night){
      for(let j=0;j<79;j++)star(rand()*1200,rand()*470,3+rand()*9,pick([cream,'#fff4a7','#fff7']))
    }
    if(i===2){
      g.save();g.translate(775,173);g.rotate(-.46);
      g.fillStyle='#ffeb96';g.beginPath();g.arc(0,0,95,0,tau);g.fill();
      g.fillStyle='#8671c2';g.beginPath();g.arc(37,-20,86,0,tau);g.fill();g.restore();
      for(const x of [145,273,478,963,1080]){
        const y=100+rand()*134;
        rect(x,35,3,y-35,'#fff7c4');star(x,y,33,'#ffdf76',5,-.18)
      }
    }
    if(!night)for(const [x,y,k] of [[152,205,.93],[396,130,.55],[974,280,1.26],[641,230,.48]])cloud(x,y,k,'#fffaf0');
    if(i===5){
      for(const [x,y,r,col] of [[278,224,159,'#ffeb95'],[661,178,115,'#ffc8ee'],[949,268,143,'#91faed']]){
        for(let n=0;n<26;n++){
          const a=n*tau/26,dx=Math.cos(a)*r,dy=Math.sin(a)*r;
          path(x+dx*.37,y+dy*.37,x+dx*.75,y+dy*.75,x+dx*.89,y+dy*.89,col,5);
          oval(x+dx,y+dy,5,5,col)
        }
        star(x,y,31,cream)
      }
      path(25,30,600,183,1175,30,'#432f54',7);
      for(let x=95;x<1200;x+=144){
        const y=72+69*(1-((x-600)/580)**2);
        rect(x-20,y-39,40,77,'#382c50',6);
        oval(x,y,32,32,'#ff775b');oval(x,y,21,32,'#ffb750');oval(x,y,11,32,'#fff398')
      }
    }
    if(i!==2){
      oval(212,503,628,151,hill);oval(1029,503,430,157,hill);
      for(let x=0;x<1230;x+=48)oval(x,453+rand()*40,61,89+rand()*43,hill)
    }
    if(i===1||i===3){
      for(const side of [1,-1]){
        const x=side===1?90:1110;
        path(x,540,x+side*50,225,x-50*side,0,'#8b5942',92);
        path(x,340,x+135*side,143,x+195*side,126,'#8b5942',35);
        for(let n=0;n<53;n++){
          const dx=rand()*494-100,dy=rand()*225-72;
          oval(x+dx*side,dy-dx*.18,53+rand()*68,48+rand()*64,pick(i===1?['#ff96ad','#f78ea1','#ffbdc3','#ffe1cd']:['#4f9a5a','#72b752','#abd460','#478963']))
        }
      }
      for(let j=0;j<45;j++)oval(rand()*1200,rand()*430,6+rand()*10,6,i===1?'#fff0eb':'#f4f59b',rand()*tau)
    }
    if(i===2){
      for(let x=0;x<1360;x+=155)cloud(x,433+Math.sin(x*.009)*55,1.5,'#e0d6fd')
    }
    oval(600,624,950,172,field);
    if(i===4||i===5){
      rect(35,439,1160,200,field);
      for(let j=0;j<62;j++)oval(rand()*1200,451+rand()*181,9+rand()*54,3,'#fff7');
      oval(612,600,486,123,i===4?'#cde688':'#bd827d')
    }
    if(i===2)for(let x=0;x<1350;x+=139)cloud(x,556+rand()*12,1.2,'#fff1fd');
    for(let j=0;j<1600;j++)oval(36+rand()*1128,36+rand()*589,rand()*2,rand()*2,'#fff4');
    if(starry){
      // The original landscape is still visible beneath the dusk wash.
      const wash=g.createLinearGradient(0,35,0,625);
      wash.addColorStop(0,'#101538');wash.addColorStop(.28,'#20265df8');
      wash.addColorStop(.65,'#4c4189ad');wash.addColorStop(1,'#30247388');
      rect(35,35,1130,590,wash);
      const glow=['#ffae68','#ff99d0','#d693ff','#71e3b9','#69ccff','#ff90a9'][i];
      function halo(x,y,r,color){
        const shine=g.createRadialGradient(x,y,0,x,y,r);
        shine.addColorStop(0,color);shine.addColorStop(1,color.slice(0,7)+'00');
        rect(x-r,y-r,r*2,r*2,shine)
      }
      halo(377,279,359,glow+'ab');halo(883,216,291,glow+'88');
      for(let j=0;j<220;j++){
        const x=42+rand()*1110,y=41+rand()*417;
        if(j%4)oval(x,y,1+rand()*1.7,1+rand()*1.7,'#fff9');
        else star(x,y,3+rand()*9,pick([glow,'#fff8cc','#ffffff']))
      }
      const paths=[
        [[-108,-42],[-61,-18],[0,-29],[62,-18],[109,-42],[93,28],[51,52],[-44,51],[-93,29],[-108,-42]],
        [[0,59],[-83,-1],[-64,-46],[-24,-48],[0,-22],[24,-48],[64,-46],[83,-1],[0,59]],
        [[-114,24],[-87,35],[-49,22],[-49,-42],[60,-58],[60,22],[30,15],[10,33],[33,46],[60,22]],
        [[-102,7],[-60,-35],[0,-42],[56,-9],[116,-35],[116,33],[56,5],[0,46],[-60,39],[-102,7]],
        [[0,-58],[23,-17],[81,-11],[43,15],[52,60],[0,34],[-52,60],[-43,15],[-81,-11],[-23,-17],[0,-58]],
        [[-88,44],[-113,-39],[-50,7],[0,-56],[50,7],[113,-39],[88,44],[-88,44]]
      ];
      const points=paths[i];
      g.save();g.translate(609,123);g.rotate(-.08);
      g.beginPath();for(const p of points)g.lineTo(...p);
      g.strokeStyle='#fff4c5cc';g.lineWidth=3;g.stroke();
      for(const [x,y] of points){
        halo(x,y,27,'#ffda6ea0');star(x,y,13,'#fff1ad');oval(x,y,4,4,'#fff')
      }
      g.restore();
      for(const [x,y,dx,dy] of [[284,171,147,-83],[992,209,151,-118],[190,310,91,-61]]){
        const trail=g.createLinearGradient(x,y,x+dx,y+dy);
        trail.addColorStop(0,'#fff9d6');trail.addColorStop(1,'#fffaff00');
        path(x,y,x+dx*.5,y+dy*.58,x+dx,y+dy,trail,4);
        halo(x,y,31,glow);star(x,y,17,'#fff5b3')
      }
      for(let n=0;n<52;n++){
        const x=30+rand()*1140,y=493+rand()*136;
        halo(x,y,12+rand()*21,glow+'ab');oval(x,y,4,3,cream)
      }
    }

    if(!hidden){
      function kitten(img,x,base,w,angle,gear){
        const h=w*img.naturalHeight/img.naturalWidth;
        oval(x-8,base-19,w*.365,w*.074,'#7741312e');
        g.save();g.translate(x,base-h/2);g.rotate(angle);
        g.drawImage(img,-w/2,-h/2,w,h);
        if(gear)g.drawImage(gear,-w*.03,-h*.53,w*.35,w*.32);
        g.restore()
      }
      kitten(cats[lead],432,604,484,-.075,pins[wear-3]);
      kitten(cats[i+6],800,587,426,.081,null)
    }else{
      oval(600,365,120,120,'#fff8eccc');
      label('？',600,425,159,ink,'center')
    }
    for(let n=0;n<40;n++){
      const side=n%2?1:-1,x=600+side*(rand()*200+374),y=515+rand()*123;
      if(starry||night||i===4)star(x,y,rand()*16+7,pick(foils));
      else{
        path(x,y,x+11,y+24,x+9,y+41,'#599757',6);
        bloom(x,y,11+rand()*17,pick([cream,'#ff967c',i===3?'#ffce46':'#ffbcd4']))
      }
    }
    if(gold)for(const [x,y] of [[191,246],[585,184],[1024,339],[574,537],[944,212],[234,423]]){star(x,y,31,'#ee922f');star(x,y,23,'#fffcd7')}
    g.restore();
    rect(59,61,151,52,paper,26);label('NO.  0'+(i+1),134,98,30,ink,'center');
    label(starry?'星空の'+starNames[i]:titles[i],61,701,50,ink);label(songs[i].title,63,754,33,'#876853');
    for(let n=0;n<3;n++){
      const x=704+80*n,y=710,on=medals&(1<<n);
      for(const side of [-1,1]){
        g.save();g.translate(x,y);g.rotate(side*.44);
        rect(-9,-42,18,39,on?(side>0?'#ed6e60':'#639aca'):'#d7ccbd',2);g.restore()
      }
      oval(x,y,28,28,on?'#cd7427':'#c7b9a3');
      oval(x,y-2,26,26,on?'#ffd573':'#e1d6c4');
      oval(x,y-2,21,21,on?'#f4a431':'#d1c6b3');
      oval(x,y+4,10,7,'#fff4d5');
      for(const k of [-1,0,1])oval(x+k*10,y-7+Math.abs(k)*3,3.9,4.6,'#fff4d5')
    }
    g.save();g.translate(1055,689);g.rotate(-.19);
    g.strokeStyle=gold?'#ce8226':ink;g.lineWidth=6;
    for(const r of [72,85]){g.beginPath();g.arc(0,0,r,0,tau);g.stroke()}
    const color=g.strokeStyle;
    oval(0,17,34,24,color);oval(0,6,25,23,color);
    for(const [x,y] of [[-43,-9],[-17,-36],[17,-36],[43,-9]])oval(x,y,11,16,color,x*.01);
    g.restore()
  }
  function picture(i,width,hidden=false,starry=nightReady(i)){
    const c=document.createElement('canvas');c.width=width;c.height=width*2/3;
    const lead=garden.leader,wear=garden.wear,medals=garden.medals[i];
    const images=hidden?[]:[cats[lead],cats[i+6],pins[wear-3]].filter(Boolean);
    const ready=Promise.all(images.map(img=>img.decode())).then(()=>paint(c,i,lead,wear,medals,hidden,starry));
    return {canvas:c,ready}
  }
  function thumbnails(){
    for(const el of $('sheetBody').querySelectorAll('[data-print]')){
      const i=Number(el.dataset.print),pic=picture(i,360,!has(i));
      el.append(pic.canvas);
      pic.ready.catch(()=>{el.replaceChildren();el.textContent=titles[i]})
    }
  }
  function grid(){
    const list=songs.map((song,i)=>'<button class="postTile" data-view="'+i+'"><span data-print="'+i+'"></span><b>'+titles[i]+'</b><small>'+(has(i)?(nightReady(i)?'☾ '+starNames[i]:garden.medals[i]===7?'金の絵はがき':'見てみる ›'):rareLabel(i)+'に会おう')+'</small></button>').join('');
    const skies=songs.filter((_,i)=>nightReady(i)).length;
    const frames=garden.medals.filter(m=>m===7).length;
    const progress=count()?'金の絵はがき '+frames+'/6　・　星空 '+skies+'/6':'特別なねこに会うと絵はがきに！';
    sheet('おさんぽアルバム',tab(true)+'<p class="albumNote">'+progress+'<br>メダル3枚で金色、最後の5回を全部決めると星空に！</p><div class="postGrid">'+list+'</div>');
    thumbnails()
  }
  const rareLabel=i=>nameOf(6+i);
  function detail(i,starry=nightReady(i)){
    starry=starry&&nightReady(i);
    const unlocked=has(i),mask=garden.medals[i];
    const missing=[['特別なねこに会う',1],['20匹でゴール',2],['10コンボ',4]].filter(([,bit])=>!(mask&bit)).map(([label])=>label);
    const text=unlocked?(mask===7?'メダルがそろった金の絵はがき！':'金色まで　'+missing.join('・')):'12回成功か「ぴったり」6回で<br>'+rareLabel(i)+'に会ってゴールしよう！';
    const skySwitch=nightReady(i)?'<nav class="skyTabs" aria-label="絵柄"><button data-sky="0" aria-pressed="'+!starry+'">いつもの</button><button data-sky="1" aria-pressed="'+starry+'">☾ 星空</button></nav>':'';
    sheet(starry?starNames[i]:titles[i],'<div class="postDetail"><div class="photoGroup"><div class="postArt"></div>'+skySwitch+'</div><h3>'+songs[i].title+'</h3><p>'+text+'</p>'+
      (unlocked?'<p class="albumNote">'+(nightReady(i)?'お庭の先頭のねこと一緒に写るよ。':'最後の5回を全部決めて星空にしよう！')+'</p><a class="postSave" hidden download="neko-0'+(i+1)+(starry?'-night':'')+'.png">'+(starry?'星空の絵はがきを保存':'絵はがきを保存')+'</a>':'')+
      '<button class="'+(unlocked?'':'sunBtn')+'" data-travel="'+i+'">この曲でおさんぽ ♪</button><button data-album>一覧にもどる</button></div>');
    const holder=$('sheetBody').querySelector('.postArt'),link=$('sheetBody').querySelector('.postSave');
    for(const button of $('sheetBody').querySelectorAll('[data-sky]'))button.onclick=()=>{
      const next=button.dataset.sky==='1';if(next===starry)return;
      const y=$('sheetPanel').scrollTop;detail(i,next);
      $('sheetPanel').scrollTop=y;$('sheetBody').querySelector('[data-sky][aria-pressed=true]').focus({preventScroll:true})
    };
    const pic=picture(i,1200,!unlocked,starry);
    holder.append(pic.canvas);
    pic.ready.then(()=>{
      if(!holder.isConnected||!link)return;
      const image=new Image();image.alt=nameOf(garden.leader)+'と'+rareLabel(i)+'の絵はがき';
      image.src=pic.canvas.toDataURL('image/png');holder.replaceChildren(image);
      link.href=image.src;link.hidden=false
    }).catch(()=>{holder.textContent='絵はがきを開けませんでした。もう一度開いてね。'})
  }
  function win(i,fresh,newSky){
    if(nightReady(i)&&(newSky||(fresh&1)))return '<button class="postWin nightWin" data-view="'+i+'"><span data-print="'+i+'"></span><span>星空の絵はがき完成！<small>'+starNames[i]+'を見る ›</small></span></button>';
    if(!has(i)||!fresh||(!(fresh&1)&&garden.medals[i]!==7))return '';
    return '<button class="postWin" data-view="'+i+'"><span data-print="'+i+'"></span><span>'+(garden.medals[i]===7?'金の絵はがき完成！':'絵はがきをゲット！')+'<small>「'+titles[i]+'」を見る ›</small></span></button>'
  }
  function open(i){if(!Number.isInteger(i)||!songs[i])return;detail(i);if(has(i))feel.chime(3,true,garden.medals[i]===7)}
  return {grid,open,tab,thumbnails,win,has,refresh(){
    const active=$('sheetBody').querySelector('[data-travel]');
    if(active)detail(Number(active.dataset.travel),$('sheetBody').querySelector('[data-sky="1"]')?.getAttribute('aria-pressed')!=='false');else if($('sheetBody').querySelector('.postGrid'))grid()
  }}
}
