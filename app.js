const STORAGE_KEY = 'anna-fan-page-media';
const dialog = document.querySelector('#adminDialog');
const form = document.querySelector('#adminForm');
const fileInput = document.querySelector('#mediaFile');
const titleInput = document.querySelector('#mediaTitle');
const grid = document.querySelector('#galleryGrid');
const emptyState = document.querySelector('#emptyState');

function loadMedia() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function saveMedia(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function render() {
  const media = loadMedia();
  grid.innerHTML = '';
  emptyState.hidden = media.length > 0;

  media.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'media-card';

    if (item.type.startsWith('video/')) {
      const video = document.createElement('video');
      video.src = item.data;
      video.controls = true;
      card.appendChild(video);
    } else {
      const image = document.createElement('img');
      image.src = item.data;
      image.alt = item.title || 'Uploaded image';
      card.appendChild(image);
    }

    if (item.title) {
      const label = document.createElement('span');
      label.textContent = item.title;
      card.appendChild(label);
    }
    grid.appendChild(card);
  });
}

function openDialog() { dialog.showModal(); }
document.querySelector('#adminToggle').addEventListener('click', openDialog);
document.querySelector('#addMediaButton').addEventListener('click', openDialog);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const file = fileInput.files[0];
  if (!file) return;

  if (file.size > 8 * 1024 * 1024) {
    alert('Please choose a file smaller than 8 MB for browser storage.');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const media = loadMedia();
    media.unshift({ data: reader.result, type: file.type, title: titleInput.value.trim() });
    try {
      saveMedia(media);
      form.reset();
      dialog.close();
      render();
    } catch {
      alert('Storage is full. Remove some media or add server storage.');
    }
  };
  reader.readAsDataURL(file);
});

render();
