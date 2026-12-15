// Paste into the browser console, or run through the preview: plays both rounds and reports layout problems.
(async () => {
  const el = (i) => document.getElementById(i), out = [];
  const check = (where) => {
    if (document.documentElement.scrollWidth > innerWidth) out.push(`${where}: page ${document.documentElement.scrollWidth} > ${innerWidth}`);
    for (const b of document.querySelectorAll('button,select,a,input,summary,h1,h2,h3,p,li')) {
      const r = b.getBoundingClientRect();
      if (!r.width || b.closest('[hidden]') || b.id === 'langLabel') continue;
      if (r.right > innerWidth + 1 || r.left < -1) out.push(`${where}: off screen ${b.id || b.textContent.slice(0, 20)}`);
      if (b.scrollWidth > b.clientWidth + 2 && b.clientWidth && b.tagName !== 'SELECT' && getComputedStyle(b).display !== 'inline') out.push(`${where}: clipped ${b.id || b.textContent.slice(0, 20)}`);
      if (/^(BUTTON|SELECT|INPUT|SUMMARY)$/.test(b.tagName) && r.height < 47.5) out.push(`${where}: small ${b.id} ${r.height}`);
      if (parseFloat(getComputedStyle(b).fontSize) < 18) out.push(`${where}: text ${b.id}`);
    }
    if (/undefined|\[\w+\]|\{\w+\}/.test(document.body.innerText)) out.push(`${where}: raw placeholder`);
  };
  const go = (...ids) => { for (const i of ids) { if (!el(i) || el(i).disabled) { out.push('cannot press ' + i); return; } el(i).click(); check(document.body.dataset.phase + '/' + i); } };
  check('intro');
  go('pick-supper', 'meetDone', 'openEvents', 'create', 'publish', 'p-idea', 'publish', 'p-day-sat', 'publish', 'p-time-19', 'p-city', 'p-cap-6', 'invite', 'publish', 'invite', 'copy', 'closeShare', 'openShare', 'invite', 'menu', 'unpublish', 'keep', 'menu', 'edit', 'p-cap-12', 'leaveEdit', 'menu', 'edit', 'p-cap-9', 'save', 'doors', 'again', 'leaveEdit', 'doors', 'alone');
  go('pick-music', 'meetDone', 'openEvents', 'create', 'show', 'p-idea', 'p-day-sat', 'show', 'p-time-17', 'p-cap-null', 'publish', 'copy', 'invite', 'show', 'menu', 'edit', 'show');
  const c = el('in-city'); c.value = 'bangkok'; c.dispatchEvent(new Event('change', { bubbles: true }));
  go('save', 'doors');
  const end = el('recapTitle') && el('recapTitle').textContent;
  let n = 0; while (!el('back').disabled && n < 200) { el('back').click(); n++; }
  check('undone'); out.push(`end "${end}", undo ${n} steps to ${document.body.dataset.phase}`);
  return [...new Set(out)];
})()
