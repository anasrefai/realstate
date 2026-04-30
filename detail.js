/* ═══════════════════════════════════════════════════════════
   FANCY REAL ESTATE — PROPERTY DETAIL PAGE ENGINE
   Reads property index from URL, parses data, renders page
   ═══════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ── Utility ──
  const NA = 'غير متوفر';
  const WA_NUMBER = '962790790568';
  const WA_SVG = '<svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';

  // ── Get property index from URL ──
  const params = new URLSearchParams(window.location.search);
  const propIndex = parseInt(params.get('id'));

  if (isNaN(propIndex) || propIndex < 0 || propIndex >= RAW_PROPERTIES.length) {
    document.getElementById('detail-page').innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:40px">
        <div style="font-size:64px;margin-bottom:20px">🏠</div>
        <div style="font-family:'Playfair Display',serif;font-size:28px;color:var(--gold);margin-bottom:12px">العقار غير موجود</div>
        <div style="font-size:15px;color:var(--muted);margin-bottom:32px">لم يتم العثور على العقار المطلوب</div>
        <a href="fancy_real_estate_website.html" class="detail-btn-call" style="text-decoration:none">← العودة للقائمة</a>
      </div>`;
    return;
  }

  const raw = RAW_PROPERTIES[propIndex];
  const desc = raw['Property Description'] || '';
  const loc = raw['Location'] || '';
  const price = raw['Price (JOD)'] ? parseInt(raw['Price (JOD)']) : null;
  const img = raw['Property Image'] || '';

  // ── Parse all details from description ──
  function extract(patterns, fallback) {
    for (const p of patterns) {
      const m = desc.match(p);
      if (m) return m[1] || m[0];
    }
    return fallback || NA;
  }

  // Type flags
  const isSold = /مباع|مباعة/i.test(desc);
  const isVilla = /فيلا|villa/i.test(desc);
  const isRoof = /روف/i.test(desc);
  const isDuplex = /دوبلكس|دوبليكس/i.test(desc);
  const isFurnished = /مفروش/i.test(desc);
  const isRent = /للايجار|للإيجار|إيجار/i.test(desc);
  const isSale = !isRent && !isSold && (price || /للبيع/i.test(desc));

  // ── Rooms ──
  let rooms = null;
  const rMatch = desc.match(/(\d)\s*غرف?\s*نوم/);
  if (rMatch) rooms = parseInt(rMatch[1]);
  const arNums = { '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8 };
  const arMatch = desc.match(/([١٢٣٤٥٦٧٨])\s*نوم/);
  if (arMatch && !rooms) rooms = arNums[arMatch[1]];

  // ── Bathrooms ──
  let bathrooms = null;
  const bMatch = desc.match(/(\d)\s*حمام/);
  if (bMatch) bathrooms = parseInt(bMatch[1]);
  const bArMatch = desc.match(/([١٢٣٤٥٦٧٨])\s*حمام/);
  if (bArMatch && !bathrooms) bathrooms = arNums[bArMatch[1]];

  // ── Area ──
  let area = null;
  const aMatch = desc.match(/(\d{2,4})\s*م(?:تر|²|ربع)?/);
  if (aMatch) area = parseInt(aMatch[1]);

  // ── Master bedrooms ──
  let masters = null;
  const mMatch = desc.match(/(\d)\s*ماستر/);
  if (mMatch) masters = parseInt(mMatch[1]);

  // ── Floor ──
  let floor = null;
  if (/أرضي|ارضي/i.test(desc)) floor = 'أرضي';
  else if (/شبه أرضي|شبه ارضي/i.test(desc)) floor = 'شبه أرضي';
  else {
    const flMatch = desc.match(/طابق\s*([\u0600-\u06FF\s]+)/);
    if (flMatch) floor = flMatch[1].trim().substring(0, 20);
    const flNumMatch = desc.match(/طابق\s*(\d+)/);
    if (flNumMatch) floor = 'الطابق ' + flNumMatch[1];
    const flArMatch = desc.match(/طابق\s*([١٢٣٤٥٦٧٨])/);
    if (flArMatch) floor = 'الطابق ' + arNums[flArMatch[1]];
  }
  if (isRoof && !floor) floor = 'أخير مع روف';

  // ── Balconies ──
  let balconies = null;
  const balMatch = desc.match(/(\d)\s*(?:برند|بلكون)/);
  if (balMatch) balconies = parseInt(balMatch[1]);

  // ── Building Age ──
  let buildingAge = null;
  const ageMatch = desc.match(/عمر\s*البناء\s*(\d+)/);
  if (ageMatch) buildingAge = ageMatch[1] + ' سنة';
  const ageArMatch = desc.match(/عمر\s*البناء\s*([١٢٣٤٥٦٧٨٩٠]+)/);
  if (ageArMatch && !buildingAge) {
    const converted = ageArMatch[1].replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    buildingAge = converted + ' سنة';
  }

  // ── Furnishing ──
  let furnishing = isFurnished ? 'مفروشة' : 'غير مفروشة';
  if (/مفروشة بالكامل/i.test(desc)) furnishing = 'مفروشة بالكامل';

  // ── Payment ──
  let payment = null;
  if (/نقد/i.test(desc)) payment = 'كاش / نقداً';
  if (/اقساط|أقساط/i.test(desc)) payment = payment ? payment + ' / أقساط' : 'أقساط';

  // ── Category labels ──
  let subCategory = NA;
  let mainCategory = NA;
  if (isVilla) { subCategory = 'فلل'; mainCategory = isSale ? 'عقارات للبيع' : 'عقارات للإيجار'; }
  else if (isRoof) { subCategory = 'روف'; mainCategory = isSale ? 'عقارات للبيع' : 'عقارات للإيجار'; }
  else if (isDuplex) { subCategory = 'دوبلكس'; mainCategory = isSale ? 'عقارات للبيع' : 'عقارات للإيجار'; }
  else if (isRent) { subCategory = 'شقق للإيجار'; mainCategory = 'عقارات للإيجار'; }
  else if (isSale) { subCategory = 'شقق للبيع'; mainCategory = 'عقارات للبيع'; }

  // ── Orientation ──
  let orientation = null;
  const orientations = ['شمالية', 'جنوبية', 'شرقية', 'غربية', 'شمالية غربية', 'شمالية شرقية', 'جنوبية غربية', 'جنوبية شرقية'];
  for (const o of orientations) {
    if (desc.includes(o)) { orientation = o; break; }
  }

  // ── Generate property title ──
  function generateTitle() {
    let type = 'عقار';
    if (isVilla) type = 'فيلا';
    else if (isRoof && isDuplex) type = 'روف دوبلكس';
    else if (isRoof) type = 'روف';
    else if (isDuplex) type = 'دوبلكس';
    else type = 'شقة';

    const action = isSold ? 'مباع' : isRent ? 'للإيجار' : 'للبيع';
    const location = loc ? ` في ${loc}` : '';
    return `${type} ${action}${location}`;
  }

  // ── Format price ──
  function formatPrice(p) {
    if (!p) return null;
    return p.toLocaleString('en-US');
  }

  // ── Generate badges HTML ──
  function makeBadges() {
    const badges = [];
    if (isSold) { badges.push('<span class="detail-badge detail-badge-sold">مباع 🔴</span>'); return badges; }
    if (isVilla) badges.push('<span class="detail-badge detail-badge-villa">فيلا 🏡</span>');
    if (isRoof) badges.push('<span class="detail-badge detail-badge-roof">روف 🌇</span>');
    if (isDuplex) badges.push('<span class="detail-badge detail-badge-duplex">دوبلكس</span>');
    if (isFurnished) badges.push('<span class="detail-badge detail-badge-furnished">مفروش</span>');
    if (isRent) badges.push('<span class="detail-badge detail-badge-rent">للإيجار</span>');
    else if (isSale) badges.push('<span class="detail-badge detail-badge-sale">للبيع</span>');
    return badges;
  }

  // ── Google Maps embed URL from location name ──
  function getMapUrl(location) {
    if (!location) return null;
    const query = encodeURIComponent(location + ', عمان, الأردن');
    return `https://www.google.com/maps?q=${query}&output=embed`;
  }

  function getMapLinkUrl(location) {
    if (!location) return '#';
    const query = encodeURIComponent(location + ', عمان, الأردن');
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }

  // ── Find similar properties ──
  function getSimilarProperties() {
    return RAW_PROPERTIES.map((r, i) => {
      const d = r['Property Description'] || '';
      const l = r['Location'] || '';
      const p = r['Price (JOD)'] ? parseInt(r['Price (JOD)']) : null;
      const sold = /مباع|مباعة/i.test(d);
      return { idx: i, desc: d, loc: l, price: p, img: r['Property Image'], isSold: sold };
    }).filter(p => {
      if (p.idx === propIndex) return false;
      if (p.isSold) return false;
      if (loc && p.loc === loc) return true;
      if (price && p.price && Math.abs(p.price - price) / price < 0.3) return true;
      return false;
    }).slice(0, 3);
  }

  // ── Build spec cards ──
  function buildSpecCards() {
    const specs = [];

    specs.push({ icon: '🛏️', value: rooms ? rooms + ' غرف نوم' : NA, label: 'غرف النوم' });
    specs.push({ icon: '🚿', value: bathrooms ? bathrooms + ' حمام' : NA, label: 'الحمامات' });
    specs.push({ icon: '📐', value: area ? area + ' م²' : NA, label: 'المساحة' });
    specs.push({ icon: '🏢', value: floor || NA, label: 'الطابق' });
    if (masters) specs.push({ icon: '👑', value: masters + ' ماستر', label: 'غرف ماستر' });
    if (balconies) specs.push({ icon: '🌅', value: balconies + ' برندة', label: 'البرندات' });

    return specs;
  }

  // ── Build quick facts ──
  function buildQuickFacts() {
    const facts = [];

    facts.push({ icon: '📍', label: 'الحي', value: loc || NA });
    facts.push({ icon: '🏙️', label: 'المدينة', value: loc ? 'عمان' : NA });
    facts.push({ icon: '🏷️', label: 'التصنيف الفرعي', value: subCategory });
    facts.push({ icon: '📂', label: 'التصنيف الرئيسي', value: mainCategory });
    facts.push({ icon: '🪑', label: 'الفرش', value: furnishing });
    if (buildingAge) facts.push({ icon: '🏗️', label: 'عمر البناء', value: buildingAge });
    if (orientation) facts.push({ icon: '🧭', label: 'الاتجاه', value: orientation });
    if (payment) facts.push({ icon: '💳', label: 'طريقة الدفع', value: payment });

    return facts;
  }

  // ══════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════

  const title = generateTitle();
  const badges = makeBadges();
  const priceFormatted = formatPrice(price);
  const specCards = buildSpecCards();
  const quickFacts = buildQuickFacts();
  const similar = getSimilarProperties();
  const waMsg = encodeURIComponent('مرحبا، أريد الاستفسار عن ' + title);
  const mapUrl = getMapUrl(loc);
  const mapLink = getMapLinkUrl(loc);

  // Update page title
  document.title = title + ' — FANCY Real Estate';

  const container = document.getElementById('detail-page');
  container.innerHTML = `

    <!-- Back Button -->
    <a class="detail-back" href="fancy_real_estate_website.html" id="detail-back-btn">
      <svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
      العودة للقائمة
    </a>

    <!-- Hero Gallery -->
    <section class="detail-hero" id="detail-hero">
      ${img ?
      `<img class="detail-hero-img" id="detail-hero-img" src="${img}" alt="${title}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"/>
       <div class="detail-hero-placeholder" style="display:none">🏠</div>` :
      `<div class="detail-hero-placeholder">🏠</div>`}
      <div class="detail-hero-overlay"></div>

      <!-- Badges -->
      ${badges.length ? `<div class="detail-hero-badges">${badges.join('')}</div>` : ''}

      <!-- Bottom Info -->
      <div class="detail-hero-info">
        ${loc ? `<div class="detail-hero-location">📍 ${loc}، عمان</div>` : ''}
        <h1 class="detail-hero-title">${title.replace(loc, `<em>${loc}</em>`)}</h1>
      </div>
    </section>

    <!-- Lightbox -->
    <div class="lightbox" id="lightbox">
      <button class="lightbox-close" id="lightbox-close">✕</button>
      <img class="lightbox-img" id="lightbox-img" src="${img}" alt="${title}"/>
    </div>

    <!-- Content -->
    <div class="detail-content">

      <!-- Price Bar -->
      <div class="detail-price-bar">
        <div class="detail-price-section">
          <div>
            <div class="detail-price-label">السعر</div>
            ${priceFormatted ?
      `<div class="detail-price-amount">${priceFormatted}</div>
             <span class="detail-price-currency">دينار أردني</span>` :
      `<div class="detail-price-contact">اتصل للاستفسار عن السعر</div>`}
          </div>
        </div>
        <div class="detail-price-actions">
          <a class="detail-btn-wa" href="https://wa.me/${WA_NUMBER}?text=${waMsg}" target="_blank">
            ${WA_SVG}
            واتساب
          </a>
          <a class="detail-btn-call" href="tel:+${WA_NUMBER}">
            📞 اتصل الآن
          </a>
        </div>
      </div>

      <!-- Two Column Layout -->
      <div class="detail-layout">

        <!-- Left: Main Content -->
        <div class="detail-main">

          <!-- Specs Grid -->
          <div class="detail-section">
            <div class="detail-section-header">
              <div class="detail-section-icon">📊</div>
              <h2 class="detail-section-title">مواصفات <em>العقار</em></h2>
            </div>
            <div class="detail-section-divider"></div>
            <div class="detail-specs-grid">
              ${specCards.map(s => `
                <div class="detail-spec-card">
                  <div class="detail-spec-icon">${s.icon}</div>
                  <div class="detail-spec-value">${s.value}</div>
                  <div class="detail-spec-label">${s.label}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Description -->
          <div class="detail-section">
            <div class="detail-section-header">
              <div class="detail-section-icon">📝</div>
              <h2 class="detail-section-title">وصف <em>العقار</em></h2>
            </div>
            <div class="detail-section-divider"></div>
            <div class="detail-desc-text">${desc.replace(/\\/g, '')}</div>
          </div>

        </div>

        <!-- Right: Sidebar -->
        <div class="detail-sidebar">

          <!-- Quick Facts -->
          <div class="detail-quick-card">
            <div class="detail-quick-title">📋 التفاصيل</div>
            <div class="detail-quick-list">
              ${quickFacts.map(f => `
                <div class="detail-quick-row">
                  <div class="detail-quick-label">${f.icon} ${f.label}</div>
                  <div class="detail-quick-value">${f.value}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Contact Card -->
          <div class="detail-contact-card">
            <div class="detail-contact-title">مهتم بالعقار؟</div>
            <div class="detail-contact-sub">تواصل معنا الآن</div>
            <div class="detail-contact-phone">0790 790 568</div>
            <div class="detail-contact-buttons">
              <a class="detail-contact-btn detail-contact-btn--wa" href="https://wa.me/${WA_NUMBER}?text=${waMsg}" target="_blank">
                ${WA_SVG} تواصل عبر واتساب
              </a>
              <a class="detail-contact-btn detail-contact-btn--call" href="tel:+${WA_NUMBER}">
                📞 اتصل مباشرة
              </a>
            </div>
          </div>

        </div>
      </div>

      <!-- Location Section -->
      <div class="detail-location-section">
        <div class="detail-section-header">
          <div class="detail-section-icon">📍</div>
          <h2 class="detail-section-title">الموقع</h2>
        </div>
        <div class="detail-section-divider"></div>
        <div class="detail-map-container">
          ${mapUrl ?
      `<iframe src="${mapUrl}" allowfullscreen loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="موقع العقار"></iframe>` :
      `<div class="detail-map-placeholder">
              <div class="detail-map-placeholder-icon">🗺️</div>
              <div class="detail-map-placeholder-text">الموقع غير متوفر حالياً</div>
            </div>`}
        </div>
        <div class="detail-location-bar">
          <div class="detail-location-info">
            <div class="detail-location-pin">📍</div>
            <div class="detail-location-text">
              <div class="detail-location-area">${loc || NA}</div>
              <div class="detail-location-city">${loc ? 'عمان، الأردن' : ''}</div>
            </div>
          </div>
          ${loc ? `<a class="detail-location-link" href="${mapLink}" target="_blank">فتح في خرائط جوجل ←</a>` : ''}
        </div>
      </div>

      <!-- Similar Properties -->
      ${similar.length > 0 ? `
      <div class="detail-similar-section">
        <div class="detail-section-header">
          <div class="detail-section-icon">🏘️</div>
          <h2 class="detail-section-title">عقارات <em>مشابهة</em></h2>
        </div>
        <div class="detail-section-divider"></div>
        <div class="detail-similar-grid">
          ${similar.map(s => {
      const sp = s.price ? (s.price >= 1000000 ? (s.price / 1000000).toFixed(1).replace(/\.0$/, '') + ' مليون' : Math.round(s.price / 1000) + ' ألف') : null;
      const sWaMsg = encodeURIComponent('مرحبا، أريد الاستفسار عن العقار في ' + (s.loc || 'عمان'));
      return `
            <div class="prop-card" onclick="window.location.href='detail.html?id=${s.idx}'" style="cursor:pointer">
              <div class="prop-img-wrap">
                ${s.img ?
          `<img class="prop-img" src="${s.img}" loading="lazy" alt="Property in ${s.loc}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"/>
                 <div class="prop-img-placeholder" style="display:none">🏠</div>` :
          `<div class="prop-img-placeholder">🏠</div>`}
                ${s.loc ? `<div class="prop-area-tag">📍 ${s.loc}</div>` : ''}
              </div>
              <div class="prop-body">
                <div class="prop-price-row">
                  ${sp ? `<div class="prop-price">${sp}</div><div class="prop-price-unit">JOD</div>` :
          `<div class="prop-contact-prompt">اتصل للاستفسار</div>`}
                </div>
                <div class="prop-desc">${s.desc.substring(0, 100).replace(/\n/g, '<br/>')}...</div>
              </div>
              <div class="prop-footer">
                <button class="prop-btn" onclick="event.stopPropagation();window.open('https://wa.me/${WA_NUMBER}?text=${sWaMsg}','_blank')">استفسر الآن</button>
              </div>
            </div>`;
    }).join('')}
        </div>
      </div>` : ''}

      <div class="detail-footer-spacer"></div>
    </div>
  `;

  // ── Lightbox Logic ──
  const heroImg = document.getElementById('detail-hero-img');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');

  if (heroImg && lightbox) {
    heroImg.style.cursor = 'zoom-in';
    heroImg.addEventListener('click', () => {
      lightbox.classList.add('active');
      document.body.style.overflow = 'hidden';
    });

    lightboxClose.addEventListener('click', () => {
      lightbox.classList.remove('active');
      document.body.style.overflow = '';
    });

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) {
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('active')) {
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  }

  // ── Scroll-based hero parallax ──
  window.addEventListener('scroll', () => {
    const hero = document.getElementById('detail-hero');
    if (!hero) return;
    const heroImg = hero.querySelector('.detail-hero-img');
    if (heroImg) {
      const scroll = window.scrollY;
      heroImg.style.transform = `scale(${1 + scroll * 0.0002}) translateY(${scroll * 0.15}px)`;
    }
  });

})();
