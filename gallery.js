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
      try { request=work(store); } catch(error) { tx.abort(); reject(error); return; }
      tx.oncomplete=()=>resolve(request?.result);
      tx.onerror=()=>reject(tx.error || new Error('storage failed'));
      tx.onabort=()=>reject(tx.error || new Error('storage aborted'));
    });
  }
  const blobData = blob => new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob)});
  const albumRows=async album=>(await transaction('readonly',store=>store.getAll()))
    .filter(row=>(row.album||'')===album);

  async function exportRoom(s){
    const poses=Object.fromEntries(StudyProgress.roomRoster(s).map(id=>[id,CatRoom.readPose(id,s)]));
    const portraits=[];
    try{
      for(const row of await albumRows(s.roomAlbumId||'')){
        portraits.push({created:row.created,pose:row.pose,png:await blobData(row.blob)});
      }
    }catch(error){
      if(!confirm('ギャラリーを読み取れません。画像を含めず、成績とポーズを書き出しますか？'))return null;
      return {version:1,poses,portraits:[],omitted:true};
    }
    return {version:1,poses,portraits};
  }
  function prepareRoom(parsed){
    const room=parsed.roomArchive;
    delete parsed.roomArchive;
    // Never trust a device-local album ID in a file. Even legacy files open a
    // fresh album. Undo restores the previous pointer and its original poses.
    parsed.roomAlbumId=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
    parsed.roomPoses={};
    if(room===undefined)return [];
    const validPose=id=>CatRoom.poses.some(p=>p.id===id);
    if(room?.version!==1||!room.poses||typeof room.poses!=='object'||Array.isArray(room.poses)||
       !Array.isArray(room.portraits))throw new Error('invalid room archive');
    for(const [id,pose] of Object.entries(room.poses)){
      if(!StudyProgress.roomRoster(parsed).includes(id)||!validPose(pose))throw new Error('invalid pose');
      parsed.roomPoses[id]=pose;
    }
    for(const row of room.portraits){
      if(!validPose(row.pose)||!Number.isSafeInteger(row.created)||row.created<0||
         typeof row.png!=='string'||!row.png.startsWith('data:image/png;base64,')||
         row.png.length>4*1024*1024)throw new Error('invalid portrait');
    }
    return room.portraits;
  }
  async function stageRoom(album,portraits){
    if(!portraits.length)return async()=>{};
    const entries=[];
    for(const {png,created,pose} of portraits){
      const bytes=Uint8Array.from(atob(png.slice('data:image/png;base64,'.length)),ch=>ch.charCodeAt(0));
      const header=new DataView(bytes.buffer);
      if(header.getUint32(0)!==0x89504e47||header.getUint32(4)!==0x0d0a1a0a||
         header.getUint32(12)!==0x49484452||header.getUint32(16)!==520||header.getUint32(20)!==1000)
        throw new Error('invalid portrait size');
      const blob=new Blob([bytes],{type:'image/png'});
      const image=new Image(),url=URL.createObjectURL(blob);
      try{image.src=url;await image.decode()}finally{URL.revokeObjectURL(url)}
      entries.push({album,blob,created,pose});
    }
    // Publish by switching the pointer in the progress save only after all
    // PNGs have been validated and committed together.
    const requests=[];
    await transaction('readwrite',store=>{for(const entry of entries)requests.push(store.add(entry))});
    return ()=>transaction('readwrite',store=>{for(const request of requests)store.delete(request.result)});
  }
  window.RoomArchive=Object.freeze({exportRoom,prepareRoom,stageRoom});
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
    const close=make('button','gallery-close','とじる');close.type='button';close.addEventListener('click',dismiss);
    head.append(title,close);
    const content=make('div','gallery-content'), status=make('p','gallery-status'); status.setAttribute('role','status');
    const preview=make('div','gallery-preview'), choices=make('div','gallery-poses'); choices.setAttribute('role','group');choices.setAttribute('aria-label','ポーズを選ぶ');
    const actions=make('div','gallery-actions');
    const save=make('button','gallery-save','アルバムに保存'), dl=make('button','gallery-download','PNGをダウンロード');
    save.type=dl.type='button'; actions.append(save,dl);
    const list=make('div','gallery-list');
    content.append(make('p','gallery-intro','保存した姿でポートレートを作ろう！'),preview,choices,actions,status,make('h3','gallery-list-title','保存した え'),list);
    dialog.append(head,content); document.body.append(dialog);
    let pose, wardrobeState, portrait, album, generation, listVersion=0;
    let viewer;
    let objectUrls=[];
    const clearUrls=()=>{for(const url of objectUrls)URL.revokeObjectURL(url);objectUrls=[]};
    function dismiss(){
      if(history.state?.hidamariGallery)history.back();
      else if(viewer)viewClose();
      else dialog.close();
    }
    const cancel=e=>{e.preventDefault();dismiss()};
    dialog.oncancel=cancel;
    function viewClose(){
      if(!viewer)return;
      viewer.close();
      viewer.remove();
      viewer=null;
    }
    function showPicture(id){
      const image=list.querySelector('[data-portrait="'+Number(id)+'"] img');
      if(!image||viewer||!dialog.open)return;
      viewer=make('dialog','gallery-viewer');
      const done=make('button','','とじる');
      done.type='button';done.onclick=dismiss;
      viewer.oncancel=cancel;
      viewer.append(image.cloneNode(),done);
      document.body.append(viewer);
      viewer.showModal();
    }
    function syncViewer(){
      const layer=history.state?.hidamariGallery;
      if(layer?.id&&layer.gen===generation)showPicture(layer.id);
    }
    function pushLayer(id){
      history.pushState({...history.state,hidamariGallery:{gen:generation,id}},'');
    }
    window.addEventListener('popstate',event=>{
      const layer=event.state?.hidamariGallery;
      if(!dialog.open&&!layer)return;
      event.stopImmediatePropagation();
      viewClose();
      if(!layer||layer.gen!==StudyProgress.currentGen()){dialog.close();return}
      if(!dialog.open)showGallery();
      else syncViewer();
    },true);
    window.addEventListener('storage',()=>{
      if(dialog.open&&generation!==StudyProgress.currentGen()){
        viewClose();dialog.close();
        if(history.state?.hidamariGallery)history.replaceState({...history.state,hidamariGallery:null},'');
      }
    });
    function draw(){
      preview.replaceChildren();
      portrait=window.DressArt.portrait(wardrobeState,pose.id);
      preview.append(portrait);
      for(const b of choices.children)b.setAttribute('aria-pressed',String(b.dataset.pose===pose.id));
    }
    async function renderList(){
      if(!dialog.open)return;
      const version=++listVersion;
      clearUrls();list.replaceChildren();
      try {
        const rows=await albumRows(album);
        if(version!==listVersion||!dialog.open)return;
        if(!rows.length){list.append(make('p','gallery-empty','まだ えが ありません。'));return}
        for(const row of rows.reverse()){
          const card=make('article','gallery-item'), img=document.createElement('img');
          const url=URL.createObjectURL(row.blob);objectUrls.push(url);img.src=url;img.alt='保存したキャラの え';
          const tools=make('div','gallery-item-actions'), view=make('button','','見る'), remove=make('button','','削除');
          view.type=remove.type='button';
          card.dataset.portrait=row.id;
          view.addEventListener('click',()=>{pushLayer(row.id);showPicture(row.id)});
          remove.addEventListener('click',async()=>{if(generation!==StudyProgress.currentGen()||!confirm('この えを 削除しますか？'))return;try{await transaction('readwrite',store=>store.delete(row.id));status.textContent='削除しました。';await renderList()}catch{status.textContent='削除できませんでした。もう一度ためしてね。'}});
          tools.append(view,remove);card.append(img,tools);list.append(card);
        }
        syncViewer();
      } catch { if(version!==listVersion||!dialog.open)return;list.append(make('p','gallery-empty','アルバムを開けませんでした。端末の保存設定を確認してね。')); }
    }
    async function perform(shouldSave){
      if(portrait.hasAttribute('data-art-pending')){status.textContent='画像の読み込み中です。少し待ってもう一度ためしてね。';return}
      const owner=album, poseId=pose.id, gen=generation;
      save.disabled=dl.disabled=true; status.textContent='えを つくっています…';
      try {
        const blob=await pngFromSvg(portrait);
        if(gen!==StudyProgress.currentGen()||owner!==album||!dialog.open)return;
        if(shouldSave){await transaction('readwrite',store=>store.add({blob,created:Date.now(),pose:poseId,album:owner}));status.textContent='アルバムに保存しました！';await renderList()}
        else {download(blob);status.textContent='ダウンロードしました！'}
      } catch {status.textContent='えを保存できませんでした。画像や端末の保存設定を確認してね。'}
      finally {save.disabled=dl.disabled=false}
    }
    save.onclick=()=>void perform(true);dl.onclick=()=>void perform(false);
    function showGallery(){
      const s=state(), lv=level(s);
      if(lv<6)return;
      if(!window.DressArt?.portrait || !Array.isArray(window.CatRoom?.poses)){open.textContent='ギャラリーを準備できませんでした';return}
      open.textContent='ギャラリー'; wardrobeState=window.StudyProgress.readWardrobe(s);
      album=s.roomAlbumId||'';
      generation=StudyProgress.currentGen();
      const poses=window.CatRoom.poses,currentPose=CatRoom.readPose(wardrobeState.character,s);
      pose=poses.find(p=>p.id===currentPose&&lv>=p.level)||poses[0];
      if(!pose){open.textContent='ポーズを準備できませんでした';return}
      choices.replaceChildren();
      for(const p of poses){const b=make('button','gallery-pose',p.name+(lv<p.level?` 🔒Lv.${p.level}`:''));b.type='button';b.dataset.pose=p.id;b.disabled=lv<p.level;b.onclick=()=>{pose=p;draw()};choices.append(b)}
      status.textContent='';draw();dialog.showModal();void renderList();
    }
    open.onclick=()=>{showGallery();if(dialog.open)pushLayer(null)};
    dialog.addEventListener('close',()=>{
      if(dialog.open)return;
      viewClose();++listVersion;clearUrls();list.replaceChildren();preview.replaceChildren();
    });
    const update=()=>{try{open.disabled=level(state())<6;open.textContent=open.disabled?'🔒 ギャラリー Lv.6':'ギャラリー'}catch{}};
    new MutationObserver(update).observe(document.getElementById('rewardsScreen'),{attributes:true,attributeFilter:['hidden']});update();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
