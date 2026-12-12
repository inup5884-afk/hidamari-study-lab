(() => {
  'use strict';
  const icons = {
    force:'<path fill="#ffc94e" d="M31 13v27h-9l16 20 16-20h-9V13z"/><path d="M17 62h42"/>',
    plant:'<path fill="#77d991" d="M38 60V35C22 38 15 29 16 18c13-1 22 4 22 17 0-15 9-21 23-21 1 13-7 22-23 21"/><path d="M25 62h26"/>',
    matter:'<path fill="#6bd4ed" d="M25 11h26v9l-4 5v28c0 5-4 8-9 8s-9-3-9-8V25l-4-5z"/><path d="M30 43h17"/><circle fill="#fff8e8" cx="37" cy="35" r="3"/>',
    atom:'<ellipse cx="38" cy="38" rx="28" ry="11" fill="none"/><ellipse cx="38" cy="38" rx="28" ry="11" fill="none" transform="rotate(60 38 38)"/><ellipse cx="38" cy="38" rx="28" ry="11" fill="none" transform="rotate(-60 38 38)"/><circle fill="#ffbf42" cx="38" cy="38" r="6"/>',
    electric:'<path fill="#ffdf4f" d="M41 9 20 41h15l-3 25 24-35H40z"/>',
    elements:'<rect fill="#78d9f1" x="15" y="12" width="46" height="52" rx="6"/><text x="38" y="50" text-anchor="middle" fill="#103b3a" stroke="none" font-size="26" font-weight="900">H</text>',
    chemistry:'<path fill="#caa3f5" d="M31 11h14v20l15 25c2 4 0 8-5 8H21c-5 0-7-4-5-8l15-25z"/><path d="M25 48h26"/><circle fill="#fff8e8" cx="39" cy="42" r="3"/>',
    units:'<path fill="#ffdd53" d="M15 52 52 15l10 10-37 37z"/><path d="m43 24 7 7m-14 0 5 5m-12 2 7 7m-14 0 5 5"/>',
    earth:'<circle fill="#6bccef" cx="38" cy="38" r="27"/><path fill="#81d987" d="m17 29 9-8 9 2 2 7-8 4-1 8-8 2zm26 5 8-5 11 4-3 10-8 2-3 9-7-3z"/>',
    physics:'<path fill="#ffd05a" d="M17 59h42L38 22z"/><circle fill="#ff8a7d" cx="38" cy="16" r="7"/><path d="M12 63h52"/>',
    science:'<path fill="#8edfd0" d="M20 14h36v48H20z"/><path d="M27 25h22M27 35h22M27 45h14"/><circle fill="#ffca4b" cx="53" cy="56" r="8"/>',
    bio:'<path fill="#a5df96" d="M39 61c-16-7-21-19-17-36 16 0 30 9 30 22 0 6-5 12-13 14z"/><path d="M29 32c6 5 11 13 12 22"/>',
    english:'<path fill="#7dd8f0" d="M13 15h50v36H35L22 61v-10h-9z"/><text x="38" y="41" text-anchor="middle" fill="#103b3a" stroke="none" font-size="22" font-weight="900">ABC</text>',
    japanese:'<path fill="#ff9a8b" d="M12 17c11-5 19-4 26 2 7-6 15-7 26-2v38c-11-4-19-3-26 3-7-6-15-7-26-3z"/><path d="M38 19v39M19 27h12m14 0h12M19 36h12m14 0h12"/>',
    math:'<path fill="#ffda4d" d="M13 58 57 14v44z"/><path d="M36 49h12V37z"/>',
    social:'<circle fill="#80d8ed" cx="38" cy="36" r="23"/><path fill="#93d982" d="m18 29 10-10 9 4-3 8-10 4zm25 3 9-5 8 7-4 8-9-1-4 9-7-3z"/><path d="M38 59v5m-13 0h26"/>',
    other:'<path fill="#ffd199" d="M38 12c-16 0-27 10-27 24s10 25 24 25c6 0 8-3 6-8-1-4 2-6 7-6 10 0 16-7 16-15 0-12-12-20-26-20z"/><circle cx="25" cy="32" r="4" fill="#ff8076"/><circle cx="36" cy="22" r="4" fill="#ffcc45"/><circle cx="50" cy="27" r="4" fill="#68d6bb"/>'
  };
  const topics = [
    [/chikara|力の/, 'force'], [/shokubutsu|植物|動物/, 'plant'], [/busshitsu|物質/, 'matter'],
    [/kiso_rika_kagaku|原子|分子/, 'atom'], [/denryu|電流|電圧/, 'electric'], [/elements|元素記号/, 'elements'],
    [/chem_formula|化学式|イオン/, 'chemistry'], [/units|単位|換算/, 'units'], [/earth_sci|地学|天気/, 'earth'],
    [/physics|物理/, 'physics'], [/sci_terms|理科用語/, 'science'], [/bio_class|生物/, 'bio']
  ];
  const colors=['#ffeaa5','#c9f1da','#c9ecf7','#e6d9fa','#ffd6cf','#d5eff1'];
  function decorate(button, pack) {
    if (!button || !pack) return;
    const key = `${pack.id || ''} ${pack.title || ''}`;
    const matched = topics.find(([pattern]) => pattern.test(key));
    const subject = pack.subject || button.dataset.subject || '';
    const kind = matched ? matched[1] : ({'英語':'english','国語':'japanese','数学':'math','理科':'science','社会':'social'}[subject] || 'other');
    if(subject==='国語'){
      const label=button.querySelector('.pack-heading-title');
      if(label)label.textContent=pack.title.replace(/^高校入試\s*/,'');
    }
    const hash = [...key].reduce((sum, c) => sum + c.codePointAt(0), 0);
    button.classList.add('pack-art-tile');
    button.style.setProperty('--pack-tint', colors[hash % colors.length]);
    if (button.querySelector('.pack-art-icon')) return;
    const art = document.createElement('span');
    art.className = 'pack-art-icon';
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML = `<svg viewBox="0 0 76 76" xmlns="http://www.w3.org/2000/svg"><g stroke="#113b3a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${icons[kind]}</g></svg>`;
    if(subject==='国語'){
      const glyph=/読み方/.test(key)?'あ':/漢文/.test(key)?'漢':/敬語/.test(key)?'敬':/語彙/.test(key)?'語':'文';
      art.innerHTML='<svg viewBox="0 0 76 76"><g stroke="#163c42" stroke-width="3" stroke-linejoin="round"><rect x="13" y="9" width="49" height="59" rx="6" fill="#62d8c7"/><rect x="13" y="5" width="49" height="57" rx="6" fill="#fffef8"/><path d="M22 6V61M46 5V20L52 16L58 20V5Z" fill="#ff8377"/></g><text x="42" y="48" fill="#143b43" font-size="27" text-anchor="middle">'+glyph+'</text></svg>';
    }
    button.prepend(art);
  }
  window.PackArt = { decorate };
})();
