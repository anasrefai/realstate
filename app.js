// ─── NAVBAR SCROLL ───
const nav = document.querySelector('.nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 80);
});

// ─── HAMBURGER ───
const hamburger = document.querySelector('.hamburger');
const mobileMenu = document.querySelector('.mobile-menu');
if (hamburger) {
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    mobileMenu.classList.toggle('open');
    document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
  });
  mobileMenu.querySelectorAll('.nav-link').forEach(l => {
    l.addEventListener('click', () => {
      hamburger.classList.remove('active');
      mobileMenu.classList.remove('open');
      document.body.style.overflow = '';
    });
  });
}

// ─── SCROLL REVEAL ───
const revealEls = document.querySelectorAll('.reveal');
const revealObs = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); revealObs.unobserve(e.target); }});
}, { threshold: 0.15 });
revealEls.forEach(el => revealObs.observe(el));

// ─── ACTIVE NAV STATE (SCROLL TRACKING) ───
const navLinks = document.querySelectorAll('.nav-link');
const trackedSections = document.querySelectorAll('section, .stats-band');

const navObserverOptions = {
  root: null,
  rootMargin: '-50% 0px -50% 0px', // Trigger when section hits middle of viewport
  threshold: 0
};

const navObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      let id = entry.target.id;
      // Handle "Home" special case
      if (id === 'hero') id = '';
      
      navLinks.forEach(link => {
        link.classList.remove('active');
        const href = link.getAttribute('href');
        // Check both desktop and mobile links
        if (href === '#' + id || (id === '' && href === '#')) {
          link.classList.add('active');
        }
      });
    }
  });
}, navObserverOptions);

trackedSections.forEach(sec => {
  if (['hero', 'listings', 'contact'].includes(sec.id)) {
    navObserver.observe(sec);
  }
});

// ─── PARSE PROPERTIES ───
function parseProperty(raw, idx) {
  const desc = raw['Property Description'] || '';
  const loc = raw['Location'] || '';
  const price = raw['Price (JOD)'] ? parseInt(raw['Price (JOD)']) : null;
  const img = raw['Property Image'] || '';
  const isSold = /مباع|مباعة/i.test(desc);
  const isVilla = /فيلا|villa/i.test(desc);
  const isRoof = /روف/i.test(desc);
  const isDuplex = /دوبلكس/i.test(desc);
  const isFurnished = /مفروش/i.test(desc);
  const isRent = /للايجار|للإيجار|إيجار/i.test(desc);
  const isSale = !isRent && !isSold && (price || /للبيع/i.test(desc));
  let rooms = null;
  const rMatch = desc.match(/(\d)\s*غرف?\s*نوم/);
  if (rMatch) rooms = parseInt(rMatch[1]);
  const arNums = {'١':1,'٢':2,'٣':3,'٤':4,'٥':5,'٦':6};
  const arMatch = desc.match(/([١٢٣٤٥٦])\s*نوم/);
  if (arMatch && !rooms) rooms = arNums[arMatch[1]];
  let area = null;
  const aMatch = desc.match(/مساحة[^\d]*(\d{2,4})\s*م/);
  if (aMatch) area = parseInt(aMatch[1]);
  const cats = [];
  if (isVilla) cats.push('villa');
  if (isRoof) cats.push('roof');
  if (isDuplex) cats.push('duplex');
  if (isFurnished) cats.push('furnished');
  if (isRent) cats.push('rent');
  if (isSale) cats.push('sale');
  return { idx, desc, loc, price, img, isSold, isVilla, isRoof, isDuplex, isFurnished, isRent, isSale, rooms, area, cats };
}

const PROPERTIES = RAW_PROPERTIES.map(parseProperty);

// ─── AREA DROPDOWN ───
const areas = [...new Set(PROPERTIES.map(p => p.loc).filter(Boolean))].sort();
const areaSelect = document.getElementById('f-area');
if (areaSelect) {
  areas.forEach(a => {
    const opt = document.createElement('option');
    opt.value = a; opt.textContent = a;
    areaSelect.appendChild(opt);
  });
}

// ─── HERO STATS ───
const activeProps = PROPERTIES.filter(p => !p.isSold && (p.loc || p.price));
const elProps = document.getElementById('stat-props');
const elAreas = document.getElementById('stat-areas');
const elAreasBand = document.getElementById('stat-areas-band');
if (elProps) elProps.textContent = activeProps.length + '+';
if (elAreas) elAreas.textContent = areas.length;
if (elAreasBand) elAreasBand.textContent = areas.length;

// ─── FILTER STATE ───
let activeTab = '';
let filtered = [...PROPERTIES];

function setTab(el, val) {
  document.querySelectorAll('.hero-cat, .cat-tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  // Sync both hero cats and listing tabs
  document.querySelectorAll('.hero-cat, .cat-tab').forEach(t => {
    if (t.dataset.cat === val) t.classList.add('active');
  });
  activeTab = val;
  const fCat = document.getElementById('f-category');
  if (fCat) fCat.value = val;
  applyFilters();
}

function applyFilters() {
  const fCat = document.getElementById('f-category');
  const cat = (fCat ? fCat.value : '') || activeTab;
  const fArea = document.getElementById('f-area');
  const area = fArea ? fArea.value : '';
  const minPrice = parseInt(document.getElementById('f-minprice')?.value) || 0;
  const maxPrice = parseInt(document.getElementById('f-maxprice')?.value) || Infinity;
  const minRooms = parseInt(document.getElementById('f-minrooms')?.value) || 0;
  const maxRooms = parseInt(document.getElementById('f-maxrooms')?.value) || Infinity;
  const minArea = parseInt(document.getElementById('f-minarea')?.value) || 0;

  filtered = PROPERTIES.filter(p => {
    if (p.isSold) return false;
    if (cat && !p.cats.includes(cat)) return false;
    if (area && p.loc !== area) return false;
    
    if (minPrice > 0 || maxPrice < Infinity) {
      if (p.price === null) return false; // Exclude properties without price when filtering by price
      if (p.price < minPrice || p.price > maxPrice) return false;
    }
    
    if (p.rooms !== null) { if (p.rooms < minRooms || p.rooms > maxRooms) return false; }
    if (p.area !== null && minArea > 0) { if (p.area < minArea) return false; }
    return true;
  });
  renderListings();
}

window.validatePrice = function() {
  const minEl = document.getElementById('f-minprice');
  const maxEl = document.getElementById('f-maxprice');
  if (minEl && maxEl && minEl.value && maxEl.value) {
    const minVal = parseInt(minEl.value);
    const maxVal = parseInt(maxEl.value);
    if (minVal > maxVal) {
      maxEl.style.borderColor = "#e74c3c";
      maxEl.style.boxShadow = "0 0 0 3px rgba(231,76,60,0.12)";
    } else {
      maxEl.style.borderColor = "";
      maxEl.style.boxShadow = "";
    }
  } else if (maxEl) {
    maxEl.style.borderColor = "";
    maxEl.style.boxShadow = "";
  }
};

function resetFilters() {
  ['f-category','f-area','f-minarea','f-minrooms','f-maxrooms','f-minprice','f-maxprice'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  activeTab = '';
  document.querySelectorAll('.hero-cat, .cat-tab').forEach((t,i) => t.classList.toggle('active', i===0));
  filtered = PROPERTIES.filter(p => !p.isSold);
  renderListings();
}

// ─── RENDER ───
function formatPrice(price) {
  if (!price) return null;
  if (price >= 1000000) return (price/1000000).toFixed(1).replace(/\.0$/,'') + ' مليون';
  if (price >= 1000) return Math.round(price/1000) + ' ألف';
  return price.toString();
}

function makeBadges(p) {
  const b = [];
  if (p.isSold) { b.push('<span class="badge badge-sold">مباع 🔴</span>'); return b; }
  if (p.isVilla) b.push('<span class="badge badge-villa">فيلا 🏡</span>');
  if (p.isRoof) b.push('<span class="badge badge-roof">روف 🌇</span>');
  if (p.isFurnished) b.push('<span class="badge badge-furnished">مفروش</span>');
  if (p.isRent) b.push('<span class="badge badge-rent">للإيجار</span>');
  else if (p.isSale) b.push('<span class="badge badge-sale">للبيع</span>');
  return b;
}

const WA_SVG = '<svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';

function renderListings() {
  const grid = document.getElementById('listings-grid');
  const countEl = document.getElementById('listing-count');
  if (!grid) return;
  const visible = filtered.filter(p => !p.isSold);
  if (countEl) countEl.textContent = visible.length + ' عقار';

  if (visible.length === 0) {
    grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><div class="empty-title">لا توجد نتائج</div><div class="empty-sub">جرب تغيير معايير البحث</div></div>';
    return;
  }

  grid.innerHTML = visible.map((p, i) => {
    const badges = makeBadges(p);
    const priceStr = formatPrice(p.price);
    const delay = Math.min(i * 0.05, 0.5);
    const waMsg = encodeURIComponent('مرحبا، أريد الاستفسار عن العقار في ' + (p.loc||'عمان'));
    return `<div class="prop-card" style="animation-delay:${delay}s;cursor:pointer" onclick="window.location.href='detail.html?id=${p.idx}'">
      <div class="prop-img-wrap">
        ${p.img ? `<img class="prop-img" src="${p.img}" loading="lazy" alt="Property in ${p.loc}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"/>
        <div class="prop-img-placeholder" style="display:none">🏠</div>` : `<div class="prop-img-placeholder">🏠</div>`}
        ${badges.length ? `<div class="prop-badges">${badges.slice(0,2).join('')}</div>` : ''}
        ${p.loc ? `<div class="prop-area-tag">📍 ${p.loc}</div>` : ''}
      </div>
      <div class="prop-body">
        <div class="prop-price-row">
          ${priceStr ? `<div class="prop-price">${priceStr}</div><div class="prop-price-unit">JOD</div>` :
            p.isRent ? '<div class="prop-contact-prompt">📞 اتصل للسعر</div>' :
            '<div class="prop-contact-prompt">اتصل للاستفسار</div>'}
        </div>
        <div class="prop-desc">${p.desc.replace(/\n/g,'<br/>').replace(/\\/g,'')}</div>
      </div>
      <div class="prop-footer">
        <button class="prop-btn" onclick="event.stopPropagation();window.open('https://wa.me/962790790568?text=${waMsg}','_blank')">استفسر الآن</button>
        <button class="prop-wa" onclick="event.stopPropagation();window.open('https://wa.me/962790790568','_blank')" title="WhatsApp">${WA_SVG}</button>
      </div>
    </div>`;
  }).join('');
}

// ─── INIT ───
filtered = PROPERTIES.filter(p => !p.isSold);
setTimeout(() => renderListings(), 500);
