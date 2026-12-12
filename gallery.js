/* Portrait gallery keeps independent PNG snapshots in its own IndexedDB. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const make = (tag, cls, text) => { const n=document.createElement(tag); if(cls)n.className=cls; if(text!==undefined)n.textContent=text; return n; };
  const state = () => window.StudyProgress.read().state;
  const level = s => window.StudyProgress.experienceLevelView(s?.experienceTotal || 0).level;
  let dbPromise;
  function db() {
    if (!dbPromise) dbPromise = new Promise((resolve,reject) => {
      const request=indexedDB.open('study-portrait-gallery',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('portraits',{keyPath:'id',autoIncrement:true});
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error || new Error('storage unavailable'));
      request.onblocked=()=>reject(new Error('storage blocked'));
    }).catch(error=>{dbPromise=null;throw error});
    return dbPromise;
  }
  async function transaction(mode, work) {
    const database=await db();
    return new Promise((resolve,reject)=>{
      const tx=database.transaction('portraits',mode), store=tx.objectStore('portraits');
      let request;
      try { request=work(store); } catch(error) { reject(error); return; }
      tx.oncomplete=()=>resolve(request?.result);
      tx.onerror=()=>reject(tx.error || new Error('storage failed'));
      tx.onabort=()=>reject(tx.error || new Error('storage aborted'));
    });
  }
  const blobData = blob => new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob)});
  async function pngFromSvg(source) {
    const clone=source.cloneNode(true);
    clone.setAttribute('xmlns',NS);clone.setAttribute('width',520);clone.setAttribute('height',1000);
    const assets=new Map();
    for(const image of clone.querySelectorAll('image')) {
      const href=image.getAttribute('href') || image.getAttributeNS('http://www.w3.org/1999/xlink','href');
      if(!href || href.startsWith('data:')) continue;
      if(!assets.has(href)){
        const response=await fetch(new URL(href,document.baseURI));
        if(!response.ok) throw new Error('image unavailable');
        assets.set(href,await blobData(await response.blob()));
      }
      image.setAttribute('href',assets.get(href));
      image.removeAttributeNS('http://www.w3.org/1999/xlink','href');
    }
    const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'}));
    try {
      const img=new Image();
      await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('image render failed'));img.src=url});
      const canvas=document.createElement('canvas'); canvas.width=520; canvas.height=1000;
      canvas.getContext('2d').drawImage(img,0,0,520,1000);
      return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG failed')),'image/png'));
    } finally { URL.revokeObjectURL(url); }
  }
  function download(blob) {
    const url=URL.createObjectURL(blob), a=document.createElement('a');
    a.href=url; a.download='neko-portrait.png'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function init() {
    const wardrobe=document.getElementById('wardrobe');
    if(!wardrobe || document.getElementById('galleryOpen')) return;
    const open=make('button','gallery-open','ギャラリー'); open.id='galleryOpen';open.type='button';
    wardrobe.parentElement.querySelector('.prize-header').append(open);
    const dialog=make('dialog','gallery-dialog'); dialog.id='galleryDialog';
    dialog.setAttribute('aria-labelledby','galleryTitle');
    const head=make('header','gallery-header');
    const title=make('h2','', 'キャラギャラリー'); title.id='galleryTitle';
    const close=make('button','gallery-close','とじる');close.type='button';close.addEventListener('click',()=>dialog.close());
    head.append(title,close);
    const content=make('div','gallery-content'), status=make('p','gallery-status'); status.setAttribute('role','status');
    const preview=make('div','gallery-preview'), choices=make('div','gallery-poses'); choices.setAttribute('role','group');choices.setAttribute('aria-label','ポーズを選ぶ');
    const actions=make('div','gallery-actions');
    const save=make('button','gallery-save','アルバムに保存'), dl=make('button','gallery-download','PNGをダウンロード');
    save.type=dl.type='button'; actions.append(save,dl);
    const list=make('div','gallery-list');
    content.append(make('p','gallery-intro','保存した姿でポートレートを作ろう！'),preview,choices,actions,status,make('h3','gallery-list-title','保存した え'),list);
    dialog.append(head,content); document.body.append(dialog);
    let pose, wardrobeState, portrait;
    let objectUrls=[];
    const clearUrls=()=>{for(const url of objectUrls)URL.revokeObjectURL(url);objectUrls=[]};
    function draw(){
      preview.replaceChildren();
      portrait=window.DressArt.portrait(wardrobeState,pose.id);
      preview.append(portrait);
      for(const b of choices.children)b.setAttribute('aria-pressed',String(b.dataset.pose===pose.id));
    }
    async function renderList(){
      clearUrls(); list.replaceChildren();
      try {
        const rows=await transaction('readonly',store=>store.getAll());
        if(!rows.length){list.append(make('p','gallery-empty','まだ えが ありません。'));return}
        for(const row of rows.reverse()){
          const card=make('article','gallery-item'), img=document.createElement('img');
          const url=URL.createObjectURL(row.blob);objectUrls.push(url);img.src=url;img.alt='保存したキャラの え';
          const tools=make('div','gallery-item-actions'), view=make('button','','見る'), remove=make('button','','削除');
          view.type=remove.type='button';
          view.addEventListener('click',()=>{const viewer=make('dialog','gallery-viewer');const picture=document.createElement('img');picture.src=url;picture.alt='保存したキャラの え';const done=make('button','','とじる');done.type='button';done.onclick=()=>viewer.close();viewer.append(picture,done);viewer.addEventListener('close',()=>viewer.remove());document.body.append(viewer);viewer.showModal()});
          remove.addEventListener('click',async()=>{if(!confirm('この えを 削除しますか？'))return;try{await transaction('readwrite',store=>store.delete(row.id));status.textContent='削除しました。';await renderList()}catch{status.textContent='削除できませんでした。もう一度ためしてね。'}});
          tools.append(view,remove);card.append(img,tools);list.append(card);
        }
      } catch { list.append(make('p','gallery-empty','アルバムを開けませんでした。端末の保存設定を確認してね。')); }
    }
    async function perform(shouldSave){
      save.disabled=dl.disabled=true; status.textContent='えを つくっています…';
      try {
        const blob=await pngFromSvg(portrait);
        if(shouldSave){await transaction('readwrite',store=>store.add({blob,created:Date.now(),pose:pose.id}));status.textContent='アルバムに保存しました！';await renderList()}
        else {download(blob);status.textContent='ダウンロードしました！'}
      } catch {status.textContent='えを保存できませんでした。画像や端末の保存設定を確認してね。'}
      finally {save.disabled=dl.disabled=false}
    }
    save.onclick=()=>void perform(true);dl.onclick=()=>void perform(false);
    open.onclick=()=>{
      const s=state(), lv=level(s);
      if(lv<6)return;
      if(!window.DressArt?.portrait || !Array.isArray(window.CatRoom?.poses)){open.textContent='ギャラリーを準備できませんでした';return}
      open.textContent='ギャラリー'; wardrobeState=window.StudyProgress.readWardrobe(s);
      const poses=window.CatRoom.poses;let currentPose;
      try{currentPose=localStorage.getItem('hidamari.pose.'+wardrobeState.character)}catch{}
      pose=poses.find(p=>p.id===currentPose&&lv>=p.level)||poses[0];
      if(!pose){open.textContent='ポーズを準備できませんでした';return}
      choices.replaceChildren();
      for(const p of poses){const b=make('button','gallery-pose',p.name+(lv<p.level?` 🔒Lv.${p.level}`:''));b.type='button';b.dataset.pose=p.id;b.disabled=lv<p.level;b.onclick=()=>{pose=p;draw()};choices.append(b)}
      status.textContent='';draw();dialog.showModal();void renderList();
    };
    dialog.addEventListener('close',clearUrls);
    const update=()=>{try{open.disabled=level(state())<6;open.textContent=open.disabled?'🔒 ギャラリー Lv.6':'ギャラリー'}catch{}};
    new MutationObserver(update).observe(document.getElementById('rewardsScreen'),{attributes:true,attributeFilter:['hidden']});update();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
