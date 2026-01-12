// Interactive logic for landmark switching and subtle transitions
const buttons = Array.from(document.querySelectorAll('.landmark-btn'));
const img = document.getElementById('landmark-image');
const nameEl = document.querySelector('.landmark-name');
const locationEl = document.querySelector('.landmark-location');
const descEl = document.querySelector('.desc');

// Color helpers
function hexToRgb(hex){
  if(!hex) return null;
  hex = hex.replace('#','');
  if(hex.length === 3) hex = hex.split('').map(c=>c+c).join('');
  const bigint = parseInt(hex,16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return [r,g,b];
}

function colorsToGradient(colors, alpha){
  if(!colors) return '';
  const parts = colors.split(',').map(s=>s.trim());
  const a = (typeof alpha === 'number') ? alpha : 0.12;
  const p1 = hexToRgb(parts[0]) || [16,24,40];
  const p2 = hexToRgb(parts[1]) || p1;
  return `linear-gradient(180deg, rgba(${p1[0]},${p1[1]},${p1[2]},${a}), rgba(${p2[0]},${p2[1]},${p2[2]},${a}))`;
}

// Set active button visuals and ARIA
function setActiveButton(activeBtn){
  buttons.forEach(b=>{
    const isActive = b === activeBtn;
    b.classList.toggle('active', isActive);
    b.setAttribute('aria-pressed', isActive ? 'true' : 'false');

    // apply or clear per-button active background
    const colors = b.dataset.colors;
    if(isActive && colors){
      b.style.setProperty('--active-bg', colorsToGradient(colors, 0.10));
    } else {
      b.style.removeProperty('--active-bg');
    }
  });
}

// Apply each button's base, hover and active colors and text contrast
function applyButtonColors(){
  buttons.forEach(b=>{
    // default to white background for all buttons
    b.style.setProperty('--btn-bg', '#ffffff');
    const colors = b.dataset.colors;
    if(!colors) return;
    const hover = colorsToGradient(colors, 0.12);
    const active = colorsToGradient(colors, 0.14);
    // only set hover/active if colors exist
    b.style.setProperty('--hover-bg', hover);
    b.style.setProperty('--active-bg', active);
  });
}

function determineTextColorFrom(colors){
  const first = (colors.split(',')[0] || '').trim();
  const rgb = hexToRgb(first);
  if(!rgb) return null;
  const lum = (0.2126*rgb[0] + 0.7152*rgb[1] + 0.0722*rgb[2]) / 255;
  return lum < 0.55 ? '#ffffff' : '#0b1220';
} 

// Overlay helpers: show active overlay (top name + bg), show preview on hover, clear back to active
function setTitleForButton(btn){
  if(!btn) return;
  const colors = btn.dataset.colors;
  const name = btn.dataset.name || btn.textContent.trim();
  const titleEl = document.querySelector('.landmark-title');
  if(titleEl){ titleEl.textContent = name; }
}



function preloadImages(){
  buttons.forEach(b=>{
    const src = b.dataset.image;
    const imgPre = new Image();
    imgPre.src = `assets/${src}`;
  });
}

function showLandmark(btn){
  if(!btn) return;
  const newSrc = btn.dataset.image;
  const name = btn.dataset.name || btn.textContent.trim();
  const city = btn.dataset.city || '';
  const country = btn.dataset.country || '';
  const description = btn.dataset.description || '';

  // Set active button state
  setActiveButton(btn);
  // update title (top of image area) to match active
  setTitleForButton(btn);

  // update meta text
  if(nameEl) nameEl.textContent = name;
  if(locationEl) locationEl.textContent = [city, country].filter(Boolean).join(', ');
  if(descEl) descEl.textContent = description;

  // Animate image swap
  // remove animation class first
  img.classList.remove('enter');
  // small timeout to allow animation class removal to take effect
  requestAnimationFrame(()=>{
    img.src = `assets/${newSrc}`;
    img.alt = name + (city ? ' — ' + city : '');
    // set title color/bg for active
    setTitleForButton(btn);
    // force reflow then animate
    void img.offsetWidth;
    img.classList.add('enter');
  });
}

// Attach events
console.log('landmark buttons found:', buttons.length, buttons.map(b=>b.textContent.trim()));
// delegated click handler for robustness
const buttonsRow = document.querySelector('.buttons-row');
if(buttonsRow){
  buttonsRow.addEventListener('click', (e)=>{
    const b = e.target.closest('.landmark-btn');
    if(b){
      console.log('delegated click ->', b.textContent.trim());
      showLandmark(b);
    }
  });
}

buttons.forEach((btn, idx) => {
  // ensure explicit button type
  if(!btn.hasAttribute('type')) btn.setAttribute('type','button');

  btn.addEventListener('click', () => { console.log('direct click ->', btn.textContent.trim()); showLandmark(btn); });

  // per-button hover color (only change the button background, do NOT change the title)
  btn.addEventListener('mouseenter', () => {
    const colors = btn.dataset.colors;
    if(colors) {
      btn.style.setProperty('--hover-bg', colorsToGradient(colors, 0.12));
    }
  });
  btn.addEventListener('mouseleave', () => {
    btn.style.removeProperty('--hover-bg');
  });

  btn.addEventListener('keydown', (e) => {
    if(e.key === 'Enter' || e.key === ' '){
      e.preventDefault();
      showLandmark(btn);
    }

    // optional arrow key navigation
    if(e.key === 'ArrowRight'){
      const next = buttons[(idx+1) % buttons.length]; showLandmark(next); next.focus();
    }
    if(e.key === 'ArrowLeft'){
      const prev = buttons[(idx-1+buttons.length) % buttons.length]; showLandmark(prev); prev.focus();
    }
  });
});

// initialize
preloadImages();
applyButtonColors();
const active = document.querySelector('.landmark-btn.active') || buttons[0];
if(active){
  setActiveButton(active);
  showLandmark(active);
}

// Navigation (prev/next) helpers
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');

function getActiveIndex(){
  return buttons.findIndex(b => b.classList.contains('active'));
}

function showByIndex(i){
  if(buttons.length === 0) return;
  const idx = ((i % buttons.length) + buttons.length) % buttons.length; // wrap
  const btn = buttons[idx];
  if(btn) { showLandmark(btn); btn.focus(); }
}

if(prevBtn){ prevBtn.addEventListener('click', ()=> showByIndex(getActiveIndex() - 1)); }
if(nextBtn){ nextBtn.addEventListener('click', ()=> showByIndex(getActiveIndex() + 1)); }

// Also allow keyboard left/right globally
document.addEventListener('keydown', (e)=>{
  if(e.key === 'ArrowLeft') { e.preventDefault(); showByIndex(getActiveIndex() - 1); }
  if(e.key === 'ArrowRight') { e.preventDefault(); showByIndex(getActiveIndex() + 1); }
});
