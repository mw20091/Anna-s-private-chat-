const CONFIG = window.SUPABASE_CONFIG;
const supabase = window.supabase?.createClient(CONFIG.url, CONFIG.anonKey);
const grid = document.querySelector('#galleryGrid');
const emptyState = document.querySelector('#emptyState');
const adminDashboard = document.querySelector('#adminDashboard');
const signedOutPanel = document.querySelector('#signedOutPanel');
const signedInPanel = document.querySelector('#signedInPanel');
const adminUploadPanel = document.querySelector('#adminUploadPanel');
const authForm = document.querySelector('#authForm');
const authStatus = document.querySelector('#authStatus');
const accountAccessStatus = document.querySelector('#accountAccessStatus');
const uploadForm = document.querySelector('#uploadForm');
const uploadStatus = document.querySelector('#uploadStatus');
const imageViewer = document.querySelector('#imageViewer');
const viewerContent = document.querySelector('#viewerContent');
const viewerDetails = document.querySelector('#viewerDetails');
let authMode = 'login';
let welcomeTaps = 0;
let tapResetTimer;

async function loadMedia() {
  if (!supabase) {
    emptyState.textContent = 'Gallery connection is not configured. Check supabase/config.js.';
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
  const list = document.createElement('div'); list.className = 'comments';
  (comments || []).forEach((comment) => {
    const row = document.createElement('p'); row.className = 'comment';
    const name = document.createElement('strong'); name.textContent = String(comment.name || '');
    row.append(name, document.createTextNode(String(comment.text || ''))); list.appendChild(row);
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
    preview.addEventListener('click', () => openMedia(item, url)); card.appendChild(preview);
    if (item.title) { const title = document.createElement('h3'); title.className = 'media-title'; title.textContent = item.title; card.appendChild(title); }
    const stats = document.createElement('p'); stats.className = 'media-stats';
    stats.textContent = `◉ ${Number(item.views) || 0} views   ♥ ${Number(item.likes) || 0} likes`; card.appendChild(stats);
    if ((item.comments || []).length) card.appendChild(makeComments(item.comments));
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

function openAccount() {
  adminDashboard.hidden = false;
  syncAuthState();
  adminDashboard.scrollIntoView({ behavior: 'smooth' });
}

document.querySelector('#accountLink').addEventListener('click', (event) => {
  event.preventDefault();
  openAccount();
});

function setAuthMode(mode) {
  authMode = mode;
  const isSignup = mode === 'signup';
  document.querySelector('#authHeading').textContent = isSignup ? 'Create account' : 'Sign in';
  document.querySelector('#authSubmit').textContent = isSignup ? 'Sign up' : 'Sign in';
  document.querySelector('#authModeToggle').textContent = isSignup ? 'Already have an account? Sign in' : 'Need an account? Sign up';
  document.querySelector('#authPassword').autocomplete = isSignup ? 'new-password' : 'current-password';
  authStatus.textContent = '';
}

document.querySelector('#authModeToggle').addEventListener('click', () => setAuthMode(authMode === 'login' ? 'signup' : 'login'));

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = document.querySelector('#authEmail').value.trim();
  const password = document.querySelector('#authPassword').value;
  const submit = document.querySelector('#authSubmit');
  submit.disabled = true;
  authStatus.textContent = authMode === 'signup' ? 'Creating account…' : 'Signing in…';
  try {
    if (!supabase) throw new Error('Supabase is not configured.');
    if (authMode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
      if (error) throw error;
      if (!data.session) {
        authStatus.textContent = 'Account created. Check your email to confirm it, then sign in. Enable email signup in Supabase Authentication settings.';
      } else {
        authStatus.textContent = 'Account created. It is a standard user account; admin access must be granted separately by UID.';
        await syncAuthState();
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      authForm.reset(); authStatus.textContent = '';
      await syncAuthState();
    }
  } catch (error) {
    authStatus.textContent = error.message || 'Authentication failed.';
  } finally {
    submit.disabled = false;
  }
});

async function syncAuthState() {
  if (!supabase) return;
  const { data: { session } } = await supabase.auth.getSession();
  const isSignedIn = Boolean(session);
  signedOutPanel.hidden = isSignedIn;
  signedInPanel.hidden = !isSignedIn;
  adminUploadPanel.hidden = true;
  if (!session) return;

  document.querySelector('#accountUser').textContent = `Signed in as ${session.user.email} · UID ${session.user.id}`;
  const { data: isAdmin, error } = await supabase.rpc('is_gallery_admin');
  if (error) {
    accountAccessStatus.textContent = `Signed in, but admin status could not be checked. Apply supabase/schema.sql in the Supabase SQL Editor. ${error.message}`;
    return;
  }
  if (isAdmin) {
    accountAccessStatus.textContent = 'Admin access verified. You can publish to the public gallery.';
    adminUploadPanel.hidden = false;
  } else {
    accountAccessStatus.textContent = 'You are signed in as a regular user. Your account can browse, but cannot upload. An administrator must add your UID to public.gallery_admins.';
  }
}

document.querySelector('#logoutButton').addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();
  if (error) { accountAccessStatus.textContent = error.message; return; }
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
  button.disabled = true; uploadStatus.textContent = 'Uploading…';
  try {
    const { error: storageError } = await supabase.storage.from('anna-gallery').upload(path, file, { contentType: file.type, upsert: false });
    if (storageError) throw storageError;
    const { error: rowError } = await supabase.from('media').insert({ title: document.querySelector('#mediaTitle').value.trim(), storage_path: path, mime_type: file.type });
    if (rowError) {
      await supabase.storage.from('anna-gallery').remove([path]);
      throw rowError;
    }
    uploadForm.reset(); uploadStatus.textContent = 'Published! This upload is now visible in the public gallery.';
    await render();
  } catch (error) {
    uploadStatus.textContent = `Upload failed: ${error.message || 'Please try again.'}`;
  } finally {
    button.disabled = false;
  }
});

supabase?.auth.onAuthStateChange(() => { setTimeout(syncAuthState, 0); });

document.querySelector('#welcomeTap').addEventListener('click', () => {
  welcomeTaps += 1; clearTimeout(tapResetTimer);
  tapResetTimer = setTimeout(() => { welcomeTaps = 0; }, 2500);
  if (welcomeTaps >= 10) { welcomeTaps = 0; openAccount(); }
});
document.querySelector('#hideAdmin').addEventListener('click', () => {
  adminDashboard.hidden = true; document.querySelector('#top').scrollIntoView({ behavior: 'smooth' });
});
document.querySelector('#closeViewer').addEventListener('click', () => imageViewer.close());
imageViewer.addEventListener('click', (event) => { if (event.target === imageViewer) imageViewer.close(); });

render();
syncAuthState();
