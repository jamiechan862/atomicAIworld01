/* ============================================================
   visitor.js — PixelVault Gallery Logic (v2)
   New: Dark/Light theme, Download counts, Analytics tracking
   ============================================================ */

(function () {
  'use strict';

  // ── State ─────────────────────────────────────────────────
  let allImages      = [];
  let allCategories  = [];
  let siteConfig     = {};
  let activeCategory = 'All';
  let searchQuery    = '';
  let lightboxOpen   = false;
  let currentPage    = 1;
  const itemsPerPage = 20;
  let currentLightboxImgId = null;
  let currentShareImgId = null;

  // ── DOM References ─────────────────────────────────────────
  const galleryGrid     = document.getElementById('galleryGrid');
  const filterPills     = document.getElementById('filterPills');
  const galleryCount    = document.getElementById('galleryCount');
  const emptyState      = document.getElementById('emptyState');
  const searchInput     = document.getElementById('searchInput');
  const lightboxOverlay = document.getElementById('lightboxOverlay');
  const lightboxClose   = document.getElementById('lightboxClose');
  const lightboxImage   = document.getElementById('lightboxImage');
  const lightboxTitle   = document.getElementById('lightboxTitle');
  const lightboxDesc    = document.getElementById('lightboxDesc');
  const lightboxDl      = document.getElementById('lightboxDownload');
  const lightboxCat     = document.getElementById('lightboxCategory');

  // ══════════════════════════════════════════════════════════
  // THEME SYSTEM
  // ══════════════════════════════════════════════════════════

  function initTheme() {
    const saved = localStorage.getItem('pv_theme') || 'dark';
    applyTheme(saved, false);
  }

  function applyTheme(theme, animate) {
    if (animate) {
      document.documentElement.style.transition = 'background-color 0.3s, color 0.3s';
      setTimeout(() => { document.documentElement.style.transition = ''; }, 400);
    }
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('themeToggle');
    if (btn) {
      btn.textContent = theme === 'dark' ? '☀️' : '🌙';
      btn.title = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    localStorage.setItem('pv_theme', next);
    applyTheme(next, true);
  }

  // ══════════════════════════════════════════════════════════
  // ANALYTICS TRACKING
  // ══════════════════════════════════════════════════════════

  const ANALYTICS_KEY = 'pv_analytics';

  function detectDevice() {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/i.test(ua))                          return 'iphone';
    if (/Android/i.test(ua))                                    return 'android';
    return 'desktop'; // Windows, macOS, Linux
  }

  function trackPageVisit() {
    try {
      let a    = JSON.parse(localStorage.getItem(ANALYTICS_KEY) || '{}');
      const today = new Date().toISOString().slice(0, 10);

      // Total visits
      a.totalVisits = (a.totalVisits || 0) + 1;

      // Today's visits
      if (!a.todayVisits || a.todayVisits.date !== today) {
        a.todayVisits = { date: today, count: 1 };
      } else {
        a.todayVisits.count++;
      }

      // Device breakdown
      if (!a.devices) a.devices = { desktop: 0, android: 0, iphone: 0 };
      const device = detectDevice();
      a.devices[device] = (a.devices[device] || 0) + 1;

      if (typeof a.totalDownloads === 'undefined') a.totalDownloads = 0;

      localStorage.setItem(ANALYTICS_KEY, JSON.stringify(a));
    } catch(e) {}
  }

  // ══════════════════════════════════════════════════════════
  // DOWNLOAD TRACKING
  // ══════════════════════════════════════════════════════════

  window.trackDownload = function(id) {
    try {
      // Per-image count
      const key   = 'pv_dl_' + id;
      const count = parseInt(localStorage.getItem(key) || '0') + 1;
      localStorage.setItem(key, count);

      // Total downloads in analytics
      let a = JSON.parse(localStorage.getItem(ANALYTICS_KEY) || '{}');
      a.totalDownloads = (a.totalDownloads || 0) + 1;
      localStorage.setItem(ANALYTICS_KEY, JSON.stringify(a));

      // Update displayed count on card & lightbox
      const countEl = document.getElementById('dlcount-' + id);
      if (countEl) countEl.textContent = count;
    } catch(e) {}
  };

  function getDownloadCount(id) {
    try { return parseInt(localStorage.getItem('pv_dl_' + id) || '0'); } catch(e) { return 0; }
  }

  // ══════════════════════════════════════════════════════════
  // SECURITY SYSTEM (PREVENT INSPECT ELEMENT)
  // ══════════════════════════════════════════════════════════

  function initSecurityFeatures() {
    // Disable right-click context menu
    document.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      showMiniToast('Right-click is disabled for security reasons.', 'error');
    });

    // Disable shortcuts for Developer Tools / Inspect / View Source
    document.addEventListener('keydown', function (e) {
      // 1. F12 key
      if (e.key === 'F12' || e.keyCode === 123) {
        e.preventDefault();
        showMiniToast('Developer shortcuts are disabled for security reasons.', 'error');
        return false;
      }

      const isCmdOrCtrl = e.ctrlKey || e.metaKey;
      const isShift = e.shiftKey;
      const isAlt = e.altKey;

      // 2. Ctrl+Shift+I / Cmd+Opt+I (Inspect Element)
      if (isCmdOrCtrl && isShift && (e.key === 'I' || e.key === 'i' || e.keyCode === 73)) {
        e.preventDefault();
        showMiniToast('Developer shortcuts are disabled for security reasons.', 'error');
        return false;
      }

      // 3. Ctrl+Shift+J / Cmd+Opt+J (Console)
      if (isCmdOrCtrl && isShift && (e.key === 'J' || e.key === 'j' || e.keyCode === 74)) {
        e.preventDefault();
        showMiniToast('Developer shortcuts are disabled for security reasons.', 'error');
        return false;
      }

      // 4. Ctrl+Shift+C / Cmd+Opt+C (Element Selector)
      if (isCmdOrCtrl && isShift && (e.key === 'C' || e.key === 'c' || e.keyCode === 67)) {
        e.preventDefault();
        showMiniToast('Developer shortcuts are disabled for security reasons.', 'error');
        return false;
      }

      // 5. Ctrl+U / Cmd+Opt+U (View Source)
      if (isCmdOrCtrl && (e.key === 'U' || e.key === 'u' || e.keyCode === 85)) {
        e.preventDefault();
        showMiniToast('View Source is disabled for security reasons.', 'error');
        return false;
      }

      // 6. Cmd+Opt+I on macOS (sometimes just cmd+alt+i without shift)
      if (isCmdOrCtrl && isAlt && (e.key === 'I' || e.key === 'i' || e.keyCode === 73)) {
        e.preventDefault();
        showMiniToast('Developer shortcuts are disabled for security reasons.', 'error');
        return false;
      }
    });
  }

  // ══════════════════════════════════════════════════════════
  // INIT
  // ══════════════════════════════════════════════════════════

  async function init() {
    // Theme
    initTheme();
    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

    // Analytics
    trackPageVisit();

    // Security Features
    initSecurityFeatures();

    try {
      const stored = localStorage.getItem('pixelvault_data');
      let data;

      if (stored) {
        data = JSON.parse(stored);
      } else {
        const res = await fetch('data.json?v=' + Date.now());
        data = await res.json();
        localStorage.setItem('pixelvault_data', JSON.stringify(data));
      }

      siteConfig    = data.site       || {};
      allCategories = data.categories || [];
      allImages     = data.images     || [];

      applySiteConfig();
      buildFilterPills();
      renderGallery();
      updateStats();
      initShareModalListeners();

      // Check for shared image deep link
      const params = new URLSearchParams(window.location.search);
      const sharedImgId = parseInt(params.get('img'));
      if (sharedImgId) {
        const sharedImg = allImages.find(i => i.id === sharedImgId);
        if (sharedImg) {
          setTimeout(() => openLightbox(sharedImg), 500);
        }
      }
    } catch (err) {
      console.error('PixelVault: Failed to load data.json', err);
      galleryGrid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text-secondary);">
          <div style="font-size:3rem;margin-bottom:12px;">⚠️</div>
          <div>Could not load images. Make sure data.json exists.</div>
        </div>`;
    }
  }

  // ── Apply Site Config ──────────────────────────────────────
  function applySiteConfig() {
    const name    = siteConfig.name    || 'PixelVault';
    const tagline = siteConfig.tagline || 'Premium AI & Anime Digital Downloads';
    document.title = `${name} — ${tagline}`;
    el('siteName')     && (el('siteName').textContent     = name);
    el('heroTagline')  && (el('heroTagline').textContent  = siteConfig.description || tagline);
    el('footerBrand')  && (el('footerBrand').textContent  = name);
    el('footerTagline')&& (el('footerTagline').textContent= tagline);
  }

  // ── Filter Pills ───────────────────────────────────────────
  function buildFilterPills() {
    filterPills.querySelectorAll('.filter-pill:not([data-cat="All"])').forEach(p => p.remove());

    const catIcons = { AI: '🤖', Anime: '🌸' };
    allCategories.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = 'filter-pill';
      btn.dataset.cat = cat;
      btn.id = `pill-${cat.replace(/\s+/g,'-')}`;
      btn.textContent = (catIcons[cat] || '🎨') + ' ' + cat;
      btn.addEventListener('click', () => setCategory(cat));
      filterPills.appendChild(btn);
    });
    const allPill = filterPills.querySelector('[data-cat="All"]');
    if (allPill) allPill.addEventListener('click', () => setCategory('All'));
  }

  function setCategory(cat) {
    activeCategory = cat;
    currentPage = 1;
    filterPills.querySelectorAll('.filter-pill').forEach(p => {
      p.classList.toggle('active', p.dataset.cat === cat);
    });
    renderGallery();
  }

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    currentPage = 1;
    renderGallery();
  });

  // ── Filter + Render ────────────────────────────────────────
  function getFilteredImages() {
    return allImages.filter(img => {
      const matchCat    = activeCategory === 'All' || img.category === activeCategory;
      const matchSearch = !searchQuery
        || img.title.toLowerCase().includes(searchQuery)
        || (img.description || '').toLowerCase().includes(searchQuery)
        || (img.category    || '').toLowerCase().includes(searchQuery);
      return matchCat && matchSearch;
    });
  }

  function renderGallery() {
    const filtered = getFilteredImages();
    galleryGrid.innerHTML = '';
    galleryCount.textContent = filtered.length + ' image' + (filtered.length !== 1 ? 's' : '');

    if (filtered.length === 0) {
      emptyState.style.display = 'block';
      const pagEl = document.getElementById('pagination');
      if (pagEl) pagEl.style.display = 'none';
      return;
    }
    emptyState.style.display = 'none';

    const sorted = [...filtered].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

    const totalPages = Math.ceil(sorted.length / itemsPerPage);
    if (currentPage > totalPages) currentPage = totalPages || 1;

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageImages = sorted.slice(startIndex, endIndex);

    pageImages.forEach((img, idx) => galleryGrid.appendChild(buildCard(img, idx)));

    renderPagination(totalPages);
  }

  // ── Render Pagination ──────────────────────────────────────
  function renderPagination(totalPages) {
    const pagContainer = document.getElementById('pagination');
    if (!pagContainer) return;

    if (totalPages <= 1) {
      pagContainer.style.display = 'none';
      return;
    }
    pagContainer.style.display = 'flex';
    pagContainer.innerHTML = '';

    // Prev Button
    const prevBtn = document.createElement('button');
    prevBtn.className = 'page-btn' + (currentPage === 1 ? ' disabled' : '');
    prevBtn.innerHTML = '‹';
    prevBtn.disabled = currentPage === 1;
    prevBtn.addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage--;
        renderGallery();
        document.querySelector('.gallery-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    pagContainer.appendChild(prevBtn);

    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
      const pageBtn = document.createElement('button');
      pageBtn.className = 'page-btn' + (i === currentPage ? ' active' : '');
      pageBtn.textContent = i;
      pageBtn.addEventListener('click', () => {
        if (currentPage !== i) {
          currentPage = i;
          renderGallery();
          document.querySelector('.gallery-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
      pagContainer.appendChild(pageBtn);
    }

    // Next Button
    const nextBtn = document.createElement('button');
    nextBtn.className = 'page-btn' + (currentPage === totalPages ? ' disabled' : '');
    nextBtn.innerHTML = '›';
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.addEventListener('click', () => {
      if (currentPage < totalPages) {
        currentPage++;
        renderGallery();
        document.querySelector('.gallery-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    pagContainer.appendChild(nextBtn);
  }

  // ── Build Card ─────────────────────────────────────────────
  function buildCard(img, idx) {
    const card = document.createElement('div');
    card.className = 'image-card';
    card.style.animationDelay = (idx * 0.07) + 's';

    const catClass = getCatClass(img.category);
    const dateStr  = img.dateAdded ? formatDate(img.dateAdded) : '';
    const dlCount  = getDownloadCount(img.id);
    const favCount = getFavoriteCount(img.id);
    const shareCount = getShareCount(img.id);
    const isFav    = isMyFavorite(img.id);

    card.innerHTML = `
      <div class="card-image-wrapper">
        <img
          class="card-image"
          src="${escHtml(img.thumbnail||'')}"
          alt="${escHtml(img.title)}"
          loading="lazy"
          onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22300%22><rect fill=%22%23161933%22 width=%22100%25%22 height=%22100%25%22/><text fill=%22%23475569%22 font-size=%2240%22 x=%2250%25%22 y=%2255%25%22 text-anchor=%22middle%22>🖼️</text></svg>'"
        />
        <div class="card-overlay">
          <button class="card-preview-btn" data-id="${img.id}" aria-label="Preview">🔍 Preview</button>
        </div>
        ${img.featured ? '<div class="card-featured-badge">⭐ Featured</div>' : ''}
      </div>
      <div class="card-body">
        <div class="card-meta">
          <span class="card-category ${catClass}">${escHtml(img.category||'General')}</span>
          <span class="card-date">${dateStr}</span>
        </div>
        <div class="card-title">${escHtml(img.title)}</div>
        <div class="card-desc">${escHtml(img.description||'')}</div>
        
        <div class="card-stats-row">
          <div class="download-badge" style="margin: 0;">
            📥 <span class="download-badge-count" id="dlcount-${img.id}">${dlCount}</span>
            <span class="download-badge-text">${dlCount === 1 ? 'download' : 'downloads'}</span>
          </div>
          
          <div class="card-utility-actions">
            <button class="card-utility-btn fav-btn ${isFav ? 'active' : ''}" id="fav-btn-${img.id}" onclick="toggleFavorite(${img.id}, event)" title="Favorite">
              <span class="fav-icon" style="display:flex; align-items:center;">${isFav ? getHeartFilledSVG() : getHeartOutlineSVG()}</span>
              <span class="fav-count">${favCount}</span>
            </button>
            
            <button class="card-utility-btn share-btn" id="share-btn-${img.id}" onclick="openShareModal(${img.id}, event)" title="Share">
              <span class="share-icon" style="display:flex; align-items:center;">${getShareSVG()}</span>
              <span class="share-count" id="sharecount-${img.id}">${shareCount}</span>
            </button>
          </div>
        </div>

        <a
          href="${escHtml(img.downloadLink||'#')}"
          target="_blank"
          rel="noopener noreferrer"
          class="download-btn"
          id="download-${img.id}"
          aria-label="Download ${escHtml(img.title)}"
          onclick="trackDownload(${img.id})"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Download Free
        </a>
      </div>`;

    card.querySelector('.card-preview-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      openLightbox(img);
    });
    return card;
  }

  // ── Lightbox ───────────────────────────────────────────────
  function openLightbox(img) {
    currentLightboxImgId = img.id;
    lightboxImage.src           = img.thumbnail || '';
    lightboxImage.alt           = img.title;
    lightboxTitle.textContent   = img.title;
    lightboxDesc.textContent    = img.description || '';
    lightboxDl.href             = img.downloadLink || '#';
    lightboxDl.onclick          = () => trackDownload(img.id);
    lightboxCat.textContent     = img.category || '';
    lightboxCat.className       = 'card-category ' + getCatClass(img.category);

    // Update Favorites & Shares inside Lightbox
    const isFav = isMyFavorite(img.id);
    const favCount = getFavoriteCount(img.id);
    const shareCount = getShareCount(img.id);

    const lbFavBtn = document.getElementById('lightboxFavBtn');
    if (lbFavBtn) {
      lbFavBtn.classList.toggle('active', isFav);
      lbFavBtn.querySelector('.fav-icon').innerHTML = isFav ? getHeartFilledSVG() : getHeartOutlineSVG();
      lbFavBtn.querySelector('.fav-count').textContent = favCount;
      lbFavBtn.onclick = (e) => toggleFavorite(img.id, e);
    }

    const lbShareBtn = document.getElementById('lightboxShareBtn');
    if (lbShareBtn) {
      lbShareBtn.querySelector('.share-icon').innerHTML = getShareSVG();
      const lbShareCount = document.getElementById('lbShareCount');
      if (lbShareCount) lbShareCount.textContent = shareCount;
      lbShareBtn.onclick = (e) => openShareModal(img.id, e);
    }

    lightboxOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    lightboxOpen = true;
  }

  function closeLightbox() {
    lightboxOverlay.classList.remove('active');
    document.body.style.overflow = '';
    lightboxOpen = false;
    currentLightboxImgId = null;
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxOverlay.addEventListener('click', e => { if (e.target === lightboxOverlay) closeLightbox(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && lightboxOpen) closeLightbox(); });

  // ── Stats ──────────────────────────────────────────────────
  function updateStats() {
    const total    = allImages.length;
    const aiCount  = allImages.filter(i => i.category === 'AI').length;
    const animeCount = allImages.filter(i => i.category === 'Anime').length;
    animateCount('statTotal', total);
    animateCount('statAI',    aiCount);
    animateCount('statAnime', animeCount);
  }

  function animateCount(id, target) {
    const el2 = el(id);
    if (!el2) return;
    let cur = 0;
    const step  = Math.max(1, Math.ceil(target / 30));
    const timer = setInterval(() => {
      cur = Math.min(cur + step, target);
      el2.textContent = cur;
      if (cur >= target) clearInterval(timer);
    }, 40);
  }

  // ── Icons ──────────────────────────────────────────────────
  function getHeartOutlineSVG() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`;
  }

  function getHeartFilledSVG() {
    return `<svg viewBox="0 0 24 24" fill="currentColor" style="width:14px;height:14px;"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"></path></svg>`;
  }

  // ── Sharing and Favorites Operations ───────────────────────
  window.toggleFavorite = function(id, e) {
    if (e) e.stopPropagation();
    try {
      const myFavKey = 'pv_my_fav_' + id;
      const favCountKey = 'pv_fav_count_' + id;
      
      const isFav = localStorage.getItem(myFavKey) === 'true';
      let count = parseInt(localStorage.getItem(favCountKey) || '0');
      
      if (isFav) {
        localStorage.setItem(myFavKey, 'false');
        count = Math.max(0, count - 1);
        localStorage.setItem(favCountKey, count);
        showMiniToast('Removed from favorites', 'info');
      } else {
        localStorage.setItem(myFavKey, 'true');
        count = count + 1;
        localStorage.setItem(favCountKey, count);
        showMiniToast('Added to favorites! ❤️', 'success');
      }
      
      let a = JSON.parse(localStorage.getItem(ANALYTICS_KEY) || '{}');
      a.totalFavorites = (a.totalFavorites || 0) + (isFav ? -1 : 1);
      if (a.totalFavorites < 0) a.totalFavorites = 0;
      localStorage.setItem(ANALYTICS_KEY, JSON.stringify(a));
      
      updateFavoriteUI(id, !isFav, count);
    } catch(e) {}
  };

  function isMyFavorite(id) {
    try { return localStorage.getItem('pv_my_fav_' + id) === 'true'; } catch(e) { return false; }
  }

  function getFavoriteCount(id) {
    try { return parseInt(localStorage.getItem('pv_fav_count_' + id) || '0'); } catch(e) { return 0; }
  }

  function getShareCount(id) {
    try { return parseInt(localStorage.getItem('pv_share_' + id) || '0'); } catch(e) { return 0; }
  }

  window.trackShare = function(id, platform) {
    try {
      const key = 'pv_share_' + id;
      const count = parseInt(localStorage.getItem(key) || '0') + 1;
      localStorage.setItem(key, count);

      let a = JSON.parse(localStorage.getItem(ANALYTICS_KEY) || '{}');
      a.totalShares = (a.totalShares || 0) + 1;
      localStorage.setItem(ANALYTICS_KEY, JSON.stringify(a));

      const countEl = document.getElementById('sharecount-' + id);
      if (countEl) countEl.textContent = count;
      const lbCountEl = document.getElementById('lbShareCount');
      if (lbCountEl && lightboxOpen && currentLightboxImgId === id) lbCountEl.textContent = count;
    } catch(e) {}
  };

  function updateFavoriteUI(id, isFav, count) {
    const btn = document.getElementById('fav-btn-' + id);
    if (btn) {
      btn.classList.toggle('active', isFav);
      btn.querySelector('.fav-icon').innerHTML = isFav ? getHeartFilledSVG() : getHeartOutlineSVG();
      const countEl = btn.querySelector('.fav-count');
      if (countEl) countEl.textContent = count;
    }
    const lbBtn = document.getElementById('lightboxFavBtn');
    if (lbBtn && currentLightboxImgId === id) {
      lbBtn.classList.toggle('active', isFav);
      lbBtn.querySelector('.fav-icon').innerHTML = isFav ? getHeartFilledSVG() : getHeartOutlineSVG();
      const lbCountEl = lbBtn.querySelector('.fav-count');
      if (lbCountEl) lbCountEl.textContent = count;
    }
  }

  window.openShareModal = function(id, e) {
    if (e) e.stopPropagation();
    currentShareImgId = id;
    const img = allImages.find(i => i.id === id);
    if (!img) return;

    const shareTitle = document.getElementById('shareArtTitle');
    const sharePreview = document.getElementById('sharePreview');
    const shareInputLink = document.getElementById('shareInputLink');
    const shareOverlay = document.getElementById('shareOverlay');

    if (shareTitle) shareTitle.textContent = img.title;
    if (sharePreview) sharePreview.src = img.thumbnail || '';
    
    const shareLink = window.location.origin + window.location.pathname + '?img=' + id;
    if (shareInputLink) shareInputLink.value = shareLink;

    if (shareOverlay) {
      shareOverlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  };

  function closeShareModal() {
    const shareOverlay = document.getElementById('shareOverlay');
    if (shareOverlay) {
      shareOverlay.classList.remove('active');
      if (!lightboxOpen) {
        document.body.style.overflow = '';
      }
    }
  }

  function initShareModalListeners() {
    const shareOverlay = document.getElementById('shareOverlay');
    const shareClose = document.getElementById('shareClose');
    const shareCopyBtn = document.getElementById('shareCopyBtn');
    const shareInputLink = document.getElementById('shareInputLink');
    
    if (shareClose) shareClose.addEventListener('click', closeShareModal);
    if (shareOverlay) {
      shareOverlay.addEventListener('click', e => {
        if (e.target === shareOverlay) closeShareModal();
      });
    }

    if (shareCopyBtn) {
      shareCopyBtn.addEventListener('click', () => {
        if (shareInputLink) {
          shareInputLink.select();
          navigator.clipboard.writeText(shareInputLink.value)
            .then(() => {
              shareCopyBtn.textContent = 'Copied!';
              shareCopyBtn.style.background = '#10b981';
              shareCopyBtn.style.borderColor = '#10b981';
              setTimeout(() => {
                shareCopyBtn.textContent = 'Copy';
                shareCopyBtn.style.background = '';
                shareCopyBtn.style.borderColor = '';
              }, 2000);
              trackShare(currentShareImgId, 'copy');
            })
            .catch(() => {
              showMiniToast('Failed to copy', 'error');
            });
        }
      });
    }

    const shareTwitter = document.getElementById('shareTwitter');
    if (shareTwitter) {
      shareTwitter.addEventListener('click', () => {
        const url = encodeURIComponent(document.getElementById('shareInputLink').value);
        const text = encodeURIComponent(`Check out this amazing artwork on PixelVault! 🎨✨`);
        window.open(`https://twitter.com/intent/tweet?url=${url}&text=${text}`, '_blank');
        trackShare(currentShareImgId, 'twitter');
      });
    }

    const shareFacebook = document.getElementById('shareFacebook');
    if (shareFacebook) {
      shareFacebook.addEventListener('click', () => {
        const url = encodeURIComponent(document.getElementById('shareInputLink').value);
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
        trackShare(currentShareImgId, 'facebook');
      });
    }

    const shareWhatsapp = document.getElementById('shareWhatsapp');
    if (shareWhatsapp) {
      shareWhatsapp.addEventListener('click', () => {
        const url = encodeURIComponent(document.getElementById('shareInputLink').value);
        const text = encodeURIComponent(`Check out this amazing artwork on PixelVault! 🎨✨ ` + document.getElementById('shareInputLink').value);
        window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
        trackShare(currentShareImgId, 'whatsapp');
      });
    }
  }

  let toastTimer;
  function showMiniToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className   = `toast ${type} active`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('active'), 3000);
  }

  function getShareSVG() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>`;
  }

  // ── Helpers ────────────────────────────────────────────────
  function el(id) { return document.getElementById(id); }

  function escHtml(str) {
    return String(str)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function getCatClass(cat) {
    if (!cat) return 'cat-default';
    const c = cat.toLowerCase();
    if (c === 'ai')    return 'cat-ai';
    if (c === 'anime') return 'cat-anime';
    return 'cat-default';
  }

  function formatDate(d) {
    try { return new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}); }
    catch { return d; }
  }

  // ── Navbar Scroll ──────────────────────────────────────────
  window.addEventListener('scroll', () => {
    const nb = document.getElementById('navbar');
    if (nb) nb.classList.toggle('scrolled', window.scrollY > 40);
  });

  // ── Boot ───────────────────────────────────────────────────
  init();

})();
