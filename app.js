const STORAGE_KEY = 'anna-fan-page-media';
const form = document.querySelector('#adminForm');
const fileInput = document.querySelector('#mediaFile');
const titleInput = document.querySelector('#mediaTitle');
const viewsInput = document.querySelector('#mediaViews');
const likesInput = document.querySelector('#mediaLikes');
const commentsInput = document.querySelector('#mediaComments');
const grid = document.querySelector('#galleryGrid');
const emptyState = document.querySelector('#emptyState');
const uploadStatus = document.querySelector('#uploadStatus');
const manageList = document.querySelector('#manageList');
const adminDashboard = document.querySelector('#adminDashboard');
const imageViewer = document.querySelector('#imageViewer');
const viewerContent = document.querySelector('#viewerContent');
const viewerDetails = document.querySelector('#viewerDetails');
let welcomeTaps = 0;
let tapResetTimer;

function loadMedia() {
  try {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    return items.map((item) => ({
      ...item,
      views: Number.isFinite(Number(item.views)) ? Number(item.views) : 0,
      likes: Number.isFinite(Number(item.likes)) ? Number(item.likes) : 0,
      comments: Array.isArray(item.comments) ? item.comments : []
    }));
  } catch { return []; }
}

function saveMedia(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function parseComments(text) {
  return text.split('\n').map((line) => {
    const separator = line.indexOf('|');
    if (separator < 0) return null;
    const name = line.slice(0, separator).trim();
    const text = line.slice(separator + 1).trim();
    return name && text ? { name, text } : null;
  }).filter(Boolean).slice(0, 100);
}

function commentsText(comments) {
  return comments.map((comment) => `${comment.name} | ${comment.text}`).join('\n');
}

function makeComments(comments) {
  const list = document.createElement('div');
  list.className = 'comments';
  comments.forEach((comment) => {
    const row = document.createElement('p');
    row.className = 'comment';
    const name = document.createElement('strong');
    name.textContent = comment.name;
    const text = document.createTextNode(comment.text);
    row.append(name, text);
    list.appendChild(row);
  });
  return list;
}

function render() {
  const media = loadMedia();
  grid.replaceChildren();
  emptyState.hidden = media.length > 0;

  media.forEach((item, index) => {
    const card = document.createElement('article');
    card.className = 'media-card';
    const preview = document.createElement('button');
    preview.className = 'media-preview';
    preview.type = 'button';
    preview.setAttribute('aria-label', `View ${item.title || 'uploaded media'}`);
    if (item.type.startsWith('video/')) {
      const video = document.createElement('video');
      video.src = item.data;
      video.muted = true;
      video.preload = 'metadata';
      preview.appendChild(video);
    } else {
      const image = document.createElement('img');
      image.src = item.data;
      image.alt = item.title || 'Uploaded image';
      preview.appendChild(image);
    }
    preview.addEventListener('click', () => openMedia(index));
    card.appendChild(preview);

    if (item.title) {
      const title = document.createElement('h3');
      title.className = 'media-title';
      title.textContent = item.title;
      card.appendChild(title);
    }
    const stats = document.createElement('p');
    stats.className = 'media-stats';
    stats.textContent = `◉ ${item.views} views   ♥ ${item.likes} likes`;
    card.appendChild(stats);
    if (item.comments.length) {
      card.appendChild(makeComments(item.comments));
      const note = document.createElement('p');
      note.className = 'comment-note';
      note.textContent = 'Comments added by the page admin';
      card.appendChild(note);
    }
    grid.appendChild(card);
  });
  if (!adminDashboard.hidden) renderManager(media);
}

function openMedia(index) {
  const media = loadMedia();
  const item = media[index];
  if (!item) return;
  item.views += 1;
  media[index] = item;
  saveMedia(media);

  viewerContent.replaceChildren();
  if (item.type.startsWith('video/')) {
    const video = document.createElement('video');
    video.src = item.data;
    video.controls = true;
    video.autoplay = true;
    viewerContent.appendChild(video);
  } else {
    const image = document.createElement('img');
    image.src = item.data;
    image.alt = item.title || 'Uploaded image';
    viewerContent.appendChild(image);
  }
  viewerDetails.replaceChildren();
  const heading = document.createElement('h3');
  heading.textContent = item.title || 'Anna’s gallery';
  const stats = document.createElement('p');
  stats.className = 'media-stats';
  stats.textContent = `◉ ${item.views} views   ♥ ${item.likes} likes`;
  viewerDetails.append(heading, stats);
  if (item.comments.length) {
    viewerDetails.appendChild(makeComments(item.comments));
    const note = document.createElement('p');
    note.className = 'comment-note';
    note.textContent = 'Comments added by the page admin';
    viewerDetails.appendChild(note);
  }
  imageViewer.showModal();
  render();
}

function renderManager(media = loadMedia()) {
  manageList.replaceChildren();
  if (!media.length) {
    const empty = document.createElement('p');
    empty.className = 'manage-empty';
    empty.textContent = 'No uploads to manage yet.';
    manageList.appendChild(empty);
    return;
  }

  media.forEach((item) => {
    const index = media.indexOf(item);
    const editor = document.createElement('form');
    editor.className = 'manage-item';
    const heading = document.createElement('h4');
    heading.textContent = item.title || `Upload ${index + 1}`;
    editor.appendChild(heading);

    const titleLabel = document.createElement('label');
    titleLabel.textContent = 'Title';
    const title = document.createElement('input');
    title.type = 'text'; title.maxLength = 80; title.value = item.title || '';
    titleLabel.appendChild(title);
    editor.appendChild(titleLabel);

    const fields = document.createElement('div');
    fields.className = 'number-fields';
    [['Views', 'views'], ['Likes', 'likes']].forEach(([labelText, key]) => {
      const wrapper = document.createElement('div');
      const label = document.createElement('label');
      label.textContent = labelText;
      const input = document.createElement('input');
      input.type = 'number'; input.min = '0'; input.max = '1000000000'; input.value = item[key]; input.required = true;
      label.appendChild(input); wrapper.appendChild(label); fields.appendChild(wrapper);
    });
    editor.appendChild(fields);

    const commentLabel = document.createElement('label');
    commentLabel.textContent = 'Comments: one per line, name | comment (maximum 100)';
    const comments = document.createElement('textarea');
    comments.rows = 4; comments.value = commentsText(item.comments);
    commentLabel.appendChild(comments); editor.appendChild(commentLabel);

    const saveButton = document.createElement('button');
    saveButton.type = 'submit'; saveButton.textContent = 'Save changes';
    editor.appendChild(saveButton);
    editor.addEventListener('submit', (event) => {
      event.preventDefault();
      const current = loadMedia();
      if (!current[index]) return;
      const numberInputs = fields.querySelectorAll('input');
      current[index].title = title.value.trim();
      current[index].views = Math.max(0, Number(numberInputs[0].value) || 0);
      current[index].likes = Math.max(0, Number(numberInputs[1].value) || 0);
      current[index].comments = parseComments(comments.value);
      saveMedia(current);
      render();
      uploadStatus.textContent = 'Changes saved in this browser.';
    });
    manageList.appendChild(editor);
  });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const file = fileInput.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
    uploadStatus.textContent = 'Choose an image or video file.';
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    uploadStatus.textContent = 'Please choose a file smaller than 8 MB for browser storage.';
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const media = loadMedia();
    media.unshift({
      data: reader.result,
      type: file.type,
      title: titleInput.value.trim(),
      views: Math.max(0, Number(viewsInput.value) || 0),
      likes: Math.max(0, Number(likesInput.value) || 0),
      comments: parseComments(commentsInput.value)
    });
    try {
      saveMedia(media);
      form.reset();
      viewsInput.value = '0';
      likesInput.value = '0';
      uploadStatus.textContent = 'Upload saved in this browser’s gallery.';
      render();
    } catch {
      uploadStatus.textContent = 'Browser storage is full. Use a smaller file or connect server storage.';
    }
  };
  reader.onerror = () => { uploadStatus.textContent = 'Could not read the file. Please try again.'; };
  reader.readAsDataURL(file);
});

document.querySelector('#welcomeTap').addEventListener('click', () => {
  welcomeTaps += 1;
  clearTimeout(tapResetTimer);
  tapResetTimer = setTimeout(() => { welcomeTaps = 0; }, 2500);
  if (welcomeTaps >= 10) {
    welcomeTaps = 0;
    adminDashboard.hidden = false;
    renderManager();
    adminDashboard.scrollIntoView({ behavior: 'smooth' });
  }
});

document.querySelector('#hideAdmin').addEventListener('click', () => {
  adminDashboard.hidden = true;
  document.querySelector('#top').scrollIntoView({ behavior: 'smooth' });
});
document.querySelector('#closeViewer').addEventListener('click', () => imageViewer.close());
imageViewer.addEventListener('click', (event) => {
  if (event.target === imageViewer) imageViewer.close();
});

render();
