/* ============================================================
   owner.js — PixelVault Owner Panel (v2)
   New: Dark/Light theme, Analytics dashboard, Download counts
   Default password: admin123
   ============================================================ */

(function () {
  'use strict';

  // ── Constants ──────────────────────────────────────────────
  const STORAGE_KEY   = 'pixelvault_data';
  const PWD_KEY       = 'pixelvault_pwd_hash';
  const SESSION_KEY   = 'pixelvault_session';
  const ANALYTICS_KEY = 'pv_analytics';
  const DEFAULT_PWD   = 'admin123';

  // ── State ──────────────────────────────────────────────────
  let data = {
    site: { name: 'PixelVault', tagline: 'Premium AI & Anime Digital Downloads', description: '' },
    categories: ['AI', 'Anime'],
    images: []
  };
  let editingId          = null;
  let pendingDeleteId    = null;
  let selectedFileDataUrl = null;

  // ── DOM Helper ─────────────────────────────────────────────
  const $ = id => document.getElementById(id);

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
    const btn = $('themeToggle');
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
  // CRYPTO + DATA
  // ══════════════════════════════════════════════════════════

  async function sha256(str) {
    const buf  = new TextEncoder().encode(str);
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2,'0')).join('');
  }

  async function loadData() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) { try { data = JSON.parse(stored); return; } catch(e) {} }
    try {
      const res = await fetch('data.json?v=' + Date.now());
      data = await res.json();
      saveData();
    } catch(e) { console.warn('Could not load data.json'); }
  }

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data, null, 2));
  }

  async function getStoredHash() {
    let hash = localStorage.getItem(PWD_KEY);
    if (!hash) {
      hash = await sha256(DEFAULT_PWD);
      localStorage.setItem(PWD_KEY, hash);
    }
    return hash;
  }

  // ══════════════════════════════════════════════════════════
  // AUTH
  // ══════════════════════════════════════════════════════════

  async function checkSession() {
    if (sessionStorage.getItem(SESSION_KEY) === 'authenticated') showDashboard();
  }

  function showDashboard() {
    $('loginScreen').style.display = 'none';
    $('ownerPage').style.display   = 'block';
    refreshAll();
  }

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const hash   = await sha256($('passwordInput').value);
    const stored = await getStoredHash();
    if (hash === stored) {
      sessionStorage.setItem(SESSION_KEY, 'authenticated');
      $('loginError').style.display = 'none';
      showDashboard();
    } else {
      $('loginError').style.display = 'block';
      $('passwordInput').value = '';
      $('passwordInput').focus();
    }
  });

  $('logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    location.reload();
  });

  // ── Refresh All ────────────────────────────────────────────
  function refreshAll() {
    applySiteConfig();
    updateStats();
    renderAnalytics();
    renderManageTable();
    renderCategoryTags();
    populateCategorySelect();
  }

  // ── Apply Config ───────────────────────────────────────────
  function applySiteConfig() {
    const name    = data.site?.name    || 'PixelVault';
    const tagline = data.site?.tagline || 'Premium AI & Anime Digital Downloads';
    $('ownerSiteName')   && ($('ownerSiteName').textContent   = name);
    $('settingSiteName') && ($('settingSiteName').value        = name);
    $('settingTagline')  && ($('settingTagline').value         = tagline);
    document.title = `${name} — Owner Panel`;
  }

  // ── Stats Row ──────────────────────────────────────────────
  function updateStats() {
    const images = data.images || [];
    $('sTotalImages').textContent = images.length;
    $('sAIImages').textContent    = images.filter(i => i.category === 'AI').length;
    $('sAnimeImages').textContent = images.filter(i => i.category === 'Anime').length;
    $('sCatCount').textContent    = (data.categories || []).length;
  }

  // ══════════════════════════════════════════════════════════
  // ANALYTICS DASHBOARD
  // ══════════════════════════════════════════════════════════

  function renderAnalytics() {
    try {
      const a    = JSON.parse(localStorage.getItem(ANALYTICS_KEY) || '{}');
      const today = new Date().toISOString().slice(0, 10);

      // Top stats
      $('aTotal')     && ($('aTotal').textContent     = (a.totalVisits || 0).toLocaleString());
      $('aToday')     && ($('aToday').textContent     = (a.todayVisits?.date === today ? a.todayVisits.count : 0).toLocaleString());

      // Total downloads from per-image keys (cross-check)
      const dlTotal = (data.images || []).reduce((sum, img) => {
        return sum + (parseInt(localStorage.getItem('pv_dl_' + img.id) || '0'));
      }, 0);
      $('aDownloads') && ($('aDownloads').textContent = dlTotal.toLocaleString());

      // Total favorites from per-image keys (cross-check)
      const favTotal = (data.images || []).reduce((sum, img) => {
        return sum + (parseInt(localStorage.getItem('pv_fav_count_' + img.id) || '0'));
      }, 0);
      $('aFavorites') && ($('aFavorites').textContent = favTotal.toLocaleString());

      // Total shares from per-image keys (cross-check)
      const shareTotal = (data.images || []).reduce((sum, img) => {
        return sum + (parseInt(localStorage.getItem('pv_share_' + img.id) || '0'));
      }, 0);
      $('aShares') && ($('aShares').textContent = shareTotal.toLocaleString());

      // Device bars
      const deviceBars = $('deviceBars');
      if (!deviceBars) return;

      const devices = a.devices || { desktop: 0, android: 0, iphone: 0 };
      const totalDevices = Math.max(1,
        (devices.desktop || 0) + (devices.android || 0) + (devices.iphone || 0)
      );

      const deviceData = [
        { icon: '🖥️', label: 'Windows / Mac',  key: 'desktop', color: 'linear-gradient(90deg,#7c3aed,#a855f7)' },
        { icon: '🤖', label: 'Android Mobile', key: 'android', color: 'linear-gradient(90deg,#16a34a,#22c55e)' },
        { icon: '📱', label: 'iPhone',          key: 'iphone',  color: 'linear-gradient(90deg,#b45309,#f59e0b)' },
      ];

      let cumulativePct = 0;
      const pieStops = [];
      const legendHtml = [];

      deviceData.forEach(d => {
        const count = devices[d.key] || 0;
        let pct   = Math.round((count / totalDevices) * 100);
        
        // Handle rounding errors to ensure pie is full
        if (d.key === 'iphone' && cumulativePct + pct !== 100 && totalDevices > 0) {
          pct = 100 - cumulativePct;
        }

        const start = cumulativePct;
        cumulativePct += pct;
        const end = cumulativePct;
        
        const rawColor = d.key === 'desktop' ? '#06b6d4' : (d.key === 'android' ? '#10b981' : '#7c3aed');
        pieStops.push(`${rawColor} ${start}% ${end}%`);

        legendHtml.push(`
          <div class="legend-item">
            <div class="legend-color" style="background:${rawColor};"></div>
            <span class="legend-label">${d.icon} ${d.label}</span>
            <span class="legend-value">${count.toLocaleString()} <span style="font-size:0.75rem;color:var(--text-muted);font-weight:400;">(${pct}%)</span></span>
          </div>
        `);
      });

      deviceBars.innerHTML = `
        <div class="pie-chart-container">
          <div class="pie-chart" style="background: conic-gradient(${pieStops.join(', ')});"></div>
        </div>
        <div class="pie-legend">
          ${legendHtml.join('')}
        </div>
      `;

    } catch(e) { console.warn('Analytics render error', e); }
  }

  // Reset analytics
  $('resetAnalyticsBtn') && $('resetAnalyticsBtn').addEventListener('click', () => {
    if (!confirm('Reset all visitor analytics? This cannot be undone.')) return;
    localStorage.removeItem(ANALYTICS_KEY);
    renderAnalytics();
    showToast('📊 Analytics reset.', 'success');
  });

  // ── Download Count Helper ──────────────────────────────────
  function getDownloadCount(id) {
    try { return parseInt(localStorage.getItem('pv_dl_' + id) || '0'); } catch(e) { return 0; }
  }

  function getFavoriteCount(id) {
    try { return parseInt(localStorage.getItem('pv_fav_count_' + id) || '0'); } catch(e) { return 0; }
  }

  function getShareCount(id) {
    try { return parseInt(localStorage.getItem('pv_share_' + id) || '0'); } catch(e) { return 0; }
  }

  // ── Category Select ────────────────────────────────────────
  function populateCategorySelect() {
    const sel     = $('imgCategory');
    const current = sel.value;
    sel.innerHTML = (data.categories || []).map(c =>
      `<option value="${esc(c)}" ${c === current ? 'selected' : ''}>${esc(c)}</option>`
    ).join('');
  }

  // ── Category Tags ──────────────────────────────────────────
  function renderCategoryTags() {
    const container = $('catTagsContainer');
    container.innerHTML = (data.categories || []).map(cat => `
      <div class="cat-tag">
        <span>${esc(cat)}</span>
        <span class="cat-tag-del" data-cat="${esc(cat)}" title="Delete">✕</span>
      </div>`).join('') || '<span style="color:var(--text-secondary);font-size:0.85rem;">No categories yet.</span>';

    container.querySelectorAll('.cat-tag-del').forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.cat;
        if (data.images.some(i => i.category === cat)) {
          showToast(`Cannot delete "${cat}" — images still use it.`, 'error'); return;
        }
        data.categories = data.categories.filter(c => c !== cat);
        saveData(); renderCategoryTags(); populateCategorySelect(); updateStats();
        showToast(`Category "${cat}" deleted.`, 'success');
      });
    });
  }

  $('addCatBtn').addEventListener('click', () => {
    const val = $('newCatInput').value.trim();
    if (!val) return;
    if (data.categories.includes(val)) { showToast('Category already exists.', 'error'); return; }
    data.categories.push(val);
    saveData(); renderCategoryTags(); populateCategorySelect(); updateStats();
    $('newCatInput').value = '';
    showToast(`Category "${val}" added!`, 'success');
  });

  $('newCatInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); $('addCatBtn').click(); }
  });

  // ══════════════════════════════════════════════════════════
  // FILE BROWSE
  // ══════════════════════════════════════════════════════════

  $('browseBtn').addEventListener('click', () => {
    $('imgFilePicker').value = '';
    $('imgFilePicker').click();
  });

  $('imgFilePicker').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error'); return;
    }
    $('fileNameDisplay').textContent = file.name;
    $('fileNameDisplay').style.color = 'var(--text-primary)';
    $('clearFileBtn').style.display  = 'flex';

    const reader = new FileReader();
    reader.onload = (ev) => {
      selectedFileDataUrl = ev.target.result;
      $('previewImg').src           = selectedFileDataUrl;
      $('previewImg').style.display = 'block';
      $('previewPlaceholder').style.display = 'none';
      $('imgUrl').value = '';
    };
    reader.readAsDataURL(file);
  });

  $('clearFileBtn').addEventListener('click', () => {
    clearFilePicker();
    showToast('File cleared.', 'success');
  });

  function clearFilePicker() {
    selectedFileDataUrl = null;
    $('imgFilePicker').value         = '';
    $('fileNameDisplay').textContent = 'No file chosen';
    $('fileNameDisplay').style.color = 'var(--text-muted)';
    $('clearFileBtn').style.display  = 'none';
    if (!$('imgUrl').value.trim()) {
      $('previewImg').style.display        = 'none';
      $('previewPlaceholder').style.display = 'flex';
    }
  }

  // ── URL Preview ────────────────────────────────────────────
  $('imgUrl').addEventListener('input', debounce(() => {
    if (selectedFileDataUrl) return;
    const url = $('imgUrl').value.trim();
    if (url) {
      $('previewImg').src           = url;
      $('previewImg').style.display = 'block';
      $('previewPlaceholder').style.display = 'none';
      $('previewImg').onerror = () => {
        $('previewImg').style.display        = 'none';
        $('previewPlaceholder').style.display = 'flex';
      };
    } else {
      $('previewImg').style.display        = 'none';
      $('previewPlaceholder').style.display = 'flex';
    }
  }, 400));

  // ══════════════════════════════════════════════════════════
  // ADD / EDIT IMAGE FORM
  // ══════════════════════════════════════════════════════════

  $('addImageForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const thumbnail = selectedFileDataUrl || $('imgUrl').value.trim();
    const title     = $('imgTitle').value.trim();
    const category  = $('imgCategory').value;
    const desc      = $('imgDesc').value.trim();
    const link      = $('imgLink').value.trim();
    const featured  = $('imgFeatured').checked;

    if (!title || !category || !link) {
      showToast('Please fill in Title, Category, and Download Link.', 'error'); return;
    }

    if (editingId !== null) {
      const idx = data.images.findIndex(i => i.id === editingId);
      if (idx !== -1) {
        data.images[idx] = {
          ...data.images[idx],
          thumbnail: thumbnail || data.images[idx].thumbnail,
          title, category, description: desc, downloadLink: link, featured
        };
        showToast('✅ Image updated successfully!', 'success');
      }
      cancelEdit();
    } else {
      data.images.unshift({
        id: Date.now(), title, category, description: desc,
        thumbnail, downloadLink: link,
        dateAdded: new Date().toISOString().slice(0, 10), featured
      });
      showToast('✅ Image added successfully!', 'success');
      $('addImageForm').reset();
      clearFilePicker();
      $('previewImg').style.display        = 'none';
      $('previewPlaceholder').style.display = 'flex';
    }

    saveData();
    refreshAll();
  });

  // ══════════════════════════════════════════════════════════
  // MANAGE TABLE
  // ══════════════════════════════════════════════════════════

  function renderManageTable() {
    const tbody  = $('manageTableBody');
    const noMsg  = $('noImagesMsg');
    const dateFilter = $('manageDateFilter') ? $('manageDateFilter').value : '';
    let images = data.images || [];

    if (dateFilter) {
      images = images.filter(img => img.dateAdded === dateFilter);
    }

    $('manageCountLabel').textContent = images.length + ' image' + (images.length !== 1 ? 's' : '');

    if (images.length === 0) { tbody.innerHTML = ''; noMsg.style.display = 'block'; return; }
    noMsg.style.display = 'none';

    tbody.innerHTML = images.map(img => {
      const dlCount = getDownloadCount(img.id);
      const favCount = getFavoriteCount(img.id);
      const shareCount = getShareCount(img.id);
      return `
        <tr data-id="${img.id}">
          <td>
            <img class="td-thumb" src="${esc(img.thumbnail||'')}" alt="${esc(img.title)}"
              onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2260%22 height=%2245%22><rect fill=%22%23161933%22 width=%2260%22 height=%2245%22/><text fill=%22%23475569%22 font-size=%2218%22 x=%2230%22 y=%2228%22 text-anchor=%22middle%22>🖼️</text></svg>'" />
          </td>
          <td class="td-title">${esc(img.title)}${img.featured ? ' ⭐' : ''}</td>
          <td><span class="card-category ${getCatClass(img.category)}">${esc(img.category)}</span></td>
          <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            <a href="${esc(img.downloadLink)}" target="_blank" rel="noopener"
               style="color:var(--accent);text-decoration:none;font-size:0.78rem;"
               title="${esc(img.downloadLink)}">🔗 ${esc(truncate(img.downloadLink,28))}</a>
          </td>
          <td>${img.dateAdded || ''}</td>
          <td style="text-align:center;">
            <span style="font-family:'Outfit',sans-serif;font-size:1.1rem;font-weight:800;color:var(--accent);">${dlCount}</span>
            <div style="font-size:0.65rem;color:var(--text-secondary);margin-top:1px;">downloads</div>
          </td>
          <td style="text-align:center;">
            <span style="font-family:'Outfit',sans-serif;font-size:1.1rem;font-weight:800;color:#f43f5e;">${favCount}</span>
            <div style="font-size:0.65rem;color:var(--text-secondary);margin-top:1px;">favorites</div>
          </td>
          <td style="text-align:center;">
            <span style="font-family:'Outfit',sans-serif;font-size:1.1rem;font-weight:800;color:#06b6d4;">${shareCount}</span>
            <div style="font-size:0.65rem;color:var(--text-secondary);margin-top:1px;">shares</div>
          </td>
          <td>
            <div class="td-actions">
              <button class="btn-edit" data-action="edit" data-id="${img.id}">✏️ Edit</button>
              <button class="btn-danger" data-action="delete" data-id="${img.id}" data-title="${esc(img.title)}">🗑️ Del</button>
            </div>
          </td>
        </tr>`; 
    }).join('');

    tbody.querySelectorAll('[data-action="edit"]').forEach(btn =>
      btn.addEventListener('click', () => startEdit(parseInt(btn.dataset.id)))
    );
    tbody.querySelectorAll('[data-action="delete"]').forEach(btn =>
      btn.addEventListener('click', () => {
        pendingDeleteId = parseInt(btn.dataset.id);
        $('deleteModalTitle').textContent = btn.dataset.title;
        $('deleteModal').classList.add('active');
      })
    );
  }

  $('manageDateFilter') && $('manageDateFilter').addEventListener('change', renderManageTable);

  // ── Edit Mode ──────────────────────────────────────────────
  function startEdit(id) {
    const img = data.images.find(i => i.id === id);
    if (!img) return;
    editingId = id;
    $('imgUrl').value      = img.thumbnail?.startsWith('data:') ? '' : (img.thumbnail || '');
    $('imgTitle').value    = img.title       || '';
    $('imgDesc').value     = img.description || '';
    $('imgLink').value     = img.downloadLink|| '';
    $('imgFeatured').checked = !!img.featured;
    $('editId').value      = id;
    $('imgCategory').value = img.category    || '';

    if (img.thumbnail) {
      if (img.thumbnail.startsWith('data:')) selectedFileDataUrl = img.thumbnail;
      $('previewImg').src           = img.thumbnail;
      $('previewImg').style.display = 'block';
      $('previewPlaceholder').style.display = 'none';
      if (img.thumbnail.startsWith('data:')) {
        $('fileNameDisplay').textContent = '(embedded image)';
        $('fileNameDisplay').style.color = 'var(--text-primary)';
        $('clearFileBtn').style.display  = 'flex';
      }
    }

    $('addFormPanelTitle').textContent = '✏️ Edit Image';
    $('editingBadge').style.display    = 'block';
    $('submitBtn').textContent         = '💾 Save Changes';
    $('cancelEditBtn').style.display   = 'flex';
    $('addImageForm').closest('.panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function cancelEdit() {
    editingId = null;
    $('addImageForm').reset();
    clearFilePicker();
    $('previewImg').style.display        = 'none';
    $('previewPlaceholder').style.display = 'flex';
    $('addFormPanelTitle').textContent   = 'Add New Image';
    $('editingBadge').style.display      = 'none';
    $('submitBtn').textContent           = '➕ Add Image';
    $('cancelEditBtn').style.display     = 'none';
    $('editId').value = '';
  }

  $('cancelEditBtn').addEventListener('click', cancelEdit);

  // ── Delete Modal ───────────────────────────────────────────
  $('deleteCancel').addEventListener('click', () => {
    $('deleteModal').classList.remove('active'); pendingDeleteId = null;
  });
  $('deleteConfirm').addEventListener('click', () => {
    if (pendingDeleteId === null) return;
    data.images = data.images.filter(i => i.id !== pendingDeleteId);
    saveData(); refreshAll();
    $('deleteModal').classList.remove('active'); pendingDeleteId = null;
    showToast('🗑️ Image deleted.', 'success');
  });
  $('deleteModal').addEventListener('click', e => {
    if (e.target === $('deleteModal')) { $('deleteModal').classList.remove('active'); pendingDeleteId = null; }
  });

  // ── Site Settings ──────────────────────────────────────────
  $('saveSettingsBtn').addEventListener('click', () => {
    const name    = $('settingSiteName').value.trim();
    const tagline = $('settingTagline').value.trim();
    if (!name) { showToast('Site name cannot be empty.', 'error'); return; }
    data.site = { ...data.site, name, tagline };
    saveData(); applySiteConfig();
    showToast('✅ Settings saved!', 'success');
  });

  // ── Change Password ────────────────────────────────────────
  $('savePwdBtn').addEventListener('click', async () => {
    const p1 = $('newPwd1').value, p2 = $('newPwd2').value;
    if (!p1)      { showToast('Password cannot be empty.', 'error'); return; }
    if (p1 !== p2){ showToast('Passwords do not match.', 'error');   return; }
    if (p1.length < 6) { showToast('Min 6 characters required.', 'error'); return; }
    localStorage.setItem(PWD_KEY, await sha256(p1));
    $('newPwd1').value = ''; $('newPwd2').value = '';
    showToast('🔑 Password updated!', 'success');
  });

  // ── Export JSON ────────────────────────────────────────────
  $('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'data.json'; a.click();
    URL.revokeObjectURL(url);
    showToast('📥 data.json exported! Upload it to GitHub.', 'success');
  });

  // ── Toast ──────────────────────────────────────────────────
  let toastTimer;
  function showToast(msg, type = 'success') {
    const t = $('toast');
    t.textContent = msg;
    t.className   = `toast ${type} active`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('active'), 3500);
  }

  // ── Helpers ────────────────────────────────────────────────
  function esc(str) {
    return String(str||'')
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

  function truncate(str, max) {
    return str && str.length > max ? str.slice(0, max) + '…' : str;
  }

  function debounce(fn, delay) {
    let t;
    return function(...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), delay); };
  }

  // ── Boot ───────────────────────────────────────────────────
  async function boot() {
    initTheme();
    await loadData();
    await getStoredHash();
    checkSession();
    // Wire theme toggle (after DOM ready)
    const tBtn = $('themeToggle');
    if (tBtn) tBtn.addEventListener('click', toggleTheme);
  }

  boot();

})();
