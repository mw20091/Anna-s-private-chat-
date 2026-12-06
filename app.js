const SUPABASE_CONFIG = window.SUPABASE_CONFIG;
const supabase = window.supabase?.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
const grid = document.querySelector('#galleryGrid');
const emptyState = document.querySelector('#emptyState');
const adminDashboard = document.querySelector('#adminDashboard');
const imageViewer = document.querySelector('#imageViewer');
const viewerContent = document.querySelector('#viewerContent');
const viewerDetails = document.querySelector('#viewerDetails');
let welcomeTaps = 0;
let tapResetTimer;

async function loadMedia() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('media')
    .select('id,title,storage_path,mime_type,views,likes,comments,created_at')
    .order('created_at', { ascending: false });
  if (error) {
    emptyState.textContent = `Supabase is not ready: ${error.message}`;
    return [];
  }
  return data || [];
}

function getPublicUrl(storagePath) {
  return supabase.storage.from('anna-gallery').getPublicUrl(storagePath).data.publicUrl;
}

function makeComments(comments) {
  const list = document.createElement('div');
  list.className = 'comments';
  (comments || []).forEach((comment) => {
    const row = document.createElement('p');
    row.className = 'comment';
    const name = document.createElement('strong');
    name.textContent = String(comment.name || '');
    row.append(name, document.createTextNode(String(comment.text || '')));
    list.appendChild(row);
  });
  return list;
}

async function render() {
  const media = await loadMedia();
  grid.replaceChildren();
  emptyState.hidden = media.length > 0;

  media.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'media-card';
    const preview = document.createElement('button');
    preview.className = 'media-preview';
    preview.type = 'button';
    preview.setAttribute('aria-label', `View ${item.title || 'uploaded media'}`);

    const url = getPublicUrl(item.storage_path);
    if (item.mime_type?.startsWith('video/')) {
      const video = document.createElement('video');
      video.src = url; video.muted = true; video.preload = 'metadata';
      preview.appendChild(video);
    } else {
      const image = document.createElement('img');
      image.src = url; image.alt = item.title || 'Uploaded image';
      preview.appendChild(image);
    }
    preview.addEventListener('click', () => openMedia(item, url));
    card.appendChild(preview);

    if (item.title) {
      const title = document.createElement('h3');
      title.className = 'media-title'; title.textContent = item.title;
      card.appendChild(title);
    }
    const stats = document.createElement('p');
    stats.className = 'media-stats';
    stats.textContent = `◉ ${Number(item.views) || 0} views   ♥ ${Number(item.likes) || 0} likes`;
    card.appendChild(stats);
    if ((item.comments || []).length) {
      card.appendChild(makeComments(item.comments));
      const note = document.createElement('p');
      note.className = 'comment-note'; note.textContent = 'Comments added by the page admin';
      card.appendChild(note);
    }
    grid.appendChild(card);
  });
}

async function openMedia(item, url) {
  viewerContent.replaceChildren();
  if (item.mime_type?.startsWith('video/')) {
    const video = document.createElement('video');
    video.src = url; video.controls = true; video.autoplay = true;
    viewerContent.appendChild(video);
  } else {
    const image = document.createElement('img');
    image.src = url; image.alt = item.title || 'Uploaded image';
    viewerContent.appendChild(image);
  }

  viewerDetails.replaceChildren();
  const heading = document.createElement('h3'); heading.textContent = item.title || 'Anna’s gallery';
  const stats = document.createElement('p');
  stats.className = 'media-stats'; stats.textContent = `◉ ${Number(item.views) || 0} views   ♥ ${Number(item.likes) || 0} likes`;
  viewerDetails.append(heading, stats);
  if ((item.comments || []).length) {
    viewerDetails.appendChild(makeComments(item.comments));
    const note = document.createElement('p');
    note.className = 'comment-note'; note.textContent = 'Comments added by the page admin';
    viewerDetails.appendChild(note);
  }
  imageViewer.showModal();
}

document.querySelector('#welcomeTap').addEventListener('click', () => {
  welcomeTaps += 1;
  clearTimeout(tapResetTimer);
  tapResetTimer = setTimeout(() => { welcomeTaps = 0; }, 2500);
  if (welcomeTaps >= 10) {
    welcomeTaps = 0;
    adminDashboard.hidden = false;
    adminDashboard.scrollIntoView({ behavior: 'smooth' });
  }
});

document.querySelector('#hideAdmin').addEventListener('click', () => {
  adminDashboard.hidden = true;
  document.querySelector('#top').scrollIntoView({ behavior: 'smooth' });
});
document.querySelector('#closeViewer').addEventListener('click', () => imageViewer.close());
imageViewer.addEventListener('click', (event) => { if (event.target === imageViewer) imageViewer.close(); });

render();
