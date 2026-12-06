const CONFIG = window.SUPABASE_CONFIG;
const supabase = window.supabase?.createClient(CONFIG.url, CONFIG.anonKey);
const grid = document.querySelector('#galleryGrid');
const emptyState = document.querySelector('#emptyState');
const adminDashboard = document.querySelector('#adminDashboard');
const signedOutPanel = document.querySelector('#signedOutPanel');
const signedInPanel = document.querySelector('#signedInPanel');
const loginForm = document.querySelector('#loginForm');
const authStatus = document.querySelector('#authStatus');
const uploadForm = document.querySelector('#uploadForm');
const uploadStatus = document.querySelector('#uploadStatus');
const imageViewer = document.querySelector('#imageViewer');
const viewerContent = document.querySelector('#viewerContent');
const viewerDetails = document.querySelector('#viewerDetails');
let welcomeTaps = 0;
let tapResetTimer;

async function loadMedia() {
  if (!supabase) {
    emptyState.textContent = 'Gallery connection is not configured.';
    return [];
  }
  const { data, error } = await supabase.from('media')
    .select('id,title,storage_path,mime_type,views,likes,comments,created_at')
    .order('created_at', { ascending: false });
  if (error) {
    emptyState.textContent = `Could not load gallery: ${error.message}`;
    return [];
  }
  return data || [];
}

function mediaUrl(path) {
  return supabase.storage.from('anna-gallery').getPublicUrl(path).data.publicUrl;
}

function makeComments(comments) {
  const list = document.createElement('div');
  list.className = 'comments';
  (comments || []).forEach((comment) => {
    const row = document.createElement('p'); row.className = 'comment';
    const name = document.createElement('strong'); name.textContent = String(comment.name || '');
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
    const card = document.createElement('article'); card.className = 'media-card';
    const preview = document.createElement('button'); preview.className = 'media-preview'; preview.type = 'button';
    preview.setAttribute('aria-label', `View ${item.title || 'uploaded media'}`);
    const url = mediaUrl(item.storage_path);
    if (item.mime_type?.startsWith('video/')) {
      const video = document.createElement('video'); video.src = url; video.muted = true; video.preload = 'metadata'; preview.appendChild(video);
    } else {
      const image = document.createElement('img'); image.src = url; image.alt = item.title || 'Uploaded image'; preview.appendChild(image);
    }
    preview.addEventListener('click', () => openMedia(item, url));
    card.appendChild(preview);
    if (item.title) { const title = document.createElement('h3'); title.className = 'media-title'; title.textContent = item.title; card.appendChild(title); }
    const stats = document.createElement('p'); stats.className = 'media-stats';
    stats.textContent = `◉ ${Number(item.views) || 0} views   ♥ ${Number(item.likes) || 0} likes`; card.appendChild(stats);
    if ((item.comments || []).length) { card.appendChild(makeComments(item.comments)); }
    grid.appendChild(card);
  });
}

function openMedia(item, url) {
  viewerContent.replaceChildren();
  if (item.mime_type?.startsWith('video/')) {
    const video = document.createElement('video'); video.src = url; video.controls = true; video.autoplay = true; viewerContent.appendChild(video);
  } else {
    const image = document.createElement('img'); image.src = url; image.alt = item.title || 'Uploaded image'; viewerContent.appendChild(image);
  }
  viewerDetails.replaceChildren();
  const heading = document.createElement('h3'); heading.textContent = item.title || 'Anna’s gallery';
  const stats = document.createElement('p'); stats.className = 'media-stats';
  stats.textContent = `◉ ${Number(item.views) || 0} views   ♥ ${Number(item.likes) || 0} likes`;
  viewerDetails.append(heading, stats);
  if ((item.comments || []).length) viewerDetails.appendChild(makeComments(item.comments));
  imageViewer.showModal();
}

async function syncAuthState() {
  const { data: { session } } = await supabase.auth.getSession();
  const isSignedIn = Boolean(session);
  signedOutPanel.hidden = isSignedIn;
  signedInPanel.hidden = !isSignedIn;
  if (session) document.querySelector('#adminUser').textContent = `Signed in as ${session.user.email} · UID ${session.user.id}`;
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  authStatus.textContent = 'Signing in…';
  const { error } = await supabase.auth.signInWithPassword({
    email: document.querySelector('#adminEmail').value.trim(),
    password: document.querySelector('#adminPassword').value
  });
  if (error) { authStatus.textContent = error.message; return; }
  loginForm.reset(); authStatus.textContent = '';
  await syncAuthState();
});

document.querySelector('#logoutButton').addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();
  if (error) { uploadStatus.textContent = error.message; return; }
  uploadStatus.textContent = '';
  await syncAuthState();
});

uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { uploadStatus.textContent = 'Please sign in again to upload.'; await syncAuthState(); return; }
  const file = document.querySelector('#mediaFile').files[0];
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) { uploadStatus.textContent = 'File must be 8 MB or smaller.'; return; }
  const allowedTypes = ['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime'];
  if (!allowedTypes.includes(file.type)) { uploadStatus.textContent = 'This image or video type is not supported.'; return; }

  const extension = file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
  const button = uploadForm.querySelector('button[type="submit"]');
  button.disabled = true;
  uploadStatus.textContent = 'Uploading…';
  const { error: storageError } = await supabase.storage.from('anna-gallery').upload(path, file, { contentType: file.type, upsert: false });
  if (storageError) {
    uploadStatus.textContent = `Upload failed: ${storageError.message}`;
    button.disabled = false;
    return;
  }

  const { error: rowError } = await supabase.from('media').insert({
    title: document.querySelector('#mediaTitle').value.trim(),
    storage_path: path,
    mime_type: file.type
  });
  if (rowError) {
    await supabase.storage.from('anna-gallery').remove([path]);
    uploadStatus.textContent = `Could not publish gallery entry: ${rowError.message}`;
    button.disabled = false;
    return;
  }

  uploadForm.reset();
  uploadStatus.textContent = 'Published! This upload is now visible in the public gallery.';
  button.disabled = false;
  await render();
});

supabase.auth.onAuthStateChange(() => { syncAuthState(); });

document.querySelector('#welcomeTap').addEventListener('click', () => {
  welcomeTaps += 1; clearTimeout(tapResetTimer);
  tapResetTimer = setTimeout(() => { welcomeTaps = 0; }, 2500);
  if (welcomeTaps >= 10) {
    welcomeTaps = 0; adminDashboard.hidden = false;
    syncAuthState(); adminDashboard.scrollIntoView({ behavior: 'smooth' });
  }
});
document.querySelector('#hideAdmin').addEventListener('click', () => {
  adminDashboard.hidden = true; document.querySelector('#top').scrollIntoView({ behavior: 'smooth' });
});
document.querySelector('#closeViewer').addEventListener('click', () => imageViewer.close());
imageViewer.addEventListener('click', (event) => { if (event.target === imageViewer) imageViewer.close(); });

render();
syncAuthState();
