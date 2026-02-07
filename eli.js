// Eli Clicker
(function(){
  const countEl = document.getElementById('count');
  const clicker = document.getElementById('clicker');
  const autoEl = document.getElementById('auto');
  const perClickEl = document.getElementById('perClick');
  const costAutoEl = document.getElementById('costAuto');
  const costMultiEl = document.getElementById('costMulti');
  const bestEl = document.getElementById('best');

  const KEY = 'eli_clicker_v1';
  let state = { count: 0, perClick: 1, auto: 0, best: 0, costAuto: 50, costMulti: 30 };

  function save(){ localStorage.setItem(KEY, JSON.stringify(state)); }
  function load(){ try{ const s = JSON.parse(localStorage.getItem(KEY)); if(s) Object.assign(state,s); }catch(e){} }

  load();
  function render(){
    countEl.textContent = Math.floor(state.count);
    autoEl.textContent = state.auto;
    perClickEl.textContent = state.perClick;
    costAutoEl.textContent = 'Cost: '+Math.floor(state.costAuto);
    costMultiEl.textContent = 'Cost: '+Math.floor(state.costMulti);
    bestEl.textContent = Math.floor(state.best);
  }

  function doClick(n){ state.count += n; if(state.count > state.best) state.best = state.count; render(); save(); flash(); }

  let flashTimeout = null;
  function flash(){
    clicker.style.transform = 'scale(0.96)';
    clearTimeout(flashTimeout);
    flashTimeout = setTimeout(()=> clicker.style.transform = 'scale(1)', 90);
  }

  clicker.addEventListener('click', ()=> doClick(state.perClick));
  window.addEventListener('keydown', (e)=>{
    if(e.code === 'Space'){ e.preventDefault(); doClick(state.perClick); }
    if(e.key.toLowerCase() === 'r'){ if(confirm('Reset Eli Clicker?')){ state = { count:0, perClick:1, auto:0, best:0, costAuto:50, costMulti:30 }; save(); render(); } }
  });

  document.getElementById('buyAuto').addEventListener('click', ()=>{
    if(state.count >= state.costAuto){ state.count -= state.costAuto; state.auto += 1; state.costAuto = Math.ceil(state.costAuto * 1.6); save(); render(); }
  });
  document.getElementById('buyMulti').addEventListener('click', ()=>{
    if(state.count >= state.costMulti){ state.count -= state.costMulti; state.perClick += 1; state.costMulti = Math.ceil(state.costMulti * 1.5); save(); render(); }
  });

  // auto increment loop
  setInterval(()=>{
    if(state.auto > 0){ state.count += state.auto; if(state.count > state.best) state.best = state.count; save(); render(); }
  }, 1000);

  // gentle animation pulse
  setInterval(()=>{ clicker.style.boxShadow = '0 14px 40px rgba(16,185,129,0.14)'; setTimeout(()=> clicker.style.boxShadow = '0 10px 30px rgba(16,185,129,0.18)',120); }, 900);

  render();
  console.log('Eli Clicker loaded');
})();
