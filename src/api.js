let rawAnimeData = [];
let currentAuraFilter = 'All';
let currentSearchQuery = '';

const mediaGrid = document.getElementById('media-grid');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const auraButtons = document.querySelectorAll('.aura-btn');
const retryBtn = document.getElementById('retry-btn');

async function fetchAnimeData() {
  loadingState.classList.remove('hidden');
  errorState.classList.add('hidden');
  emptyState.classList.add('hidden');
  mediaGrid.innerHTML = '';

  try {
    const response = await fetch('https://kitsu.io/api/edge/anime?page[limit]=20&sort=-userCount'); 
    
    if (!response.ok) {
      throw new Error(`Gagal mengambil data dari Kitsu API! (Status: ${response.status})`);
    }
    
    const jsonResult = await response.json();
    
    if (!jsonResult.data || jsonResult.data.length === 0) {
      throw new Error('Data anime tidak ditemukan.');
    }

    rawAnimeData = jsonResult.data.map((item, index) => {
      const attr = item.attributes;
      
      let aura = 'Binge Mode';
      if (index % 3 === 0) aura = 'High Energy';
      else if (index % 3 === 1) aura = 'Melancholy';

      return {
        id: item.id,
        title: attr.canonicalTitle || attr.titles.en_jp || 'Judul Tidak Tersedia',
        image: attr.posterImage ? attr.posterImage.medium : '',
        score: attr.averageRating ? (attr.averageRating / 10).toFixed(1) : 'N/A',
        episodes: attr.episodeCount || '?',
        type: attr.subtype ? attr.subtype.toUpperCase() : 'ANIME',
        genres: attr.ageRatingGuide || 'General',
        synopsis: attr.synopsis || '',
        aura: aura
      };
    });

    loadingState.classList.add('hidden');
    renderGridCards();

  } catch (error) {
    loadingState.classList.add('hidden');
    errorState.classList.remove('hidden');
    errorMessage.textContent = error.message || 'Gagal terhubung ke Kitsu API.';
  }
}

function getFilteredData() {
  return rawAnimeData.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(currentSearchQuery.toLowerCase());
    const matchesAura = currentAuraFilter === 'All' || item.aura === currentAuraFilter;
    return matchesSearch && matchesAura;
  });
}

function renderGridCards() {
  const filteredList = getFilteredData();
  mediaGrid.innerHTML = '';

  if (filteredList.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  filteredList.forEach(anime => {
    const auraBadgeColor =
      anime.aura === 'High Energy' ? 'aura-energy' :
      anime.aura === 'Melancholy' ? 'aura-melancholy' : 'aura-binge';

    const cardHTML = `
      <article class="media-card" data-media-id="${anime.id}" tabindex="0" role="button" aria-haspopup="dialog">
        <div class="media-poster">
          <img
            src="${anime.image}"
            alt="${anime.title}"
            loading="lazy"
          />
          <span class="rating-chip">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2.6l2.9 6.06 6.6.9-4.8 4.6 1.2 6.5L12 17.6 6.1 20.7l1.2-6.5-4.8-4.6 6.6-.9L12 2.6z" />
            </svg>
            ${anime.score}
          </span>
          <span class="aura-badge ${auraBadgeColor}">${anime.aura}</span>
          <span class="poster-open" aria-hidden="true">
            Lihat
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </div>
        <div class="media-body">
          <span class="media-kicker">
            ${anime.type}<span class="sep"></span><span class="eps">${anime.episodes} EPS</span>
          </span>
          <h3 class="media-title" title="${anime.title}">${anime.title}</h3>
          <p class="media-genre">${anime.genres}</p>
        </div>
      </article>
    `;

    mediaGrid.insertAdjacentHTML('beforeend', cardHTML);
  });
}

if (searchInput) {
  searchInput.addEventListener('input', (e) => {
    currentSearchQuery = e.target.value.trim();
    renderGridCards();
  });
}

if (auraButtons) {
  auraButtons.forEach(button => {
    button.addEventListener('click', () => {
      auraButtons.forEach(btn => {
        btn.classList.remove('is-active');
      });
      button.classList.add('is-active');

      currentAuraFilter = button.getAttribute('data-aura');
      renderGridCards();
    });
  });
}

if (retryBtn) {
  retryBtn.addEventListener('click', fetchAnimeData);
}

document.addEventListener('DOMContentLoaded', fetchAnimeData);