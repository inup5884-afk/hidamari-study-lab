// Every mutation runs against the latest committed state. No stale snapshots on tab exit.
function createGardenSave(key,garden,onAvailability){
  let previous=null,localOnly=false;
  const six=fn=>Array.from({length:6},(_,i)=>fn(i));
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const list=(a,max)=>Array.isArray(a)?a.filter(n=>Number.isInteger(n)&&n>=0&&n<max):[];
  function hydrate(v){
    const cats=[...new Set([4,...list(v.cats,12)])],items=[...new Set(list(v.items,9))];
    const d=v.diary||{};
    Object.assign(garden.diary,{
      date:typeof d.date==='string'?d.date:'',played:count(d.played)&127,paid:count(d.paid)&7,
      theme:count(d.theme)<4?count(d.theme):0,pats:Math.min(5,count(d.pats)),unread:!!d.unread
    });
    for(const k of ['fish','runs','pop','echo','link','catch','pair','jump','jumpChain','jumpBoss'])garden[k]=count(v[k]);
    Object.assign(garden,{
      gifts:Array.from({length:12},(_,i)=>Math.min(3,count(v.gifts?.[i]))),
      mailRead:count(v.mailRead)&4095,
      revision:count(v.revision),cats,items,record:Math.max(1,count(v.record)),
      starBest:six(i=>Math.min(5,count(v.starBest?.[i]))),comboBest:six(i=>Math.min(999,count(v.comboBest?.[i]))),
      medals:six(i=>count(v.medals?.[i])&7),dashBest:six(i=>Math.min(100,count(v.dashBest?.[i]))),
      wear:items.includes(v.wear)&&v.wear>=3?v.wear:-1,
      leader:(cats.includes(v.leader)||(Number.isInteger(v.leader)&&v.leader>=0&&v.leader<6))?v.leader:4,
      ribbons:six(i=>count(v.ribbons?.[i])&7), retryRoute:Number.isInteger(v.retryRoute)&&v.retryRoute>=0&&v.retryRoute<6?v.retryRoute:-1,
      pace:[0,1,2].includes(v.pace)?v.pace:1
    })
    Treasure.unlock(garden);
    if(garden.items.includes(v.wear)&&v.wear>=9)garden.wear=v.wear;
  }
  garden.diary={};
  hydrate({});
  function read(){
    if(localOnly)return false;
    try{
      const raw=localStorage.getItem(key);
      if(raw===previous)return false;
      const v=JSON.parse(raw)||{};
      hydrate(v);previous=raw;return true
    }catch{
      localOnly=true;onAvailability(false);return false
    }
  }
  function update(change){
    function commit(){
      read();
      const value=change();
      if(value===false||localOnly)return value;
      garden.revision++;
      const raw=JSON.stringify(garden);
      try{localStorage.setItem(key,raw);previous=raw;onAvailability(true)}
      catch{localOnly=true;onAvailability(false)}
      return value
    }
    if(!localOnly&&navigator.locks?.request){
      // Request only around a synchronous read/modify/write. Never hold across a UI wait.
      let entered=false;
      return navigator.locks.request(key,()=>{entered=true;return commit()}).catch(error=>{
        if(entered)throw error;
        return commit()
      })
    }
    return Promise.resolve(commit())
  }
  read();return {read,update}
}
