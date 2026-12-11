(() => {
  'use strict';
  const KEY='hidamari.study.unify.v1';
  const SOURCES=['hidamari.rhythm.best.v1','hnd.v3.kotowaza','hnd.v3.kotowaza.learn'];
  const SONGS=new Set(['ameagari-waltz','hidamari-stroll','nap-musicbox','nekojarashi-polka','sun-step','yoru-no-sakana-matsuri']);
  const ALIASES={'ohisama-step':'sun-step','ohiru-orugoru':'nap-musicbox'};
  const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const clone=x=>JSON.parse(JSON.stringify(x));
  const empty=()=>({version:1,records:{},packProgress:{},itemProgress:{},encyclopedia:{},badges:[],legacy:{migrationSources:{},rhythmBestRecords:{},orphanIds:[],quarantine:{}}});
  function sha256(text){
    const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const bytes=new TextEncoder().encode(text),bit=bytes.length*8,n=((bytes.length+9+63)>>6)<<6,m=new Uint8Array(n);m.set(bytes);m[bytes.length]=128;new DataView(m.buffer).setUint32(n-4,bit>>>0);new DataView(m.buffer).setUint32(n-8,Math.floor(bit/4294967296));
    const h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19],w=new Uint32Array(64),rr=(x,n)=>(x>>>n)|(x<<(32-n));
    for(let o=0;o<n;o+=64){for(let i=0;i<16;i++)w[i]=new DataView(m.buffer).getUint32(o+i*4);for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2],s0=rr(a,7)^rr(a,18)^(a>>>3),s1=rr(b,17)^rr(b,19)^(b>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0}let [a,b,c,d,e,f,g,q]=h;for(let i=0;i<64;i++){const S1=rr(e,6)^rr(e,11)^rr(e,25),ch=(e&f)^(~e&g),t1=(q+S1+ch+K[i]+w[i])>>>0,S0=rr(a,2)^rr(a,13)^rr(a,22),maj=(a&b)^(a&c)^(b&c),t2=(S0+maj)>>>0;q=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0}for(const [i,x] of [a,b,c,d,e,f,g,q].entries())h[i]=(h[i]+x)>>>0}return h.map(x=>x.toString(16).padStart(8,'0')).join('');
  }
  function migrate(ids){return window.StudyProgress.withLockedState(storage=>migrateLocked(ids,storage))}
  function migrateLocked(ids,storage){
    let oldRaw={},base,state;
    try{for(const key of SOURCES)oldRaw[key]=localStorage.getItem(key);base=storage.read()}catch(_){return {ok:false,reason:'storage-read-denied'}}
    if(SOURCES.every(k=>oldRaw[k]===null))return {ok:true,changed:false};
    if(!base.ok||base.archiveFailed)return {ok:false,reason:'new-state-unavailable'};
    state=clone(base.state);
    Object.assign(state,{version:1});for(const k of ['records','packProgress','itemProgress','encyclopedia','badges'])if(state[k]===undefined)state[k]=k==='badges'?[]:{};
    state.legacy=state.legacy||{};for(const [k,v] of Object.entries({migrationSources:{},rhythmBestRecords:{},orphanIds:[],quarantine:{}}))if(state.legacy[k]===undefined)state.legacy[k]=v;
    const l=state.legacy,unknown=new Set(l.orphanIds),known=new Set(state.encyclopedia['proverb.ja.current']||[]);let changed=false;
    for(const key of SOURCES){const raw=oldRaw[key];if(raw===null)continue;const hash=sha256(raw);if(l.migrationSources[key]?.sha256===hash)continue;changed=true;
      // GR8 r3: imported records never take this device's old data (progress.js sets skipDeviceSources on import).
      if(l.skipDeviceSources===true){l.migrationSources[key]={sha256:hash,skippedOnImport:true};continue}
      let value;const migratedIds=[],unknownIds=[];
      try{value=JSON.parse(raw)}catch(e){const match=String(e&&e.message||'').match(/position (\d+)/);if(!l.quarantine[key])l.quarantine[key]={sha256:hash,reason:'invalid-json',position:match?Number(match[1]):null};l.migrationSources[key]={sha256:hash,quarantined:true};continue}
      if(key===SOURCES[0]&&isObj(value)&&value.version===1&&isObj(value.records)){
        const candidate={};for(const [k,r] of Object.entries(value.records)){const p=k.split('|');if(p.length!==2||!['easy','normal','hard'].includes(p[1])||!isObj(r)||!Number.isSafeInteger(r.score)||r.score<0||r.score>2500000||!Number.isSafeInteger(r.maxCombo)||r.maxCombo<0||r.maxCombo>1000000||!['S','A','B','C'].includes(r.rank))continue;if(!SONGS.has(p[0])&&!ALIASES[p[0]]){unknown.add('song:'+p[0]);unknownIds.push('song:'+p[0]);continue}const song=ALIASES[p[0]]||p[0],id=song+'|'+p[1],row={sourceSongId:p[0],score:r.score,maxCombo:r.maxCombo,rank:r.rank},prior=candidate[id];if(!prior||row.score>prior.score||row.score===prior.score&&row.maxCombo>prior.maxCombo)candidate[id]=row}for(const [id,row] of Object.entries(candidate))if(!l.rhythmBestRecords[id])l.rhythmBestRecords[id]=row;
      }else if(key===SOURCES[1]&&Array.isArray(value)){
        let bad=0;for(const id of value){if(typeof id!=='string'){bad++;continue}if(ids.has(id)){known.add(id);migratedIds.push(id)}else {unknown.add(id);unknownIds.push(id)}}if(bad&&!l.quarantine[key+':items'])l.quarantine[key+':items']={reason:'invalid-item-types',count:bad};state.encyclopedia['proverb.ja.current']=[...known].sort();
      }else if(key===SOURCES[2]&&isObj(value)&&value.version===1&&Number.isSafeInteger(value.plays)&&value.plays>=0&&isObj(value.items)){
        const pp=state.packProgress['proverb.ja.current']||(state.packProgress['proverb.ja.current']={plays:value.plays,slow:value.slow===true}),delta=pp.plays-value.plays,valid=[];
        let malformed=0;for(const [id,p] of Object.entries(value.items))if(ids.has(id)&&isObj(p)&&['clean','dirtyStreak','due','lastPlay'].every(f=>Number.isSafeInteger(p[f])&&p[f]>=0)){valid.push([id,p]);migratedIds.push(id)}else {malformed++;if(!ids.has(id)){unknown.add(id);unknownIds.push(id)}}if(malformed&&!l.quarantine[key+':items'])l.quarantine[key+':items']={reason:'invalid-progress-items',count:malformed};
        let min=Infinity;for(const [,p] of valid)for(const f of ['due','lastPlay'])if(p[f])min=Math.min(min,p[f]+delta);const offset=min<1?1-min:0;
        for(const [id,p] of valid){const out={clean:p.clean,dirtyStreak:p.dirtyStreak,due:p.due? p.due+delta+offset:0,lastPlay:p.lastPlay?p.lastPlay+delta+offset:0,epochOffset:offset},target='proverb.ja.current|'+id;if(state.itemProgress[target]===undefined)state.itemProgress[target]=out}
      }else if(!l.quarantine[key])l.quarantine[key]={sha256:hash,reason:'invalid-shape'};
      l.orphanIds=[...unknown].sort();l.migrationSources[key]={sha256:hash,migratedIds:[...new Set(migratedIds)].sort(),unknownIds:[...new Set(unknownIds)].sort()};
    }
    if(!changed)return {ok:true,changed:false,state};
    const saved=storage.write(state,base.raw);return saved.ok?{ok:true,changed:true,state}:{ok:false,reason:'storage-write-denied'}
  }
  window.StudyLegacyMigration={migrate,sha256,SOURCES:SOURCES.slice()};
})();
