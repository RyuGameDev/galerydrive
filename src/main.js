import './style.css';
import { createIcons, icons } from 'lucide';
import { DEMO_VIDEOS } from './demo-data.js';
import { GoogleDriveClient, formatBytes, formatDate } from './drive-api.js';

// Storage Keys & Constants
const STORAGE_5TB_BYTES = 5 * 1024 * 1024 * 1024 * 1024; // 5 Terabytes in bytes
const STORAGE_CONFIG_KEY = 'drivevault_config';
const STORAGE_FAVS_KEY = 'drivevault_favorites';

// Application State
const state = {
  config: {
    apiKey: '',
    folderId: '',
    vaultTitle: 'Ryu Vault Cinema',
    isDemoMode: true
  },
  videos: [],
  favorites: new Set(),
  activeCategory: 'Semua',
  searchQuery: '',
  sortBy: 'newest',
  viewMode: 'grid',
  currentVideo: null,
  playerQuality: 'max', // 'max' (Kualitas Tertinggi/Asli 4K/1080p) | 'drive' (Google Drive Player)
  mobileSidebarOpen: false,
  mobileSearchOpen: false,
  isLoading: false
};

// Hover / Hold Preview Controller State
let activePreview = {
  mediaEl: null,
  videoEl: null,
  timer: null,
  interval: null,
  step: 0
};

// Initialize State from Storage
function loadStoredState() {
  try {
    const savedConfig = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (savedConfig) {
      state.config = { ...state.config, ...JSON.parse(savedConfig) };
    }
    const savedFavs = localStorage.getItem(STORAGE_FAVS_KEY);
    if (savedFavs) {
      state.favorites = new Set(JSON.parse(savedFavs));
    }
  } catch (e) {
    console.error('Failed to load stored state:', e);
  }
}

function saveConfig() {
  localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(state.config));
}

function saveFavorites() {
  localStorage.setItem(STORAGE_FAVS_KEY, JSON.stringify([...state.favorites]));
}

// Generate Aesthetic Dynamic SVG Poster for missing/unsupported thumbnails
function generateFallbackPosterSvg(title, resolution, extension) {
  const cleanTitle = (title || 'Video Title').substring(0, 32);
  const resBadge = resolution || 'HD';
  const ext = (extension || 'VIDEO').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0a0c16"/>
        <stop offset="50%" stop-color="#141828"/>
        <stop offset="100%" stop-color="#08090f"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stop-color="#6366f1" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#g)"/>
    <rect width="1280" height="720" fill="url(#glow)"/>
    <circle cx="640" cy="310" r="75" fill="#1b1f35" stroke="#6366f1" stroke-width="3"/>
    <polygon points="625,275 680,310 625,345" fill="#818cf8"/>
    <text x="640" y="470" fill="#ffffff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-weight="700" font-size="42" text-anchor="middle">${cleanTitle}</text>
    <rect x="520" y="520" width="110" height="38" rx="8" fill="#080a14" stroke="#06b6d4" stroke-width="2"/>
    <text x="575" y="546" fill="#06b6d4" font-family="monospace" font-weight="700" font-size="20" text-anchor="middle">${resBadge}</text>
    <rect x="650" y="520" width="110" height="38" rx="8" fill="#080a14" stroke="#a855f7" stroke-width="2"/>
    <text x="705" y="546" fill="#c084fc" font-family="monospace" font-weight="700" font-size="20" text-anchor="middle">${ext}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Toast notification helper
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <i data-lucide="${type === 'success' ? 'check-circle' : type === 'error' ? 'alert-triangle' : 'info'}" style="width:18px;height:18px;"></i>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  createIcons({ icons, root: toast });

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Fetch videos based on configuration
async function syncVideos() {
  state.isLoading = true;

  if (state.config.isDemoMode || !state.config.apiKey || !state.config.folderId) {
    state.videos = [...DEMO_VIDEOS];
    state.isLoading = false;
    renderApp();
    return;
  }

  renderApp();

  try {
    const client = new GoogleDriveClient(state.config.apiKey, state.config.folderId);
    const driveVideos = await client.fetchVideos();
    if (driveVideos.length === 0) {
      showToast('Folder Google Drive terhubung, tetapi belum ada file video yang ditemukan.', 'info');
      state.videos = [];
    } else {
      state.videos = driveVideos;
      showToast(`Berhasil menyinkronkan ${driveVideos.length} video dari Google Drive!`, 'success');
    }
  } catch (err) {
    console.error('Sync failed:', err);
    showToast(`Gagal menyinkronkan: ${err.message}. Beralih ke demo.`, 'error');
    state.videos = [...DEMO_VIDEOS];
  } finally {
    state.isLoading = false;
    renderApp();
  }
}

// Filter and sort videos
function getFilteredVideos() {
  let list = [...state.videos];

  if (state.activeCategory === 'Favorit') {
    list = list.filter(v => state.favorites.has(v.id));
  } else if (state.activeCategory !== 'Semua') {
    list = list.filter(v => 
      v.category?.toLowerCase() === state.activeCategory.toLowerCase() ||
      v.tags?.some(t => t.toLowerCase() === state.activeCategory.toLowerCase())
    );
  }

  if (state.searchQuery.trim()) {
    const q = state.searchQuery.toLowerCase().trim();
    list = list.filter(v => 
      v.name?.toLowerCase().includes(q) ||
      v.title?.toLowerCase().includes(q) ||
      v.tags?.some(t => t.toLowerCase().includes(q))
    );
  }

  switch (state.sortBy) {
    case 'newest':
      list.sort((a, b) => new Date(b.createdTime) - new Date(a.createdTime));
      break;
    case 'oldest':
      list.sort((a, b) => new Date(a.createdTime) - new Date(b.createdTime));
      break;
    case 'size-desc':
      list.sort((a, b) => b.size - a.size);
      break;
    case 'size-asc':
      list.sort((a, b) => a.size - b.size);
      break;
    case 'name':
      list.sort((a, b) => a.title.localeCompare(b.title));
      break;
  }

  return list;
}

// Compute total storage metrics
function computeStorageMetrics() {
  const totalUsedBytes = state.videos.reduce((sum, v) => sum + (v.size || 0), 0);
  const usedFormatted = formatBytes(totalUsedBytes);
  const totalCapacityFormatted = '5.00 TB';
  const freeBytes = Math.max(0, STORAGE_5TB_BYTES - totalUsedBytes);
  const freeFormatted = formatBytes(freeBytes);
  const percentage = Math.min(100, (totalUsedBytes / STORAGE_5TB_BYTES) * 100).toFixed(2);

  return {
    totalUsedBytes,
    usedFormatted,
    totalCapacityFormatted,
    freeFormatted,
    percentage: Math.max(0.1, Number(percentage))
  };
}

// Extract distinct categories
function getCategories() {
  const set = new Set(['Semua', 'Favorit']);
  state.videos.forEach(v => {
    if (v.category && v.category !== 'Personal Vault') set.add(v.category);
    if (v.tags) {
      v.tags.forEach(t => {
        if (['Movies', 'Travel', 'Vlog', 'Animation', 'Documentary', 'Motorsport'].includes(t)) {
          set.add(t);
        }
      });
    }
  });
  return Array.from(set);
}

// Render Application UI
function renderApp() {
  const app = document.getElementById('app');
  if (!app) return;

  const storage = computeStorageMetrics();
  const filteredVideos = getFilteredVideos();
  const categories = getCategories();
  const isDemo = state.config.isDemoMode || !state.config.apiKey;

  app.innerHTML = `
    <div class="app-container">
      <!-- Navbar -->
      <header class="navbar">
        <div class="brand" id="btn-brand">
          <div class="brand-icon-wrap">
            <i data-lucide="film"></i>
          </div>
          <div class="brand-meta">
            <span class="brand-title">${escapeHtml(state.config.vaultTitle || 'DriveVault')}</span>
            <div class="brand-tag">
              <span class="status-dot"></span>
              <span>5TB STORAGE VAULT</span>
            </div>
          </div>
        </div>

        <!-- Search Bar (Desktop) -->
        <div class="nav-search-wrap">
          <i data-lucide="search" class="nav-search-icon"></i>
          <input 
            type="text" 
            id="search-input" 
            class="nav-search-input" 
            placeholder="Cari video berdasarkan judul atau tag..." 
            value="${escapeHtml(state.searchQuery)}"
          />
          <span class="nav-search-kbd">Ctrl K</span>
        </div>

        <!-- Actions -->
        <div class="nav-actions">
          <!-- Mobile Search Toggle Button -->
          <button class="nav-btn mobile-search-toggle" id="btn-mobile-search-toggle" title="Cari Video">
            <i data-lucide="search"></i>
          </button>

          <button class="nav-btn" id="btn-sync" title="Sinkronkan dengan Google Drive">
            <i data-lucide="refresh-cw" class="${state.isLoading ? 'lucide-spin' : ''}"></i>
            <span class="btn-text-desktop">${state.isLoading ? 'Memuat...' : 'Sync'}</span>
          </button>
          
          <button class="nav-btn primary" id="btn-open-settings" title="Pengaturan Google Drive">
            <i data-lucide="settings"></i>
            <span class="btn-text-desktop">Pengaturan Drive</span>
          </button>
        </div>
      </header>

      <!-- Mobile Expandable Search Bar -->
      <div class="mobile-search-bar ${state.mobileSearchOpen ? 'active' : ''}" id="mobile-search-bar">
        <i data-lucide="search" class="mobile-search-icon"></i>
        <input 
          type="text" 
          id="mobile-search-input" 
          class="mobile-search-input" 
          placeholder="Cari video di galeri 5TB..." 
          value="${escapeHtml(state.searchQuery)}"
        />
        <button class="mobile-search-close" id="btn-clear-mobile-search" title="Tutup">
          <i data-lucide="x"></i>
        </button>
      </div>

      <!-- Hero Banner / 5TB Storage Bar -->
      <section class="vault-hero">
        <!-- Compact Status Capsule for Mobile (Pure Video First) -->
        <div class="vault-mobile-status-capsule">
          <div class="status-capsule-left">
            <span class="status-dot"></span>
            <span><b>5TB Vault:</b> ${storage.usedFormatted} / ${storage.totalCapacityFormatted}</span>
          </div>
          <div class="status-capsule-right">
            <span class="capsule-free-badge">${storage.freeFormatted} Tersisa</span>
          </div>
          <div class="capsule-progress-line">
            <div class="capsule-progress-fill" style="width: ${storage.percentage}%;"></div>
          </div>
        </div>

        <!-- Full Desktop Banner Card -->
        <div class="vault-banner-card">
          <div class="vault-info-col">
            <div style="margin-bottom: 0.75rem;">
              <span class="source-badge ${isDemo ? 'demo' : ''}">
                <i data-lucide="${isDemo ? 'sparkles' : 'hard-drive'}" style="width:14px;height:14px;"></i>
                ${isDemo ? 'Mode Demo Aktif — Sambungkan 5TB Kamu' : 'Google Drive 5TB Terhubung'}
              </span>
            </div>
            <h1>${escapeHtml(state.config.vaultTitle || 'DriveVault Cinema')}</h1>
            <p class="vault-subtitle">
              Galeri video pribadi kecepatan tinggi yang terhubung langsung ke kuota Google Drive 5TB kamu.
              Hover atau klik tahan kartu video untuk memutar cuplikan highlight secara instan.
            </p>

            <div style="display:flex; gap: 1rem; align-items:center;">
              <div style="display:flex; align-items:center; gap:6px; font-size:0.85rem; color:var(--text-muted); font-family:var(--font-mono);">
                <i data-lucide="video" style="width:16px;height:16px; color:var(--accent-primary);"></i>
                <span>${state.videos.length} Video Total</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px; font-size:0.85rem; color:var(--text-muted); font-family:var(--font-mono);">
                <i data-lucide="heart" style="width:16px;height:16px; color:var(--accent-rose);"></i>
                <span>${state.favorites.size} Favorit</span>
              </div>
            </div>
          </div>

          <!-- 5TB Storage Visual Meter -->
          <div class="storage-meter-box">
            <div class="storage-meter-header">
              <span class="storage-title">
                <i data-lucide="database" style="width:16px;height:16px; color:var(--accent-cyan);"></i>
                Kapasitas 5 TB
              </span>
              <span class="storage-value">${storage.usedFormatted} / ${storage.totalCapacityFormatted}</span>
            </div>

            <div class="storage-progress-track">
              <div class="storage-progress-bar" style="width: ${storage.percentage}%;"></div>
            </div>

            <div class="storage-meter-footer">
              <span>Terpakai ${storage.percentage}%</span>
              <span class="storage-free-highlight">${storage.freeFormatted} Tersisa</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Controls Bar -->
      <section class="controls-bar">
        <div class="category-pills">
          ${categories.map(cat => `
            <button class="pill-btn ${state.activeCategory === cat ? 'active' : ''}" data-cat="${escapeHtml(cat)}">
              ${escapeHtml(cat)}
            </button>
          `).join('')}
        </div>

        <div class="controls-right">
          <select id="sort-select" class="sort-select">
            <option value="newest" ${state.sortBy === 'newest' ? 'selected' : ''}>Terbaru Diupload</option>
            <option value="oldest" ${state.sortBy === 'oldest' ? 'selected' : ''}>Terlama Diupload</option>
            <option value="size-desc" ${state.sortBy === 'size-desc' ? 'selected' : ''}>Ukuran Terbesar</option>
            <option value="size-asc" ${state.sortBy === 'size-asc' ? 'selected' : ''}>Ukuran Terkecil</option>
            <option value="name" ${state.sortBy === 'name' ? 'selected' : ''}>Nama (A-Z)</option>
          </select>

          <div class="view-toggle">
            <button class="view-btn ${state.viewMode === 'grid' ? 'active' : ''}" id="btn-view-grid" title="Grid View">
              <i data-lucide="grid"></i>
            </button>
            <button class="view-btn ${state.viewMode === 'list' ? 'active' : ''}" id="btn-view-list" title="List View">
              <i data-lucide="list"></i>
            </button>
          </div>
        </div>
      </section>

      <!-- Video Grid Content -->
      <main class="content-area">
        ${filteredVideos.length === 0 ? `
          <div class="empty-state">
            <div class="empty-state-icon">
              <i data-lucide="film"></i>
            </div>
            <h3>Tidak Ada Video Ditemukan</h3>
            <p>
              ${state.searchQuery ? `Tidak ada video yang cocok dengan kata kunci "${escapeHtml(state.searchQuery)}".` : 'Belum ada video di folder ini atau kategori ini kosong.'}
            </p>
            <button class="nav-btn primary" id="btn-empty-settings">
              <i data-lucide="settings"></i>
              <span>Buka Pengaturan Google Drive</span>
            </button>
          </div>
        ` : `
          <div class="video-grid ${state.viewMode === 'list' ? 'list-view' : ''}">
            ${filteredVideos.map(video => renderVideoCard(video)).join('')}
          </div>
        `}
      </main>

      <!-- Theater Player Modal -->
      <div id="theater-modal" class="theater-modal ${state.currentVideo ? 'active' : ''}">
        ${state.currentVideo ? renderTheaterModal(state.currentVideo) : ''}
      </div>

      <!-- Settings / Setup Modal -->
      <div id="settings-modal" class="modal-backdrop">
        <div class="modal-dialog">
          <div class="modal-header">
            <h2>Pengaturan Google Drive 5TB</h2>
            <button class="theater-close-btn" id="btn-close-settings">
              <i data-lucide="x"></i>
            </button>
          </div>
          <div class="modal-body">
            <div class="guide-card">
              <h4>
                <i data-lucide="sparkles" style="width:16px;height:16px;"></i>
                Cara Simpel Menghubungkan Google Drive Kamu:
              </h4>
              <ol>
                <li>Buat folder baru di Google Drive kamu (misal: <code>Galeri Video 5TB</code>).</li>
                <li>Klik kanan folder &rarr; <b>Bagikan (Share)</b> &rarr; ubah Akses Umum menjadi <b>Siapa saja yang memiliki link (Anyone with the link can view)</b>. <i>(Tenang, ini unlisted dan tidak terindeks di Google Search).</i></li>
                <li>Salin <b>Folder ID</b> dari link browser kamu (kode acak setelah <code>/folders/KODE_DISINI</code>).</li>
                <li>Dapatkan <b>Google Drive API Key</b> gratis dari Google Cloud Console dengan mengaktifkan <i>Google Drive API</i>.</li>
              </ol>
            </div>

            <form id="settings-form" style="display:flex; flex-direction:column; gap:1rem;">
              <div class="form-group">
                <label for="input-vault-title">Nama Judul Galeri</label>
                <input 
                  type="text" 
                  id="input-vault-title" 
                  class="form-input" 
                  value="${escapeHtml(state.config.vaultTitle)}" 
                  placeholder="Contoh: Ryu's Private Vault"
                />
              </div>

              <div class="form-group">
                <label for="input-folder-id">Google Drive Folder ID (5TB)</label>
                <input 
                  type="text" 
                  id="input-folder-id" 
                  class="form-input" 
                  value="${escapeHtml(state.config.folderId)}" 
                  placeholder="Contoh: 1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs"
                />
                <span class="form-help">Kode ID folder tempat kamu menaruh video 5TB kamu.</span>
              </div>

              <div class="form-group">
                <label for="input-api-key">Google Drive API Key</label>
                <input 
                  type="password" 
                  id="input-api-key" 
                  class="form-input" 
                  value="${escapeHtml(state.config.apiKey)}" 
                  placeholder="Contoh: AIzaSyA1234567890abcdef..."
                />
                <span class="form-help">Disimpan aman hanya di browser lokal kamu (localStorage).</span>
              </div>

              <div style="display:flex; align-items:center; gap:10px; margin-top:0.5rem;">
                <input 
                  type="checkbox" 
                  id="checkbox-demo-mode" 
                  ${state.config.isDemoMode ? 'checked' : ''} 
                  style="width:18px;height:18px; accent-color:var(--accent-primary); cursor:pointer;"
                />
                <label for="checkbox-demo-mode" style="font-size:0.88rem; cursor:pointer; color:var(--text-main);">
                  Gunakan Mode Demo (Tampilkan video contoh terlebih dahulu)
                </label>
              </div>

              <div id="connection-status-msg" class="connection-status"></div>
            </form>
          </div>
          <div class="modal-footer">
            <button type="button" class="nav-btn" id="btn-test-connection">
              <i data-lucide="sliders-horizontal"></i>
              <span>Tes Koneksi Drive</span>
            </button>
            <button type="button" class="nav-btn primary" id="btn-save-settings">
              <i data-lucide="check"></i>
              <span>Simpan & Terapkan</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Toast Container -->
      <div id="toast-container" class="toast-container"></div>
    </div>
  `;

  createIcons({ icons });
}

// Render individual video card with Touch & Hover Preview Engine
function renderVideoCard(video) {
  const isFav = state.favorites.has(video.id);
  const sizeFormatted = formatBytes(video.size);
  const dateFormatted = formatDate(video.createdTime);
  const streamUrl = video.directStreamUrl || video.streamUrl;
  const fallbackPoster = generateFallbackPosterSvg(video.title, video.resolution, video.tags?.[0]);

  return `
    <article class="video-card" data-video-id="${video.id}">
      <div 
        class="card-media" 
        data-preview-id="${video.id}" 
        data-stream-url="${escapeHtml(streamUrl)}"
        oncontextmenu="return false;"
      >
        <img 
          src="${video.thumbnail}" 
          alt="${escapeHtml(video.title)}" 
          class="card-thumbnail" 
          loading="lazy"
          referrerpolicy="no-referrer"
          draggable="false"
          oncontextmenu="return false;"
          onerror="if (!this.dataset.triedFallback) { this.dataset.triedFallback = 'true'; this.src='${fallbackPoster}'; }"
        />

        <!-- Hover / Long-Press Video Element -->
        <video 
          class="card-preview-video" 
          muted 
          playsinline 
          webkit-playsinline
          loop 
          preload="none"
        ></video>

        <!-- Preview Indicator & Progress Scrubber -->
        <div class="preview-indicator-bar">
          <span class="preview-pulse-dot"></span>
          <span>CUPLIKAN AKTIF</span>
          <div class="preview-progress-track">
            <div class="preview-progress-fill"></div>
          </div>
        </div>

        <div class="card-badges">
          <span class="badge badge-resolution ${video.resolution?.includes('4K') || video.resolution?.includes('8K') ? 'ultra' : ''}">
            ${escapeHtml(video.resolution || 'HD')}
          </span>
          <span class="badge badge-duration">
            ${escapeHtml(video.duration || '--:--')}
          </span>
        </div>

        <div class="play-overlay">
          <div class="play-circle">
            <i data-lucide="play" style="width:24px;height:24px; fill:currentColor; margin-left:3px;"></i>
          </div>
        </div>
      </div>

      <div class="card-content">
        <h3 class="card-title" title="${escapeHtml(video.name)}">${escapeHtml(video.title)}</h3>
        
        <div class="card-meta-row">
          <div class="meta-size-badge">
            <i data-lucide="hard-drive" style="width:13px;height:13px;"></i>
            <span>${sizeFormatted}</span>
          </div>

          <span>${dateFormatted}</span>

          <div class="card-actions">
            <button 
              class="action-icon-btn favorite ${isFav ? 'active' : ''}" 
              data-fav-id="${video.id}" 
              title="${isFav ? 'Hapus dari favorit' : 'Tambah ke favorit'}"
            >
              <i data-lucide="heart" style="width:15px;height:15px; ${isFav ? 'fill:currentColor;' : ''}"></i>
            </button>
            <button 
              class="action-icon-btn" 
              data-share-id="${video.id}" 
              title="Salin Link Video"
            >
              <i data-lucide="share-2" style="width:15px;height:15px;"></i>
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

// Render theater player modal with Quality Switcher & Mobile-First Video Focus
function renderTheaterModal(video) {
  const sizeFormatted = formatBytes(video.size);
  const dateFormatted = formatDate(video.createdTime);
  const isMaxQuality = state.playerQuality === 'max';
  const streamSource = video.directStreamUrl || video.streamUrl;

  return `
    <div class="theater-header">
      <div class="theater-title-wrap">
        <i data-lucide="film" style="color:var(--accent-primary);"></i>
        <span class="theater-title" title="${escapeHtml(video.title)}">${escapeHtml(video.title)}</span>
      </div>

      <!-- Quality & Mode Toolbar -->
      <div class="theater-quality-toolbar">
        <button 
          class="quality-pill-btn ${isMaxQuality ? 'active' : ''}" 
          id="btn-quality-max" 
          title="Putar langsung resolusi asli tertinggi (4K / 1080p tanpa kompresi 360p)"
        >
          <i data-lucide="zap" style="width:13px;height:13px;"></i>
          <span>${escapeHtml(video.resolution || 'Asli')}</span>
        </button>

        <button 
          class="quality-pill-btn ${!isMaxQuality ? 'active' : ''}" 
          id="btn-quality-drive" 
          title="Gunakan Google Drive embed player"
        >
          <i data-lucide="play" style="width:13px;height:13px;"></i>
          <span>Drive</span>
        </button>

        <!-- Mobile Info Drawer Toggle -->
        <button class="theater-info-toggle-btn" id="btn-toggle-mobile-sidebar" title="Info File Video">
          <i data-lucide="info" style="width:13px;height:13px;"></i>
          <span>Info</span>
        </button>

        <button class="theater-close-btn" id="btn-close-theater" title="Tutup Pemutar">
          <i data-lucide="x"></i>
        </button>
      </div>
    </div>

    <div class="theater-body">
      <div class="theater-player-container">
        <!-- Ambient background glow matching video thumbnail -->
        <div class="theater-ambient-glow" style="background-image: url('${video.thumbnail || ''}');"></div>
        
        <div class="theater-media-frame">
          ${isMaxQuality ? `
            <!-- Native Stream Player: Full Original Bitrate & Resolution (1080p/4K) -->
            <video 
              controls 
              autoplay 
              playsinline 
              webkit-playsinline
              src="${escapeHtml(streamSource)}" 
              poster="${escapeHtml(video.thumbnail || '')}"
              style="width:100%; height:100%; max-height:85vh; background:#000;"
              onerror="document.getElementById('native-player-tip')?.style.setProperty('display', 'block');"
            >
              Browser kamu tidak mendukung pemutaran langsung.
            </video>
            <div id="native-player-tip" style="display:none; position:absolute; bottom:20px; left:20px; right:20px; background:rgba(15,18,28,0.92); border:1px solid rgba(245,158,11,0.4); padding:10px 14px; border-radius:8px; font-size:0.8rem; color:#fde68a; z-index:10; text-align:center;">
              ⚠️ File ini berukuran besar (>100MB) atau format khusus. Disarankan beralih ke <b>Drive Player</b> di pojok kanan atas.
            </div>
          ` : `
            <!-- Google Drive Official Player: Bypasses virus scan, streams adaptively up to 1080p -->
            <iframe 
              src="${video.streamUrl}" 
              allow="autoplay; fullscreen" 
              allowfullscreen
              title="${escapeHtml(video.title)}"
              style="width:100%; height:100%; border:none; background:#000;"
            ></iframe>
          `}
        </div>
      </div>

      <!-- Sidebar Information (Clean on desktop, collapsible drawer on mobile) -->
      <aside class="theater-sidebar ${state.mobileSidebarOpen ? 'mobile-open' : ''}">
        <!-- Mobile Bottom Drawer Drag Indicator -->
        <div class="drawer-drag-pill"></div>

        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="badge-quality-tag">
            ${isMaxQuality ? '⚡ KUALITAS ASLI TERTINGGI' : '🎬 GOOGLE DRIVE PLAYER'}
          </span>
          <button class="action-icon-btn" id="btn-close-mobile-sidebar" style="display:none;" title="Tutup">
            <i data-lucide="x"></i>
          </button>
        </div>

        <div>
          <div class="sidebar-section-title">Detail File Video</div>
          <div class="meta-spec-list">
            <div class="spec-item">
              <span class="spec-label">Nama File:</span>
              <span class="spec-value" style="font-size:0.75rem; word-break:break-all;">${escapeHtml(video.name)}</span>
            </div>
            <div class="spec-item">
              <span class="spec-label">Resolusi:</span>
              <span class="spec-value" style="color:var(--accent-cyan); font-weight:700;">${escapeHtml(video.resolution)}</span>
            </div>
            <div class="spec-item">
              <span class="spec-label">Durasi:</span>
              <span class="spec-value">${escapeHtml(video.duration)}</span>
            </div>
            <div class="spec-item">
              <span class="spec-label">Ukuran File:</span>
              <span class="spec-value">${sizeFormatted}</span>
            </div>
            <div class="spec-item">
              <span class="spec-label">Format:</span>
              <span class="spec-value">${escapeHtml(video.mimeType)}</span>
            </div>
            <div class="spec-item">
              <span class="spec-label">Waktu Upload:</span>
              <span class="spec-value">${dateFormatted}</span>
            </div>
          </div>
        </div>

        <div>
          <div class="sidebar-section-title">Deskripsi</div>
          <p style="font-size:0.85rem; color:var(--text-muted); line-height:1.6;">
            ${escapeHtml(video.description || 'Tidak ada catatan tambahan untuk file ini.')}
          </p>
        </div>

        <div class="theater-actions">
          ${video.downloadUrl ? `
            <a href="${video.downloadUrl}" target="_blank" rel="noopener noreferrer" class="nav-btn" style="justify-content:center; text-decoration:none;">
              <i data-lucide="download"></i>
              <span>Download File Asli (${sizeFormatted})</span>
            </a>
          ` : ''}

          ${video.webViewUrl ? `
            <a href="${video.webViewUrl}" target="_blank" rel="noopener noreferrer" class="nav-btn primary" style="justify-content:center; text-decoration:none;">
              <i data-lucide="external-link"></i>
              <span>Buka di Google Drive</span>
            </a>
          ` : ''}
        </div>
      </aside>
    </div>
  `;
}

// Hover & Long-Press Snippet Video Preview Engine
function startSnippetPreview(mediaEl) {
  if (activePreview.mediaEl === mediaEl) return;
  stopSnippetPreview();

  const streamUrl = mediaEl.dataset.streamUrl;
  const videoEl = mediaEl.querySelector('.card-preview-video');
  const progressBar = mediaEl.querySelector('.preview-progress-fill');
  if (!streamUrl || !videoEl) return;

  activePreview.mediaEl = mediaEl;
  activePreview.videoEl = videoEl;
  activePreview.step = 0;

  // Immediate visual feedback on media container
  mediaEl.classList.add('is-previewing');
  if (progressBar) progressBar.style.width = '25%';

  videoEl.muted = true;
  videoEl.playsInline = true;
  videoEl.setAttribute('muted', '');
  videoEl.setAttribute('playsinline', '');
  videoEl.setAttribute('webkit-playsinline', '');

  if (videoEl.src !== streamUrl) {
    videoEl.src = streamUrl;
  }

  videoEl.onloadedmetadata = () => {
    if (videoEl.duration > 6) {
      try { videoEl.currentTime = 2; } catch (_) {}
    }
  };

  videoEl.onplaying = () => {
    videoEl.classList.add('is-playing');
  };
  videoEl.oncanplay = () => {
    videoEl.classList.add('is-playing');
  };
  videoEl.ontimeupdate = () => {
    if (videoEl.currentTime > 0) videoEl.classList.add('is-playing');
  };
  videoEl.onerror = () => {
    videoEl.classList.remove('is-playing');
  };

  videoEl.play().catch(() => {
    // Autoplay or network restriction
  });

  // Cycle preview scrubber smoothly across scenes
  activePreview.interval = setInterval(() => {
    if (!activePreview.mediaEl) return;
    activePreview.step = (activePreview.step + 1) % 4;

    const progressPercent = ['25%', '50%', '75%', '100%'][activePreview.step];
    if (progressBar) progressBar.style.width = progressPercent;

    if (videoEl.duration && !videoEl.paused) {
      const duration = videoEl.duration;
      const targetTime = [2, duration * 0.35, duration * 0.65, duration * 0.85][activePreview.step];
      if (targetTime !== undefined && !isNaN(targetTime)) {
        try { videoEl.currentTime = targetTime; } catch (_) {}
      }
    }
  }, 1800);
}

function stopSnippetPreview() {
  if (activePreview.timer) {
    clearTimeout(activePreview.timer);
    activePreview.timer = null;
  }
  if (activePreview.interval) {
    clearInterval(activePreview.interval);
    activePreview.interval = null;
  }

  if (activePreview.mediaEl) {
    activePreview.mediaEl.classList.remove('is-previewing');
    const progressBar = activePreview.mediaEl.querySelector('.preview-progress-fill');
    if (progressBar) progressBar.style.width = '0%';
  }

  if (activePreview.videoEl) {
    activePreview.videoEl.classList.remove('is-playing');
    try {
      activePreview.videoEl.pause();
      activePreview.videoEl.currentTime = 0;
    } catch (_) {}
    activePreview.videoEl.removeAttribute('src');
    activePreview.videoEl.load();
  }

  activePreview.mediaEl = null;
  activePreview.videoEl = null;
  activePreview.step = 0;
}

// Touch Hold State
let touchHoldTimer = null;
let touchStartTarget = null;
let touchStartX = 0;
let touchStartY = 0;
let isHoldingPreview = false;
let suppressClickUntil = 0;
let mouseHoverTimer = null;
let listenersInitialized = false;

// Initialize Global Event Delegation Once
function initGlobalListeners() {
  if (listenersInitialized) return;
  listenersInitialized = true;

  // 1. Completely disable browser contextmenu on cards & thumbnails (removes "salin, buka tab baru, dll")
  document.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.video-card') || e.target.closest('.card-media') || e.target.closest('.card-thumbnail')) {
      e.preventDefault();
      return false;
    }
  }, { passive: false });

  // 2. Mobile Touch Long-Press Engine for Snippet Previews
  document.addEventListener('touchstart', (e) => {
    const mediaEl = e.target.closest('.card-media');
    if (!mediaEl) return;

    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
    touchStartTarget = mediaEl;
    isHoldingPreview = false;

    if (touchHoldTimer) clearTimeout(touchHoldTimer);

    // Finger held down for 150ms activates cuplikan preview
    touchHoldTimer = setTimeout(() => {
      isHoldingPreview = true;
      startSnippetPreview(mediaEl);
      if (navigator.vibrate) {
        try { navigator.vibrate(25); } catch (_) {}
      }
    }, 150);
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (!touchStartTarget) return;

    const touch = e.touches[0];
    const dx = Math.abs(touch.clientX - touchStartX);
    const dy = Math.abs(touch.clientY - touchStartY);

    // If user scrolled > 8px, cancel preview so scrolling is smooth
    if (dx > 8 || dy > 8) {
      if (touchHoldTimer) {
        clearTimeout(touchHoldTimer);
        touchHoldTimer = null;
      }
      if (isHoldingPreview) {
        stopSnippetPreview();
        isHoldingPreview = false;
      }
      touchStartTarget = null;
    }
  }, { passive: true });

  document.addEventListener('touchend', () => {
    if (touchHoldTimer) {
      clearTimeout(touchHoldTimer);
      touchHoldTimer = null;
    }

    if (isHoldingPreview) {
      // User finished holding preview
      stopSnippetPreview();
      isHoldingPreview = false;
      // Suppress subsequent click so theater modal doesn't open
      suppressClickUntil = Date.now() + 450;
    }

    touchStartTarget = null;
  }, { passive: true });

  document.addEventListener('touchcancel', () => {
    if (touchHoldTimer) {
      clearTimeout(touchHoldTimer);
      touchHoldTimer = null;
    }
    if (isHoldingPreview) {
      stopSnippetPreview();
      isHoldingPreview = false;
    }
    touchStartTarget = null;
  });

  // 3. Desktop Mouse Hover Listeners
  document.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    const mediaEl = e.target.closest?.('.card-media');
    if (mediaEl) {
      if (mouseHoverTimer) clearTimeout(mouseHoverTimer);
      mouseHoverTimer = setTimeout(() => {
        startSnippetPreview(mediaEl);
      }, 150);
    }
  }, true);

  document.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    if (mouseHoverTimer) clearTimeout(mouseHoverTimer);
    const mediaEl = e.target.closest?.('.card-media');
    if (mediaEl) stopSnippetPreview();
  }, true);

  // 4. Centralized Click Delegation
  document.addEventListener('click', (e) => {
    // If a hold preview was just completed, suppress click
    if (Date.now() < suppressClickUntil) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    // Brand click (reset filter)
    if (e.target.closest('#btn-brand')) {
      state.activeCategory = 'Semua';
      state.searchQuery = '';
      state.mobileSearchOpen = false;
      renderApp();
      return;
    }

    // Mobile Search Toggle
    if (e.target.closest('#btn-mobile-search-toggle')) {
      state.mobileSearchOpen = !state.mobileSearchOpen;
      const searchBar = document.getElementById('mobile-search-bar');
      if (searchBar) {
        searchBar.classList.toggle('active', state.mobileSearchOpen);
        if (state.mobileSearchOpen) {
          setTimeout(() => document.getElementById('mobile-search-input')?.focus(), 50);
        }
      }
      return;
    }

    // Mobile Search Clear & Close
    if (e.target.closest('#btn-clear-mobile-search')) {
      state.searchQuery = '';
      state.mobileSearchOpen = false;
      const searchBar = document.getElementById('mobile-search-bar');
      if (searchBar) searchBar.classList.remove('active');
      const searchInput = document.getElementById('search-input');
      if (searchInput) searchInput.value = '';
      updateVideoListOnly();
      return;
    }

    // Sync button
    if (e.target.closest('#btn-sync')) {
      syncVideos();
      return;
    }

    // Open Settings Modal
    if (e.target.closest('#btn-open-settings') || e.target.closest('#btn-empty-settings')) {
      openSettingsModal();
      return;
    }

    // Close Settings Modal
    if (e.target.closest('#btn-close-settings')) {
      closeSettingsModal();
      return;
    }

    // Backdrop click closes settings modal
    if (e.target.id === 'settings-modal') {
      closeSettingsModal();
      return;
    }

    // Save Settings
    if (e.target.closest('#btn-save-settings')) {
      const title = document.getElementById('input-vault-title')?.value.trim();
      const folderId = document.getElementById('input-folder-id')?.value.trim();
      const apiKey = document.getElementById('input-api-key')?.value.trim();
      const isDemo = document.getElementById('checkbox-demo-mode')?.checked;

      state.config.vaultTitle = title || 'DriveVault';
      state.config.folderId = folderId;
      state.config.apiKey = apiKey;
      state.config.isDemoMode = isDemo;

      saveConfig();
      closeSettingsModal();
      showToast('Pengaturan Google Drive berhasil disimpan!', 'success');
      syncVideos();
      return;
    }

    // Test Connection
    if (e.target.closest('#btn-test-connection')) {
      handleTestConnection();
      return;
    }

    // Category pills
    const pill = e.target.closest('.pill-btn');
    if (pill) {
      state.activeCategory = pill.dataset.cat;
      renderApp();
      return;
    }

    // View mode toggle
    if (e.target.closest('#btn-view-grid')) {
      state.viewMode = 'grid';
      renderApp();
      return;
    }
    if (e.target.closest('#btn-view-list')) {
      state.viewMode = 'list';
      renderApp();
      return;
    }

    // Favorite button
    const favBtn = e.target.closest('[data-fav-id]');
    if (favBtn) {
      e.stopPropagation();
      const id = favBtn.dataset.favId;
      if (state.favorites.has(id)) {
        state.favorites.delete(id);
        showToast('Dihapus dari Favorit', 'info');
      } else {
        state.favorites.add(id);
        showToast('Ditambahkan ke Favorit!', 'success');
      }
      saveFavorites();
      renderApp();
      return;
    }

    // Share button
    const shareBtn = e.target.closest('[data-share-id]');
    if (shareBtn) {
      e.stopPropagation();
      const id = shareBtn.dataset.shareId;
      const video = state.videos.find(v => v.id === id);
      if (video) {
        const link = video.streamUrl || window.location.href;
        navigator.clipboard.writeText(link).then(() => {
          showToast('Link video disalin ke clipboard!', 'success');
        }).catch(() => {
          showToast('Gagal menyalin link.', 'error');
        });
      }
      return;
    }

    // Quality Toggle: Max
    if (e.target.closest('#btn-quality-max')) {
      state.playerQuality = 'max';
      if (state.currentVideo) openTheater(state.currentVideo);
      showToast('Beralih ke Kualitas Asli Tertinggi (Full Bitrate)', 'success');
      return;
    }

    // Quality Toggle: Drive Player
    if (e.target.closest('#btn-quality-drive')) {
      state.playerQuality = 'drive';
      if (state.currentVideo) openTheater(state.currentVideo);
      showToast('Beralih ke Google Drive Player', 'info');
      return;
    }

    // Mobile Info drawer toggle
    if (e.target.closest('#btn-toggle-mobile-sidebar')) {
      state.mobileSidebarOpen = !state.mobileSidebarOpen;
      document.querySelector('.theater-sidebar')?.classList.toggle('mobile-open', state.mobileSidebarOpen);
      return;
    }

    // Close mobile info drawer
    if (e.target.closest('#btn-close-mobile-sidebar')) {
      state.mobileSidebarOpen = false;
      document.querySelector('.theater-sidebar')?.classList.remove('mobile-open');
      return;
    }

    // Close theater
    if (e.target.closest('#btn-close-theater')) {
      closeTheater();
      return;
    }

    // Video card click (opens theater)
    const card = e.target.closest('.video-card');
    if (card) {
      stopSnippetPreview();
      const videoId = card.dataset.videoId;
      const found = state.videos.find(v => v.id === videoId);
      if (found) {
        openTheater(found);
      }
      return;
    }
  });

  // 5. Input & Filter Listeners
  document.addEventListener('input', (e) => {
    if (e.target.id === 'search-input' || e.target.id === 'mobile-search-input') {
      state.searchQuery = e.target.value;
      const other = e.target.id === 'search-input'
        ? document.getElementById('mobile-search-input')
        : document.getElementById('search-input');
      if (other && other.value !== e.target.value) other.value = e.target.value;
      updateVideoListOnly();
    }
  });

  document.addEventListener('change', (e) => {
    if (e.target.id === 'sort-select') {
      state.sortBy = e.target.value;
      updateVideoListOnly();
    }
  });

  // 6. Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (window.innerWidth <= 768) {
        state.mobileSearchOpen = true;
        const searchBar = document.getElementById('mobile-search-bar');
        searchBar?.classList.add('active');
        document.getElementById('mobile-search-input')?.focus();
      } else {
        document.getElementById('search-input')?.focus();
      }
    }
    if (e.key === 'Escape') {
      closeTheater();
      closeSettingsModal();
      state.mobileSearchOpen = false;
      document.getElementById('mobile-search-bar')?.classList.remove('active');
    }
  });
}

async function handleTestConnection() {
  const folderId = document.getElementById('input-folder-id')?.value.trim();
  const apiKey = document.getElementById('input-api-key')?.value.trim();
  const statusBox = document.getElementById('connection-status-msg');

  if (!statusBox) return;

  if (!folderId || !apiKey) {
    statusBox.className = 'connection-status error';
    statusBox.textContent = 'Harap isi Folder ID dan Google Drive API Key terlebih dahulu.';
    return;
  }

  statusBox.className = 'connection-status';
  statusBox.style.display = 'block';
  statusBox.textContent = 'Menguji koneksi ke Google Drive...';

  const client = new GoogleDriveClient(apiKey, folderId);
  const result = await client.testConnection();

  if (result.success) {
    statusBox.className = 'connection-status success';
    statusBox.textContent = result.message;
  } else {
    statusBox.className = 'connection-status error';
    statusBox.textContent = result.message;
  }
}

function updateVideoListOnly() {
  const contentArea = document.querySelector('.content-area');
  if (!contentArea) return;

  const filteredVideos = getFilteredVideos();
  if (filteredVideos.length === 0) {
    contentArea.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <i data-lucide="film"></i>
        </div>
        <h3>Tidak Ada Video Ditemukan</h3>
        <p>Tidak ada video yang cocok dengan filter atau pencarian kamu.</p>
      </div>
    `;
  } else {
    contentArea.innerHTML = `
      <div class="video-grid ${state.viewMode === 'list' ? 'list-view' : ''}">
        ${filteredVideos.map(video => renderVideoCard(video)).join('')}
      </div>
    `;
  }

  createIcons({ icons, root: contentArea });
}

function openTheater(video) {
  state.currentVideo = video;
  state.mobileSidebarOpen = false;
  const modal = document.getElementById('theater-modal');
  if (modal) {
    modal.innerHTML = renderTheaterModal(video);
    modal.classList.add('active');
    createIcons({ icons, root: modal });
  }
}

function closeTheater() {
  state.currentVideo = null;
  state.mobileSidebarOpen = false;
  const modal = document.getElementById('theater-modal');
  if (modal) {
    modal.classList.remove('active');
    modal.innerHTML = '';
  }
}

function openSettingsModal() {
  const modal = document.getElementById('settings-modal');
  if (modal) {
    const titleInput = document.getElementById('input-vault-title');
    const folderInput = document.getElementById('input-folder-id');
    const keyInput = document.getElementById('input-api-key');
    const demoCheck = document.getElementById('checkbox-demo-mode');
    if (titleInput) titleInput.value = state.config.vaultTitle || '';
    if (folderInput) folderInput.value = state.config.folderId || '';
    if (keyInput) keyInput.value = state.config.apiKey || '';
    if (demoCheck) demoCheck.checked = !!state.config.isDemoMode;
    modal.classList.add('active');
  }
}

function closeSettingsModal() {
  const modal = document.getElementById('settings-modal');
  modal?.classList.remove('active');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Bootstrap Application
loadStoredState();
initGlobalListeners();
syncVideos();
