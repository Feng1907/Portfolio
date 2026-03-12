const products = [
  { id:1, title:'Sneaker Classic', price:120, images:['https://source.unsplash.com/800x600/?sneakers','https://source.unsplash.com/800x600/?sneaker,shoe'], colors:['#ffffff','#000000','#ff6b6b'], sizes:['S','M','L'], brand:'BrandA', rating:4.5, badge:'Bán chạy', desc:'Giày sneaker phong cách cổ điển.', specs:'Upper: Canvas; Sole: Rubber', video:'' },
  { id:2, title:'Modern Jacket', price:220, images:['https://source.unsplash.com/800x600/?jacket','https://source.unsplash.com/800x600/?coat,jacket'], colors:['#2ecc71','#1abc9c'], sizes:['M','L','XL'], brand:'BrandB', rating:4.7, badge:'Sale', desc:'Áo khoác thời trang chống gió.', specs:'Material: Polyester; Care: Machine wash', video:'' },
  { id:3, title:'Retro Sunglasses', price:45, images:['https://source.unsplash.com/800x600/?sunglasses','https://source.unsplash.com/800x600/?glasses,sunglasses'], colors:['#000000','#f1c40f'], sizes:[], brand:'BrandC', rating:4.2, badge:'', desc:'Kính râm phong cách retro.', specs:'Lens: UV400', video:'https://www.youtube.com/embed/dQw4w9WgXcQ' }
];

const STORAGE = { CART:'demo_cart', WISH:'demo_wish', RECENT:'demo_recent' };
let state = { cart:[], wishlist:[], recent:[], filters:{min:0,max:500,color:'',size:'',brand:'',search:'',sort:'popular'} };

document.addEventListener('DOMContentLoaded', ()=>{
  loadFromStorage();
  initFilters();
  renderProducts();
  renderRecentlyViewed();
  attachUI();
  updateCartUI();
});

function loadFromStorage(){
  try{ state.cart = JSON.parse(localStorage.getItem(STORAGE.CART))||[]; state.wishlist = JSON.parse(localStorage.getItem(STORAGE.WISH))||[]; state.recent = JSON.parse(localStorage.getItem(STORAGE.RECENT))||[]; }catch(e){ state.cart=[]; state.wishlist=[]; state.recent=[]; }
}

function saveCart(){ localStorage.setItem(STORAGE.CART, JSON.stringify(state.cart)); }
function saveWishlist(){ localStorage.setItem(STORAGE.WISH, JSON.stringify(state.wishlist)); }
function saveRecent(){ localStorage.setItem(STORAGE.RECENT, JSON.stringify(state.recent)); }

function initFilters(){
  const colorSet = new Set();
  const brandSet = new Set();
  products.forEach(p=>{ p.colors.forEach(c=>colorSet.add(c)); brandSet.add(p.brand); });
  const colorFilters = document.getElementById('colorFilters'); colorFilters.innerHTML='';
  colorSet.forEach(c=>{ const btn = document.createElement('button'); btn.style.background=c; btn.dataset.color=c; colorFilters.appendChild(btn); });
  const brandSelect = document.getElementById('brandFilter'); brandSelect.innerHTML='<option value="">Tất cả</option>';
  brandSet.forEach(b=>{ const opt = document.createElement('option'); opt.value=b; opt.textContent=b; brandSelect.appendChild(opt); });
}

function attachUI(){
  document.getElementById('priceMin').addEventListener('input', updatePriceRange);
  document.getElementById('priceMax').addEventListener('input', updatePriceRange);
  document.getElementById('sortSelect').addEventListener('change', e=>{ state.filters.sort=e.target.value; renderProducts(); });
  document.getElementById('brandFilter').addEventListener('change', e=>{ state.filters.brand=e.target.value; renderProducts(); });

  const search = document.getElementById('searchInput');
  const ac = document.getElementById('autocomplete');
  search.addEventListener('input', onSearchInput);
  search.addEventListener('focus', onSearchInput);
  document.addEventListener('click', e=>{ if(!e.target.closest('.search')) ac.classList.add('hidden'); });

  // color swatches
  document.getElementById('colorFilters').addEventListener('click', e=>{ if(e.target.dataset.color){ state.filters.color = state.filters.color===e.target.dataset.color? '': e.target.dataset.color; renderProducts(); } });

  // sizes (single-select)
  document.querySelectorAll('.filters .sizes button').forEach(b=> b.addEventListener('click', e=>{ const s=b.dataset.size; state.filters.size = state.filters.size===s? '': s; document.querySelectorAll('.filters .sizes button').forEach(x=>x.classList.remove('active')); b.classList.toggle('active'); renderProducts(); }));

  document.getElementById('cartBtn').addEventListener('click', ()=> toggleCart());
  document.getElementById('closeCart').addEventListener('click', ()=> toggleCart(true));
  document.getElementById('checkout').addEventListener('click', ()=> { saveCart(); window.location.href='checkout.html'; });

  // Products grid delegation
  const grid = document.getElementById('productsGrid');
  grid.addEventListener('click', gridClick);

  // wishlist toggle delegation
  grid.addEventListener('click', e=>{ const w = e.target.closest('.wish-btn'); if(w){ const id = parseInt(w.dataset.id); toggleWishlist(id, w); } });
}

// handle mega menu open: push main content down so dropdown doesn't overlap
function initMegaMenuFlow(){
  const megaParent = document.querySelector('.main-nav .has-mega');
  if(!megaParent) return;
  // Toggle a class so the mega menu becomes part of the header's flow (position:static)
  megaParent.addEventListener('mouseenter', ()=>{
    megaParent.classList.add('mega-open');
  });
  megaParent.addEventListener('mouseleave', ()=>{
    megaParent.classList.remove('mega-open');
  });
}

document.addEventListener('DOMContentLoaded', ()=>{ initMegaMenuFlow(); });

// THEME (Dark Mode)
const THEME_KEY = 'demo_theme';
function applyTheme(theme){ if(theme==='dark') document.body.classList.add('dark'); else document.body.classList.remove('dark'); localStorage.setItem(THEME_KEY, theme); }
function initTheme(){ const t = localStorage.getItem(THEME_KEY)||'light'; applyTheme(t); document.getElementById('darkToggle').addEventListener('click', ()=>{ const cur = document.body.classList.contains('dark')? 'dark':'light'; applyTheme(cur==='dark'? 'light':'dark'); }); }

// VISUAL SEARCH (demo: compute average color and find nearest product)
function initVisualSearch(){ const btn = document.getElementById('visualSearchBtn'); const input = document.getElementById('visualSearchInput'); btn.addEventListener('click', ()=> input.click()); input.addEventListener('change', async e=>{ const file = e.target.files[0]; if(!file) return; const avg = await getImageAverageColor(file); const match = findClosestByColor(avg); if(match){ // highlight match and open quick view
    renderHighlightMatch(match.id);
    openQuickView(match.id);
  } }); }

function getImageAverageColor(file){ return new Promise((res,rej)=>{ const img = new Image(); const url = URL.createObjectURL(file); img.onload = ()=>{ const c = document.createElement('canvas'); c.width=50; c.height=50; const ctx = c.getContext('2d'); ctx.drawImage(img,0,0,50,50); const data = ctx.getImageData(0,0,50,50).data; let r=0,g=0,b=0,count=0; for(let i=0;i<data.length;i+=4){ r+=data[i]; g+=data[i+1]; b+=data[i+2]; count++; } URL.revokeObjectURL(url); res({r:Math.round(r/count),g:Math.round(g/count),b:Math.round(b/count)}); }; img.onerror = rej; img.src = url; }); }

function hexToRgb(hex){ const v = hex.replace('#',''); return { r:parseInt(v.substring(0,2),16), g:parseInt(v.substring(2,4),16), b:parseInt(v.substring(4,6),16) }; }
function colorDistance(a,b){ return Math.sqrt((a.r-b.r)**2 + (a.g-b.g)**2 + (a.b-b.b)**2); }
function findClosestByColor(rgb){ let best=null,bd=1e9; products.forEach(p=>{ p.colors.forEach(h=>{ try{ const c=hexToRgb(h); const d=colorDistance(rgb,c); if(d<bd){ bd=d; best=p; } }catch(e){} }); }); return best; }

function renderHighlightMatch(id){ const elems = document.querySelectorAll('.product-card'); elems.forEach(el=>{ el.style.outline=''; const h = el.querySelector('.pdp-link'); if(h && parseInt(h.dataset.id)===id){ el.style.outline='3px solid #ff9f43'; el.scrollIntoView({behavior:'smooth', block:'center'}); } }); }

// AR Try-On (Demo) - opens camera and overlays product image
function initAR(){ document.getElementById('pdpTry').addEventListener('click', ()=>{ const modal = document.createElement('div'); modal.className='modal ar-overlay'; modal.innerHTML = `<div class="modal-content" style="position:relative">
    <button class="close">✕</button>
    <video autoplay playsinline></video>
    <img class="overlay-img" src="" style="width:220px;height:auto">
    </div>`; document.body.appendChild(modal);
  const video = modal.querySelector('video'); const img = modal.querySelector('.overlay-img'); const close = modal.querySelector('.close'); const pTitle = document.getElementById('pdpTitle').textContent; const p = products.find(x=>x.title===pTitle) || products[0]; img.src = p.images[0]; navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(s=>{ video.srcObject = s; video.onloadedmetadata = ()=> video.play(); }).catch(()=>{ alert('Không thể truy cập camera (demo).'); }); close.onclick = ()=>{ const tracks = video.srcObject && video.srcObject.getTracks(); if(tracks) tracks.forEach(t=>t.stop()); modal.remove(); }; }); }

// EXIT-INTENT Spin (simple)
function initSpin(){ const shownKey='demo_spin_shown'; const spinModal = document.getElementById('spinModal'); const spinBtn = document.getElementById('spinBtn'); const spinClose = document.getElementById('spinClose'); spinClose.onclick = ()=> spinModal.classList.add('hidden'); spinBtn.addEventListener('click', ()=>{ const r = Math.random(); let prize='Không trúng'; if(r<0.05) prize='Giảm 50%'; else if(r<0.2) prize='Giảm 20%'; else prize='Mã giảm 10%'; document.getElementById('spinResult').textContent = `Bạn nhận: ${prize}`; sessionStorage.setItem(shownKey,'1'); });
  // show on exit intent (desktop)
  document.addEventListener('mouseout', e=>{ if(e.clientY<10 && !sessionStorage.getItem('demo_spin_shown')){ spinModal.classList.remove('hidden'); } });
}

// Social proof simulation
function initSocialProof(){ const container = document.getElementById('socialProof'); const names = ['Anh Tuấn','Chị Mai','Anh Huy','Chị Linh','Anh An']; setInterval(()=>{ const p = products[Math.floor(Math.random()*products.length)]; const n = names[Math.floor(Math.random()*names.length)]; const el = document.createElement('div'); el.className='sp'; el.textContent = `${n} vừa mua ${p.title} cách đây vài phút`; container.appendChild(el); setTimeout(()=> el.remove(), 6000); }, 22000); }

// Mix & Match builder
function initMixMatch(){ const palette = document.getElementById('mixPalette'); const canvas = document.getElementById('mixCanvas'); palette.innerHTML=''; products.forEach(p=>{ const img = document.createElement('img'); img.src = p.images[0]; img.className='mm-item'; img.draggable=true; img.dataset.id=p.id; img.addEventListener('dragstart', e=>{ e.dataTransfer.setData('text/plain', p.id); }); palette.appendChild(img); });
  canvas.addEventListener('dragover', e=> e.preventDefault()); canvas.addEventListener('drop', e=>{ e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); const p = products.find(x=>x.id==id); if(!p) return; const rect = canvas.getBoundingClientRect(); const x = e.clientX - rect.left; const y = e.clientY - rect.top; const el = document.createElement('img'); el.src = p.images[0]; el.className='placed'; el.style.left = x+'px'; el.style.top = y+'px'; el.dataset.id = p.id; el.draggable=true; el.addEventListener('dragstart', ev=>{ ev.dataTransfer.setData('text/id', 'move'); ev.dataTransfer.setData('text/idx', JSON.stringify({id:el.dataset.id, offsetX: ev.offsetX, offsetY: ev.offsetY})); }); el.addEventListener('dblclick', ()=> el.remove()); canvas.appendChild(el); });
  // move support
  document.addEventListener('dragover', e=> e.preventDefault()); document.addEventListener('drop', e=>{ const idx = e.dataTransfer.getData('text/idx'); if(!idx) return; const obj = JSON.parse(idx); const canvasRect = document.getElementById('mixCanvas').getBoundingClientRect(); const el = Array.from(document.querySelectorAll('.placed')).find(x=>x.dataset.id==obj.id); if(el){ el.style.left = (e.clientX - canvasRect.left - obj.offsetX) + 'px'; el.style.top = (e.clientY - canvasRect.top - obj.offsetY) + 'px'; } });
  document.getElementById('saveOutfit').addEventListener('click', ()=>{ const items = Array.from(document.querySelectorAll('.placed')).map(el=>({id:el.dataset.id,left:el.style.left,top:el.style.top})); localStorage.setItem('demo_outfit', JSON.stringify(items)); alert('Đã lưu set đồ (demo)'); });
  document.getElementById('clearOutfit').addEventListener('click', ()=>{ Array.from(document.querySelectorAll('.placed')).forEach(x=>x.remove()); localStorage.removeItem('demo_outfit'); });
  // restore
  const prev = JSON.parse(localStorage.getItem('demo_outfit')||'[]'); if(prev.length) prev.forEach(it=>{ const p=products.find(x=>x.id==it.id); if(!p) return; const el=document.createElement('img'); el.src=p.images[0]; el.className='placed'; el.style.left=it.left; el.style.top=it.top; el.dataset.id=p.id; document.getElementById('mixCanvas').appendChild(el); });
}

// Personalized Flash Sale
function initFlashSale(){ const key='demo_flash_expiry'; let expiry = localStorage.getItem(key); if(!expiry){ const mins = Math.floor(Math.random()*55)+5; expiry = Date.now() + mins*60*1000; localStorage.setItem(key, expiry); } expiry = parseInt(expiry); const el = document.getElementById('flashSale'); if(!el) return; el.classList.remove('hidden'); function tick(){ const diff = expiry - Date.now(); if(diff<=0){ el.textContent = 'FLASH SALE kết thúc'; localStorage.removeItem(key); clearInterval(timer); return; } const m = Math.floor(diff/60000); const s = Math.floor((diff%60000)/1000); document.getElementById('flashCountdown').textContent = `${m}m ${s}s`; } tick(); const timer = setInterval(tick,1000); }

// wire up init functions on DOM ready
document.addEventListener('DOMContentLoaded', ()=>{ initTheme(); initVisualSearch(); initAR(); initSpin(); initSocialProof(); initMixMatch(); initFlashSale(); });

// --- Interact.js integration for transformable placed items ---
// load interact.js via CDN dynamically (if not already present)
function ensureInteract(callback){
  if(window.interact) return callback();
  const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/interactjs/dist/interact.min.js';
  s.onload = callback; document.head.appendChild(s);
}

function makePlacedInteractive(el){
  // attach selection handler
  el.addEventListener('click', e=>{ e.stopPropagation(); selectPlaced(el); });
  ensureInteract(()=>{
    interact(el).draggable({ listeners: { move(event){ const target = event.target; const x = (parseFloat(target.getAttribute('data-x')) || 0) + event.dx; const y = (parseFloat(target.getAttribute('data-y')) || 0) + event.dy; target.style.left = x + 'px'; target.style.top = y + 'px'; target.setAttribute('data-x', x); target.setAttribute('data-y', y); } } });
    interact(el).resizable({ edges:{ left:true, right:true, bottom:true, top:true }, listeners:{ move(event){ const target = event.target; let x = parseFloat(target.getAttribute('data-x')) || 0; let y = parseFloat(target.getAttribute('data-y')) || 0; // update size
        target.style.width = event.rect.width + 'px'; target.style.height = event.rect.height + 'px'; // translate when resizing from top/left
        x += event.deltaRect.left; y += event.deltaRect.top; target.style.left = x + 'px'; target.style.top = y + 'px'; target.setAttribute('data-x', x); target.setAttribute('data-y', y); } } });
  });
}

let selectedPlaced = null;
function selectPlaced(el){ if(selectedPlaced) selectedPlaced.classList.remove('selected'); selectedPlaced = el; el.classList.add('selected'); document.getElementById('mmControls').classList.remove('hidden'); // init controls
  const rot = parseFloat(el.getAttribute('data-rot')||'0'); const scale = parseFloat(el.getAttribute('data-scale')||'1'); document.getElementById('rotateRange').value = rot; document.getElementById('scaleRange').value = scale; }

// deselect on canvas click
document.addEventListener('click', ()=>{ if(selectedPlaced){ selectedPlaced.classList.remove('selected'); selectedPlaced = null; document.getElementById('mmControls').classList.add('hidden'); } });

// control handlers
document.addEventListener('DOMContentLoaded', ()=>{
  const rotate = document.getElementById('rotateRange'); const scale = document.getElementById('scaleRange'); const forward = document.getElementById('bringForward'); const back = document.getElementById('sendBack'); const del = document.getElementById('deletePlaced');
  rotate.addEventListener('input', ()=>{ if(!selectedPlaced) return; const r = rotate.value; selectedPlaced.setAttribute('data-rot', r); applyTransforms(selectedPlaced); });
  scale.addEventListener('input', ()=>{ if(!selectedPlaced) return; const s = scale.value; selectedPlaced.setAttribute('data-scale', s); applyTransforms(selectedPlaced); });
  forward.addEventListener('click', ()=>{ if(!selectedPlaced) return; const z = parseInt(selectedPlaced.style.zIndex||'1'); selectedPlaced.style.zIndex = z+1; });
  back.addEventListener('click', ()=>{ if(!selectedPlaced) return; const z = parseInt(selectedPlaced.style.zIndex||'1'); selectedPlaced.style.zIndex = Math.max(1, z-1); });
  del.addEventListener('click', ()=>{ if(!selectedPlaced) return; selectedPlaced.remove(); selectedPlaced = null; document.getElementById('mmControls').classList.add('hidden'); });
});

function applyTransforms(el){ const r = parseFloat(el.getAttribute('data-rot')||'0'); const s = parseFloat(el.getAttribute('data-scale')||'1'); el.style.transform = `rotate(${r}deg) scale(${s})`; }

// override placement creation to enable interact and selection
// (update existing drop handler in initMixMatch)
const originalInitMixMatch = initMixMatch;
initMixMatch = function(){
  originalInitMixMatch();
  // enable interact for any existing placed items
  document.querySelectorAll('#mixCanvas .placed').forEach(el=>{ makePlacedInteractive(el); applyTransforms(el); });
  // wire upload to create placed PNGs
  const upload = document.getElementById('uploadPng'); upload.addEventListener('change', e=>{
    const f = e.target.files[0]; if(!f) return; const url = URL.createObjectURL(f); const img = document.createElement('img'); img.src = url; img.className='placed'; img.style.left='20px'; img.style.top='20px'; img.style.width='180px'; img.style.height='auto'; img.setAttribute('data-x','20'); img.setAttribute('data-y','20'); document.getElementById('mixCanvas').appendChild(img); makePlacedInteractive(img); img.addEventListener('load', ()=> URL.revokeObjectURL(url)); });
}

// --- Drag-to-cart flight animation using HTML5 Drag & Drop + Web Animations API ---
let currentDragProductId = null;
let currentDragSourceElem = null;

function handleDragStartForProducts(e){
  const img = e.target.closest('img');
  if(!img) return;
  const card = img.closest('.product-card');
  if(card){ const idEl = card.querySelector('.pdp-link'); if(idEl) currentDragProductId = parseInt(idEl.dataset.id); }
  // if palette item
  if(img.dataset && img.dataset.id) currentDragProductId = parseInt(img.dataset.id);
  currentDragSourceElem = img;
  // add wiggle/open to cart
  const cart = document.getElementById('cartBtn'); if(cart) cart.classList.add('cart-wiggle','cart-open');
  try{ e.dataTransfer.setData('text/plain', currentDragProductId); }catch(err){}
}

function handleDragEndForProducts(e){
  // remove wiggle if not dropped
  const cart = document.getElementById('cartBtn'); if(cart) cart.classList.remove('cart-wiggle');
}

document.addEventListener('dragstart', function(e){
  // attach when dragging product images or palette items
  const img = e.target.closest('img');
  if(!img) return;
  if(img.classList.contains('mm-item') || img.closest('.product-card') || img.classList.contains('placed')){
    handleDragStartForProducts(e);
  }
});

document.addEventListener('dragend', function(e){
  const cart = document.getElementById('cartBtn'); if(cart) cart.classList.remove('cart-wiggle');
});

// allow drop anywhere
document.addEventListener('dragover', function(e){ e.preventDefault(); });

document.addEventListener('drop', function(e){
  e.preventDefault();
  const idStr = e.dataTransfer.getData('text/plain');
  const id = parseInt(idStr) || currentDragProductId;
  const sourceElem = currentDragSourceElem;
  // if we have a source element and cart exists, animate fly
  const cartBtn = document.getElementById('cartBtn');
  if(sourceElem && cartBtn && id){
    const srcRect = sourceElem.getBoundingClientRect();
    const cartRect = cartBtn.getBoundingClientRect();
    flyImageToCart(sourceElem.src || (sourceElem.tagName==='IMG' && sourceElem.currentSrc), srcRect, cartRect, ()=>{
      // complete: add to cart and play sound
      addToCart(id,1);
      playTing();
      if(cartBtn) cartBtn.classList.remove('cart-wiggle','cart-open');
    });
  }
  currentDragProductId = null; currentDragSourceElem = null;
});

function flyImageToCart(src, srcRect, cartRect, onComplete){
  const clone = document.createElement('img'); clone.src = src; clone.className = 'flying-clone';
  clone.style.left = srcRect.left + 'px'; clone.style.top = srcRect.top + 'px';
  clone.style.width = srcRect.width + 'px'; clone.style.height = srcRect.height + 'px';
  document.body.appendChild(clone);
  const startX = srcRect.left;
  const startY = srcRect.top;
  const endX = cartRect.left + cartRect.width/2 - srcRect.width*0.15;
  const endY = cartRect.top + cartRect.height/2 - srcRect.height*0.15;
  const dx = endX - startX; const dy = endY - startY;
  const keyframes = [
    { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
    { transform: `translate(${dx*0.6}px, ${dy*0.6}px) scale(0.7)`, opacity: 0.9, offset:0.6 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.2)`, opacity: 0.0 }
  ];
  const anim = clone.animate(keyframes, { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
  anim.onfinish = ()=>{ clone.remove(); if(onComplete) onComplete(); };
}

// simple WebAudio 'ting' sound
function playTing(){ try{ const ctx = new (window.AudioContext||window.webkitAudioContext)(); const o = ctx.createOscillator(); const g = ctx.createGain(); o.type='sine'; o.frequency.value = 1100; g.gain.value = 0.0015; o.connect(g); g.connect(ctx.destination); o.start(); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12); o.stop(ctx.currentTime + 0.13); }catch(e){} }

// ensure product images are draggable and attach handlers after render
const originalRenderProducts = renderProducts;
renderProducts = function(){ originalRenderProducts();
  document.querySelectorAll('.product-card img').forEach(img=>{ img.setAttribute('draggable','true'); img.addEventListener('dragstart', handleDragStartForProducts); img.addEventListener('dragend', handleDragEndForProducts); });
  // palette items already have draggable=true in initMixMatch
}

// --- Price histogram + slider using Chart.js + noUiSlider ---
let priceChart = null;
let chartBins = null;
function computePriceBins(bins=6){
  const prices = products.map(p=>p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if(min===max){ // single value
    const labels = [`${min}`];
    const counts = [products.length];
    chartBins = [{low:min, high:max}];
    return {labels, counts, min, max};
  }
  const width = (max - min) / bins;
  const labels = [];
  const counts = Array(bins).fill(0);
  const binsMeta = [];
  for(let i=0;i<bins;i++){
    const low = min + i*width;
    const high = (i===bins-1) ? max : (min + (i+1)*width);
    labels.push(Math.round(low) + ' - ' + Math.round(high));
    binsMeta.push({low,high});
  }
  products.forEach(p=>{
    let idx = Math.floor((p.price - min) / width);
    if(idx<0) idx=0; if(idx>=bins) idx=bins-1;
    counts[idx]++;
  });
  chartBins = binsMeta;
  return {labels, counts, min, max};
}

function initPriceChart(){
  const wrap = document.getElementById('priceChartWrap'); if(!wrap) return;
  const info = computePriceBins(6);
  const ctx = document.getElementById('priceChart').getContext('2d');
  const defaultColors = info.counts.map(_=> 'rgba(46,204,113,0.9)');
  priceChart = new Chart(ctx, {
    type:'bar', data:{ labels: info.labels, datasets:[{ label:'Số sản phẩm', data: info.counts, backgroundColor: defaultColors }] },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true } } }
  });

  // create noUiSlider
  const sliderEl = document.getElementById('priceSlider');
  if(sliderEl && window.noUiSlider){
    sliderEl.innerHTML='';
    noUiSlider.create(sliderEl, { start:[Math.floor(info.min), Math.ceil(info.max)], connect:true, range:{ min: Math.floor(info.min), max: Math.ceil(info.max) }, step:1, tooltips:[true,true], format:{ to: v=>Math.round(v), from: v=>Number(v) } });
    // update UI in real-time while dragging
    sliderEl.noUiSlider.on('update', (values)=>{
      const minv = Number(values[0]); const maxv = Number(values[1]);
      document.getElementById('minVal').textContent = minv; document.getElementById('maxVal').textContent = maxv; updateChartSelection(minv,maxv);
    });

    // apply filter only when handle is released (onMouseUp equivalent)
    sliderEl.noUiSlider.on('end', (values)=>{
      const minv = Number(values[0]); const maxv = Number(values[1]);
      const infoEl = document.getElementById('resultsInfo');
      const prevText = infoEl ? infoEl.textContent : '';
      if(infoEl) infoEl.textContent = 'Đang lọc...';

      // simulate async fetch/filter (Ajax) then render without page reload
      simulateFetchFilteredProducts(minv, maxv).then(filtered=>{
        state.filters.min = minv; state.filters.max = maxv;
        // renderProducts uses state.filters to show results
        renderProducts();
        if(infoEl) infoEl.textContent = `Hiển thị ${document.getElementById('resultCount').textContent} sản phẩm`;
      });
    });
    // init selection
    updateChartSelection(info.min, info.max);
  }
}

function simulateFetchFilteredProducts(minv, maxv){
  // Simulate an AJAX call; returns a promise resolving filtered items
  return new Promise(resolve=>{
    setTimeout(()=>{
      const filtered = products.filter(p=>p.price>=minv && p.price<=maxv);
      resolve(filtered);
    }, 200); // small simulated latency
  });
}

function updateChartSelection(minv, maxv){ if(!priceChart || !chartBins) return; const colors = chartBins.map(b=>{ // selected if bin overlaps selection
    const sel = !(b.high < minv || b.low > maxv); return sel ? 'rgba(46,204,113,0.95)' : 'rgba(200,200,200,0.35)'; }); priceChart.data.datasets[0].backgroundColor = colors; priceChart.update(); }

// call after DOM ready
document.addEventListener('DOMContentLoaded', ()=>{ initPriceChart(); });

function onSearchInput(e){
  const q = e.target.value.toLowerCase().trim(); const ac = document.getElementById('autocomplete'); ac.innerHTML=''; if(!q){ ac.classList.add('hidden'); return; }
  const hits = products.filter(p=> p.title.toLowerCase().includes(q)).slice(0,6);
  hits.forEach(h=>{ const item = document.createElement('div'); item.className='item'; item.innerHTML = `<img src="${h.images[0]}"><div class="meta"><div>${h.title}</div><div style="color:#2ecc71;font-weight:700">₫${h.price}</div></div>`; item.addEventListener('click', ()=>{ openPDP(h.id); ac.classList.add('hidden'); }); ac.appendChild(item); });
  ac.classList.remove('hidden');
}

function updatePriceRange(){
  const minI = document.getElementById('priceMin');
  const maxI = document.getElementById('priceMax');
  let min = parseInt(minI.value), max = parseInt(maxI.value);
  if(min>max){ [min,max]=[max,min]; minI.value=min; maxI.value=max; }
  state.filters.min=min; state.filters.max=max;
  document.getElementById('minVal').textContent=min;
  document.getElementById('maxVal').textContent=max;
  renderProducts();
}

function renderProducts(){
  const grid = document.getElementById('productsGrid'); grid.innerHTML='';
  let out = products.filter(p=> p.price>=state.filters.min && p.price<=state.filters.max );
  if(state.filters.color) out = out.filter(p=> p.colors.includes(state.filters.color));
  if(state.filters.size) out = out.filter(p=> p.sizes.includes(state.filters.size));
  if(state.filters.brand) out = out.filter(p=> p.brand===state.filters.brand);
  if(state.filters.search) out = out.filter(p=> p.title.toLowerCase().includes(state.filters.search));
  if(state.filters.sort==='price-asc') out.sort((a,b)=>a.price-b.price);
  if(state.filters.sort==='price-desc') out.sort((a,b)=>b.price-a.price);

  out.forEach(p=>{
    const card = document.createElement('div'); card.className='product-card';
    const badge = p.badge? `<div class="badge">${p.badge}</div>`: '';
    const wishActive = state.wishlist.includes(p.id)? 'active': '';
    card.innerHTML = `
      ${badge}
      <div class="image"><img src="${p.images[0]}" data-src="${p.images[0]}" data-hover="${p.images[1]||p.images[0]}" alt="${p.title}"></div>
      <div class="meta"><h4 data-id="${p.id}" class="pdp-link">${p.title}</h4><div class="price">₫${p.price}</div></div>
      <button class="quick-add" data-id="${p.id}">Thêm nhanh</button>
      <button class="quick-view" data-id="${p.id}">Xem nhanh</button>
      <button class="wish-btn ${wishActive}" data-id="${p.id}">❤</button>
    `;
    grid.appendChild(card);
  });

  // hover swap
  grid.querySelectorAll('.product-card img').forEach(img=>{
    img.addEventListener('mouseenter', e=> e.currentTarget.src = e.currentTarget.dataset.hover);
    img.addEventListener('mouseleave', e=> e.currentTarget.src = e.currentTarget.dataset.src);
  });

  updateResultCount(out.length);
}

function gridClick(e){
  const quick = e.target.closest('.quick-add');
  if(quick){ const id=parseInt(quick.dataset.id); addToCart(id); return; }
  const qv = e.target.closest('.quick-view');
  if(qv){ openQuickView(parseInt(qv.dataset.id)); return; }
  const pdpLink = e.target.closest('.pdp-link');
  if(pdpLink){ const id=parseInt(pdpLink.dataset.id); openPDP(id); }
}

function addToCart(id, qty=1){
  const p = products.find(x=>x.id===id); if(!p) return;
  const existing = state.cart.find(i=>i.id===id);
  if(existing) existing.qty += qty; else state.cart.push({ id:p.id, title:p.title, price:p.price, qty, img:p.images[0] });
  saveCart();
  updateCartUI();
  showMiniCart();
}

function updateCartUI(){
  document.getElementById('cartCount').textContent = state.cart.reduce((s,i)=>s+i.qty,0);
  const items = document.getElementById('cartItems'); items.innerHTML='';
  state.cart.forEach(it=>{
    const el = document.createElement('div'); el.className='cart-item';
    el.innerHTML = `<img src="${it.img}"><div><strong>${it.title}</strong><div>₫${it.price} x ${it.qty}</div></div>`;
    items.appendChild(el);
  });
  const total = state.cart.reduce((s,i)=>s+i.price*i.qty,0);
  document.getElementById('cartTotal').textContent = total;
}

function toggleCart(forceClose=false){
  const mini = document.getElementById('miniCart');
  if(forceClose) { mini.classList.add('hidden'); return; }
  mini.classList.toggle('hidden');
}

function showMiniCart(){ document.getElementById('miniCart').classList.remove('hidden'); }

/* Wishlist */
function toggleWishlist(id, btn){
  const i = state.wishlist.indexOf(id);
  if(i>-1){ state.wishlist.splice(i,1); btn.classList.remove('active'); }
  else { state.wishlist.push(id); btn.classList.add('active'); }
  saveWishlist();
}

/* Recently Viewed */
function pushRecent(id){
  state.recent = state.recent.filter(x=>x!==id); state.recent.unshift(id); if(state.recent.length>8) state.recent.pop(); saveRecent(); renderRecentlyViewed(); }

function renderRecentlyViewed(){
  const container = document.getElementById('recentGrid'); if(!container) return;
  container.innerHTML=''; if(state.recent.length===0){ document.getElementById('recentlyViewed').classList.add('hidden'); return; }
  document.getElementById('recentlyViewed').classList.remove('hidden');
  state.recent.forEach(id=>{ const p = products.find(x=>x.id===id); if(!p) return; const c = document.createElement('div'); c.className='recent-card'; c.innerHTML=`<img src="${p.images[0]}"><div style="font-size:.9rem">${p.title}</div><div style="color:#2ecc71">₫${p.price}</div>`; c.addEventListener('click', ()=> openPDP(p.id)); container.appendChild(c); });
}

/* PDP */
function openPDP(id){
  const p = products.find(x=>x.id===id); if(!p) return;
  pushRecent(id);
  document.getElementById('pdpTitle').textContent = p.title;
  document.getElementById('pdpPrice').textContent = '₫'+p.price;
  document.getElementById('pdpMainImg').src = p.images[0];
  const thumbs = document.getElementById('pdpThumbs'); thumbs.innerHTML=''; p.images.forEach(src=>{ const t=document.createElement('img'); t.src=src; t.addEventListener('click', ()=> document.getElementById('pdpMainImg').src=src); thumbs.appendChild(t); });
  // colors
  const pc = document.getElementById('pdpColors'); pc.innerHTML=''; p.colors.forEach(c=>{ const b=document.createElement('button'); b.style.background=c; b.addEventListener('click', ()=> document.querySelectorAll('#pdpColors button').forEach(x=>x.classList.remove('active'))||b.classList.add('active'); pc.appendChild(b); });
  // sizes
  const ps = document.getElementById('pdpSizes'); ps.innerHTML=''; p.sizes.forEach(s=>{ const b=document.createElement('button'); b.textContent=s; b.addEventListener('click', ()=> { document.querySelectorAll('#pdpSizes button').forEach(x=>x.classList.remove('active')); b.classList.add('active'); }); ps.appendChild(b); });
  // tabs
  document.getElementById('tabContent').textContent = p.desc;
  document.querySelectorAll('.tabs button').forEach(btn=> btn.onclick = ()=>{ document.querySelectorAll('.tabs button').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); const t=btn.dataset.tab; document.getElementById('tabContent').textContent = t==='desc'? p.desc : t==='spec'? p.specs : 'Chưa có đánh giá.'; });
  // add to cart from PDP
  document.getElementById('pdpAdd').onclick = ()=>{ addToCart(p.id); closePDP(); };
  document.getElementById('pdpClose').onclick = closePDP;
  document.getElementById('pdpModal').classList.remove('hidden');
  // show sticky buy bar
  const sb = document.getElementById('stickyBuy'); if(sb){ sb.classList.remove('hidden'); const st = document.getElementById('stickyTitle'); const sp = document.getElementById('stickyPrice'); const sa = document.getElementById('stickyAdd'); if(st) st.textContent = p.title; if(sp) sp.textContent = '₫'+p.price; if(sa) { sa.onclick = ()=>{ addToCart(p.id); }; } }
}

function closePDP(){ document.getElementById('pdpModal').classList.add('hidden'); const sb = document.getElementById('stickyBuy'); if(sb) sb.classList.add('hidden'); }

/* Quick View popup (smaller) */
function openQuickView(id){
  const p = products.find(x=>x.id===id); if(!p) return;
  const q = document.getElementById('quickView'); q.querySelector('.qv-title').textContent = p.title;
  q.querySelector('.qv-img').src = p.images[0]; q.querySelector('.qv-price').textContent = '₫'+p.price;
  q.querySelector('.qv-add').onclick = ()=>{ addToCart(p.id); closeQuickView(); };
  q.classList.remove('hidden');
}
function closeQuickView(){ document.getElementById('quickView').classList.add('hidden'); }

function updateResultCount(n){ document.getElementById('resultCount').textContent = n; }

// basic image zoom on hover for PDP main image
document.addEventListener('mouseover', e=>{
  if(e.target && e.target.id==='pdpMainImg'){
    const img = e.target; img.style.transform='scale(1.4)'; img.style.transition='transform .15s'; img.parentElement.style.overflow='hidden';
    img.addEventListener('mousemove', onZoom);
    img.addEventListener('mouseleave', ()=>{ img.style.transform='scale(1)'; img.removeEventListener('mousemove', onZoom); });
  }
});

function onZoom(e){ const img=e.currentTarget; const rect=img.getBoundingClientRect(); const x = (e.clientX-rect.left)/(rect.width)*100; const y=(e.clientY-rect.top)/(rect.height)*100; img.style.transformOrigin = `${x}% ${y}%`; }

