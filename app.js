let currentFilter = 'all';
let allPredictions = [];

// ---- Load feed ----

async function loadPredictions() {
  const list = document.getElementById('feed-list');

  const { data, error } = await db
    .from('predictions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    list.innerHTML = `<div class="error-msg">Failed to load predictions: ${error.message}</div>`;
    return;
  }

  allPredictions = data || [];
  renderFeed();
}

function renderFeed() {
  const list = document.getElementById('feed-list');
  const filtered = currentFilter === 'all'
    ? allPredictions
    : allPredictions.filter(p => p.verdict === currentFilter);

  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty-state">No predictions here yet. Be bold.</div>`;
    return;
  }

  list.innerHTML = filtered.map(p => cardHTML(p)).join('');
}

function cardHTML(p) {
  const verdict = p.verdict || 'pending';
  const date = new Date(p.created_at).toLocaleDateString('en-CA', {
    year: 'numeric', month: 'short', day: 'numeric'
  });

  const badge = verdict === 'pending'
    ? `<span class="verdict-badge pending">Pending</span>`
    : verdict === 'correct'
      ? `<span class="verdict-badge correct">✅ Correct</span>`
      : `<span class="verdict-badge wrong">❌ Wrong</span>`;

  const actions = verdict === 'pending' ? `
    <div class="verdict-actions">
      <button class="verdict-btn correct" onclick="setVerdict('${p.id}', 'correct')">✅ Correct</button>
      <button class="verdict-btn wrong"   onclick="setVerdict('${p.id}', 'wrong')">❌ Wrong</button>
    </div>` : `
    <button class="verdict-btn" onclick="clearVerdict('${p.id}')" style="font-size:0.75rem;color:#555">Undo</button>`;

  return `
    <div class="card ${verdict}" id="card-${p.id}">
      <div class="card-meta">
        <span class="card-author">${escapeHTML(p.author)}</span>
        <span class="card-date">${date}</span>
      </div>
      <div class="card-text">${escapeHTML(p.prediction)}</div>
      <div class="card-footer">
        ${badge}
        ${actions}
      </div>
    </div>`;
}

// ---- Filters ----

function setFilter(filter, btn) {
  currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderFeed();
}

// ---- Verdicts ----

async function setVerdict(id, verdict) {
  const { error } = await db
    .from('predictions')
    .update({ verdict })
    .eq('id', id);

  if (error) { alert('Failed to update verdict: ' + error.message); return; }

  const p = allPredictions.find(x => x.id === id);
  if (p) p.verdict = verdict;
  renderFeed();
}

async function clearVerdict(id) {
  const { error } = await db
    .from('predictions')
    .update({ verdict: 'pending' })
    .eq('id', id);

  if (error) { alert('Failed to clear verdict: ' + error.message); return; }

  const p = allPredictions.find(x => x.id === id);
  if (p) p.verdict = 'pending';
  renderFeed();
}

// ---- New prediction modal ----

function openModal() {
  document.getElementById('modal').classList.add('open');
  document.getElementById('author').focus();
}

function closeModal() {
  document.getElementById('modal').classList.remove('open');
  document.getElementById('modal-error').style.display = 'none';
}

document.getElementById('modal').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

async function submitPrediction() {
  const author = document.getElementById('author').value.trim();
  const prediction = document.getElementById('prediction').value.trim();
  const errEl = document.getElementById('modal-error');
  const btn = document.getElementById('submit-btn');

  errEl.style.display = 'none';

  if (!author) { showModalError('Enter your name.'); return; }
  if (!prediction) { showModalError('Write your prediction.'); return; }

  btn.disabled = true;
  btn.textContent = 'Submitting…';

  const { data, error } = await db
    .from('predictions')
    .insert([{ author, prediction, verdict: 'pending' }])
    .select()
    .single();

  btn.disabled = false;
  btn.textContent = 'Submit';

  if (error) { showModalError('Failed to save: ' + error.message); return; }

  allPredictions.unshift(data);
  closeModal();
  document.getElementById('author').value = '';
  document.getElementById('prediction').value = '';
  currentFilter = 'all';
  document.querySelectorAll('.filter-btn').forEach((b, i) => {
    b.classList.toggle('active', i === 0);
  });
  renderFeed();
}

function showModalError(msg) {
  const el = document.getElementById('modal-error');
  el.textContent = msg;
  el.style.display = 'block';
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---- Init ----
loadPredictions();
