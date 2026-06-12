import { getColorSuggestions, normalizeHex } from './colorTheory.js';

const state = {
  gridSize: 8,
  imageSize: 512,
  colors: [],
  selectedIndex: null,
  pendingColor: null,
  canOverwrite: false,
};

const els = {
  gridSize: document.getElementById('gridSize'),
  imageSize: document.getElementById('imageSize'),
  applyGridBtn: document.getElementById('applyGridBtn'),
  paletteGrid: document.getElementById('paletteGrid'),
  loadBtn: document.getElementById('loadBtn'),
  saveBtn: document.getElementById('saveBtn'),
  uploadBtn: document.getElementById('uploadBtn'),
  downloadJsonBtn: document.getElementById('downloadJsonBtn'),
  downloadPngBtn: document.getElementById('downloadPngBtn'),
  fileInput: document.getElementById('fileInput'),
  status: document.getElementById('status'),
  applyHint: document.getElementById('applyHint'),
  selectedSwatch: document.getElementById('selectedSwatch'),
  selectedHex: document.getElementById('selectedHex'),
  suggestions: document.getElementById('suggestions'),
};

function setStatus(message, type = 'info') {
  els.status.textContent = message;
  els.status.dataset.type = type;
}

function resizeColors(size) {
  const total = size * size;
  const next = [...state.colors];
  while (next.length < total) next.push('#808080');
  state.colors = next.slice(0, total);
  state.gridSize = size;
}

function serializePalette() {
  return {
    gridSize: state.gridSize,
    imageSize: state.imageSize,
    colors: state.colors.map(normalizeHex),
  };
}

function applyPaletteData(data) {
  const gridSize = Math.max(1, Math.min(16, Number(data.gridSize) || 8));
  const imageSize = Math.max(16, Math.min(4096, Number(data.imageSize) || 512));
  state.gridSize = gridSize;
  state.imageSize = imageSize;
  els.gridSize.value = gridSize;
  els.imageSize.value = imageSize;

  const total = gridSize * gridSize;
  const incoming = Array.isArray(data.colors) ? data.colors : [];
  state.colors = Array.from({ length: total }, (_, i) => normalizeHex(incoming[i] || '#808080'));
  state.selectedIndex = null;
  state.pendingColor = null;
  render();
}

function renderPaletteGrid() {
  els.paletteGrid.style.gridTemplateColumns = `repeat(${state.gridSize}, 1fr)`;
  els.paletteGrid.innerHTML = '';

  state.colors.forEach((color, index) => {
    const cell = document.createElement('div');
    cell.className = 'palette-cell';
    if (state.selectedIndex === index) cell.classList.add('selected');
    if (state.pendingColor) cell.classList.add('apply-ready');

    const preview = document.createElement('button');
    preview.type = 'button';
    preview.className = 'cell-preview';
    preview.style.backgroundColor = color;
    preview.title = `Block ${index + 1}`;
    preview.addEventListener('click', () => onCellClick(index));

    const picker = document.createElement('input');
    picker.type = 'color';
    picker.value = normalizeHex(color);
    picker.title = `Pick colour for block ${index + 1}`;
    picker.addEventListener('input', (e) => {
      state.colors[index] = normalizeHex(e.target.value);
      preview.style.backgroundColor = state.colors[index];
      if (state.selectedIndex === index) updateTheoryPanel();
    });
    picker.addEventListener('click', (e) => e.stopPropagation());

    const label = document.createElement('span');
    label.className = 'cell-label';
    label.textContent = color.toUpperCase();

    cell.append(preview, picker, label);
    els.paletteGrid.appendChild(cell);
  });
}

function updateTheoryPanel() {
  const index = state.selectedIndex;
  if (index === null) {
    els.selectedSwatch.style.backgroundColor = 'transparent';
    els.selectedHex.textContent = '—';
    els.suggestions.innerHTML = '<p class="empty">Select a palette block to see suggestions.</p>';
    return;
  }

  const color = state.colors[index];
  els.selectedSwatch.style.backgroundColor = color;
  els.selectedHex.textContent = color.toUpperCase();

  const groups = getColorSuggestions(color);
  els.suggestions.innerHTML = '';

  groups.forEach((group) => {
    const section = document.createElement('div');
    section.className = 'suggestion-group';

    const title = document.createElement('h3');
    title.textContent = group.name;
    section.appendChild(title);

    const row = document.createElement('div');
    row.className = 'suggestion-row';

    group.colors.forEach((suggested) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'suggestion-swatch';
      btn.style.backgroundColor = suggested;
      btn.title = suggested.toUpperCase();
      btn.addEventListener('click', () => armColor(suggested));
      row.appendChild(btn);
    });

    section.appendChild(row);
    els.suggestions.appendChild(section);
  });
}

function armColor(hex) {
  state.pendingColor = normalizeHex(hex);
  els.applyHint.hidden = false;
  setStatus('Click on a palette block to apply this colour');
  renderPaletteGrid();
}

function onCellClick(index) {
  if (state.pendingColor) {
    state.colors[index] = state.pendingColor;
    state.pendingColor = null;
    els.applyHint.hidden = true;
    setStatus(`Applied colour to block ${index + 1}`);
    state.selectedIndex = index;
    render();
    return;
  }

  state.selectedIndex = index;
  setStatus(`Selected block ${index + 1}`);
  render();
}

function render() {
  renderPaletteGrid();
  updateTheoryPanel();
}

async function detectOverwriteMode() {
  try {
    const res = await fetch('/api/palette');
    const mode = res.headers.get('X-Palette-Mode');
    state.canOverwrite = mode === 'local';
  } catch {
    state.canOverwrite = false;
  }

  els.saveBtn.hidden = !state.canOverwrite;
}

async function loadFromApi() {
  const res = await fetch('/api/palette');
  if (!res.ok) throw new Error('Could not load palette.json');
  const data = await res.json();
  applyPaletteData(data);
  setStatus('Loaded palette from palette.json', 'success');
}

async function saveToApi() {
  const res = await fetch('/api/palette', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(serializePalette(), null, 2),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Save failed');
  }

  setStatus('Saved to palette.json', 'success');
}

function downloadJson() {
  const blob = new Blob([JSON.stringify(serializePalette(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'palette.json';
  a.click();
  URL.revokeObjectURL(url);
  setStatus('Downloaded palette.json', 'success');
}

function exportPng() {
  const size = state.imageSize;
  const n = state.gridSize;
  const block = size / n;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  state.colors.forEach((color, i) => {
    const col = i % n;
    const row = Math.floor(i / n);
    ctx.fillStyle = normalizeHex(color);
    ctx.fillRect(col * block, row * block, block, block);
  });

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `palette-${n}x${n}-${size}px.png`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus(`Downloaded ${n}×${n} PNG at ${size}px`, 'success');
  }, 'image/png');
}

function handleUpload(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      applyPaletteData(data);
      setStatus(`Loaded ${file.name}`, 'success');
    } catch {
      setStatus('Invalid JSON palette file', 'error');
    }
  };
  reader.readAsText(file);
}

els.applyGridBtn.addEventListener('click', () => {
  const size = Math.max(1, Math.min(16, Number(els.gridSize.value) || 8));
  const imageSize = Math.max(16, Math.min(4096, Number(els.imageSize.value) || 512));
  els.gridSize.value = size;
  els.imageSize.value = imageSize;
  state.imageSize = imageSize;
  resizeColors(size);
  state.selectedIndex = null;
  render();
  setStatus(`Grid set to ${size}×${size}`);
});

els.loadBtn.addEventListener('click', async () => {
  try {
    await loadFromApi();
  } catch (err) {
    setStatus(err.message, 'error');
  }
});

els.saveBtn.addEventListener('click', async () => {
  try {
    await saveToApi();
  } catch (err) {
    setStatus(err.message, 'error');
  }
});

els.uploadBtn.addEventListener('click', () => els.fileInput.click());

els.fileInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (file) handleUpload(file);
  e.target.value = '';
});

els.downloadJsonBtn.addEventListener('click', downloadJson);
els.downloadPngBtn.addEventListener('click', exportPng);

async function init() {
  resizeColors(state.gridSize);
  await detectOverwriteMode();

  try {
    await loadFromApi();
  } catch {
    render();
    setStatus('No palette.json found — using defaults. Upload or edit to begin.');
  }
}

init();
