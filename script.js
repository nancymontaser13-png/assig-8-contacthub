const $ = id => document.getElementById(id);
const form = $('form'), dialog = $('dialog');
let contacts = [];
let editId = null;
let photo = '';

try { contacts = JSON.parse(localStorage.getItem('contacts')) || []; } catch {}

// يمنع إدخال HTML من المستخدم
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function save() {
  try { localStorage.setItem('contacts', JSON.stringify(contacts)); } catch {}
  render();
}

const avatar = c => c.photo
  ? `<img class="avatar-img" src="${esc(c.photo)}" alt="">`
  : `<span class="avatar-img">${esc(c.name.charAt(0).toUpperCase())}</span>`;

function render() {
  const q = $('search').value.trim().toLowerCase();
  const shown = contacts.filter(c =>
    [c.name, c.phone, c.email].some(v => (v || '').toLowerCase().includes(q)));

  $('count').textContent = contacts.length;
  $('statTotal').textContent = contacts.length;
  $('statFav').textContent = contacts.filter(c => c.fav).length;
  $('statEmg').textContent = contacts.filter(c => c.emg).length;

  $('list').innerHTML = shown.map(c => `
    <div class="card" data-id="${c.id}">
      <div class="who">
        ${avatar(c)}
        <div>
          <strong>${esc(c.name)}</strong><br>
          <a href="tel:${esc(c.phone)}">${esc(c.phone)}</a>
          ${c.email ? `<br><small>${esc(c.email)}</small>` : ''}
          ${c.address ? `<br><small>${esc(c.address)}</small>` : ''}
          ${c.group ? `<br><span class="tag">${esc(c.group)}</span>` : ''}
          ${c.notes ? `<br><small>${esc(c.notes)}</small>` : ''}
        </div>
      </div>
      <div>
        <button class="ghost ${c.fav ? 'on-fav' : ''}" data-act="fav" aria-label="Favorite"><i class="fa-solid fa-star"></i></button>
        <button class="ghost ${c.emg ? 'on-emg' : ''}" data-act="emg" aria-label="Emergency"><i class="fa-solid fa-heart-pulse"></i></button>
        <button class="ghost" data-act="edit" aria-label="Edit"><i class="fa-solid fa-pen"></i></button>
        <button class="ghost" data-act="del" aria-label="Delete"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`).join('') || `
    <div class="no-data">
      <span class="icon"><i class="fa-solid fa-address-book"></i></span>
      <p>No contacts found</p>
      <p>${contacts.length ? 'Try a different search' : 'Click "Add Contact" to get started'}</p>
    </div>`;

  side('favList', 'fav', 'No favorites yet');
  side('emgList', 'emg', 'No emergency contacts');
}

function side(id, key, emptyText) {
  $(id).innerHTML = contacts.filter(c => c[key]).map(c =>
    `<li><span>${esc(c.name)}</span><a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></li>`
  ).join('') || `<li class="empty">${emptyText}</li>`;
}

function showPhoto(src) {
  photo = src || '';
  $('photoPreview').innerHTML = photo
    ? `<img src="${esc(photo)}" alt="">`
    : '<i class="fa-solid fa-user"></i>';
}

// تصغير الصورة قبل الحفظ عشان localStorage محدود
function resize(file) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const s = 160, r = Math.max(s / img.width, s / img.height);
      const cv = document.createElement('canvas');
      cv.width = cv.height = s;
      cv.getContext('2d').drawImage(img, (s - img.width * r) / 2, (s - img.height * r) / 2, img.width * r, img.height * r);
      URL.revokeObjectURL(img.src);
      resolve(cv.toDataURL('image/jpeg', 0.8));
    };
    img.src = URL.createObjectURL(file);
  });
}

function openForm(contact) {
  form.reset();
  editId = contact?.id ?? null;
  $('formTitle').textContent = contact ? 'Edit Contact' : 'Add New Contact';
  showPhoto(contact?.photo);
  if (contact) {
    for (const k of ['name', 'phone', 'email', 'address', 'group', 'notes']) form.elements[k].value = contact[k] || '';
    form.elements.fav.checked = contact.fav;
    form.elements.emg.checked = contact.emg;
  }
  dialog.showModal();
}

$('addBtn').onclick = () => openForm();
$('cancel').onclick = $('closeBtn').onclick = () => dialog.close();
$('search').oninput = render;
$('photoBtn').onclick = () => $('photoInput').click();
$('photoInput').onchange = async e => {
  const f = e.target.files[0];
  if (f) showPhoto(await resize(f));
  e.target.value = '';
};

form.onsubmit = e => {
  e.preventDefault();
  const el = form.elements;
  const name = el.name.value.trim();
  if (!name) return el.name.focus();
  const data = {
    id: editId ?? Date.now(),
    name,
    phone: el.phone.value.trim(),
    email: el.email.value.trim(),
    address: el.address.value.trim(),
    group: el.group.value,
    notes: el.notes.value.trim(),
    photo,
    fav: el.fav.checked,
    emg: el.emg.checked
  };
  contacts = editId === null
    ? [...contacts, data]
    : contacts.map(c => c.id === editId ? data : c);
  dialog.close();
  save();
};

$('list').onclick = e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const c = contacts.find(x => x.id === Number(btn.closest('.card').dataset.id));
  const act = btn.dataset.act;
  if (act === 'edit') return openForm(c);
  if (act === 'del') {
    if (!confirm(`Delete ${c.name}?`)) return;
    contacts = contacts.filter(x => x !== c);
  } else {
    c[act] = !c[act];
  }
  save();
};

render();
