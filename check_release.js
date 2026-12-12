(() => {
  const current = document.currentScript.dataset.release;
  const game = document.getElementById('game');
  let pending, checking = false;
  function apply() {
    if (!pending || document.querySelector("dialog[open]") || document.hidden || game.dataset.state !== 'selecting' ||
        document.getElementById('subjectScreen').hidden ||
        !document.getElementById('nameScreen').hidden ||
        !['titleMenu','modeMenu','subjectMenu'].includes(document.getElementById('subjectScreen').dataset.menu || 'titleMenu')) return;
    const url = new URL(location.href);
    if (url.searchParams.get('release') === pending) return;
    url.searchParams.set('release',pending);
    pending = null;
    location.replace(url);
  }
  async function check() {
    if (document.hidden || checking || !navigator.onLine) return;
    checking = true;
    try {
      const response = await fetch('version.json?t='+Date.now(), {cache:'no-store'});
      if (!response.ok) return;
      const {version} = await response.json();
      if (!/^\d+\.\d+\.\d+$/.test(version)) return;
      const diff = version.split('.').map((v,i)=>Number(v)-Number(current.split('.')[i])).find(v=>v!==0);
      if (diff>0) {pending=version;apply()}
    } catch { /* Keep the working copy when offline. */ }
    finally {checking=false}
  }
  new MutationObserver(apply).observe(game,{subtree:true,attributes:true,attributeFilter:['hidden','data-menu','data-state']});
  document.addEventListener('close',apply,true);
  window.addEventListener('pageshow',check);
  document.addEventListener('visibilitychange',check);
  window.addEventListener('online',check);
  check();
})();
