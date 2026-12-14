/* FreshKeep desktop frontend
   Plain HTML, CSS and JavaScript. Data is stored in this browser via localStorage.
   This is a frontend demo: it does not send real push notifications or sync between devices.
*/

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const STORAGE_KEY = 'freshkeep-desktop-v1';

const app = {
  page: 'dashboard',
  inventorySearch: '',
  inventoryFilter: 'all',
  categoryFilter: 'all',
  selectedMemberId: null,
  selectedIngredientIds: null,
  selectedFamilyIds: null,
  selectedImage: '',
  editingFoodId: null,
  editingMemberId: null,
};

const today = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
const dateOffset = (days) => {
  const d = today(); d.setDate(d.getDate() + days);
  return toDateInput(d);
};
const toDateInput = (date) => {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
};
const parseDate = (value) => {
  if (!value) return null;
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const dayDiff = (value) => {
  const d = parseDate(value);
  if (!d) return 999;
  return Math.round((d.getTime() - today().getTime()) / 86400000);
};
const thaiDate = (value, options = {}) => {
  const d = parseDate(value);
  if (!d) return '—';
  return new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', ...options }).format(d);
};
const number = (value) => new Intl.NumberFormat('th-TH').format(value);
const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const initialData = () => ({
  foods: [
    { id: 'f-chicken', name: 'อกไก่สด', category: 'เนื้อสัตว์', quantity: '2 แพ็ก', recordedAt: dateOffset(-2), expiryDate: dateOffset(1), emoji: '🍗', note: 'แบ่งแช่ช่องเย็น', image: '' },
    { id: 'f-milk', name: 'นมวัว', category: 'นมและผลิตภัณฑ์', quantity: '1 กล่อง', recordedAt: dateOffset(-1), expiryDate: dateOffset(2), emoji: '🥛', note: '', image: '' },
    { id: 'f-eggs', name: 'ไข่ไก่', category: 'ไข่', quantity: '10 ฟอง', recordedAt: dateOffset(-3), expiryDate: dateOffset(4), emoji: '🥚', note: '', image: '' },
    { id: 'f-tomato', name: 'มะเขือเทศ', category: 'ผัก', quantity: '5 ลูก', recordedAt: dateOffset(-1), expiryDate: dateOffset(6), emoji: '🍅', note: '', image: '' },
    { id: 'f-spinach', name: 'ผักโขม', category: 'ผัก', quantity: '1 ถุง', recordedAt: dateOffset(-1), expiryDate: dateOffset(7), emoji: '🥬', note: '', image: '' },
    { id: 'f-shrimp', name: 'กุ้งสด', category: 'อาหารทะเล', quantity: '300 กรัม', recordedAt: dateOffset(-2), expiryDate: dateOffset(2), emoji: '🦐', note: 'เก็บในช่องแช่แข็ง', image: '' },
    { id: 'f-bread', name: 'ขนมปังโฮลวีต', category: 'เบเกอรี่', quantity: '1 ถุง', recordedAt: dateOffset(-4), expiryDate: dateOffset(9), emoji: '🍞', note: '', image: '' },
  ],
  members: [
    { id: 'm-dad', name: 'คุณพ่อ', relation: 'พ่อ', avatar: 'พ', color: 'mint', allergies: [], conditions: ['ความดันสูง'] },
    { id: 'm-mom', name: 'คุณแม่', relation: 'แม่', avatar: 'ม', color: 'peach', allergies: ['ถั่วลิสง'], conditions: [] },
    { id: 'm-me', name: 'ฉัน', relation: 'ตัวเอง', avatar: 'ค', color: 'lavender', allergies: [], conditions: [] },
    { id: 'm-bee', name: 'น้องบี', relation: 'น้อง', avatar: 'บ', color: 'rose', allergies: ['อาหารทะเล'], conditions: [] },
  ],
  settings: { reminderDays: 3, reminderTime: '08:00' },
});

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return initialData();
    const data = JSON.parse(saved);
    return {
      foods: Array.isArray(data.foods) ? data.foods : initialData().foods,
      members: Array.isArray(data.members) ? data.members : initialData().members,
      settings: { reminderDays: 3, reminderTime: '08:00', ...(data.settings || {}) },
    };
  } catch (error) {
    console.warn('Unable to read FreshKeep local data:', error);
    return initialData();
  }
}
let db = loadData();

function saveData() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); }
  catch (error) { showToast('บันทึกข้อมูลไม่สำเร็จ พื้นที่จัดเก็บอาจเต็ม', 'error'); console.error(error); }
  updateSidebarCount();
}

const recipes = [
  { id: 'r-basil', name: 'กะเพราไก่ไข่ดาว', emoji: '🍳', tint: '', description: 'เมนูจานเดียว ทำง่าย ใช้วัตถุดิบที่มีในครัว', ingredients: ['อกไก่', 'ไข่ไก่'], extras: ['ใบกะเพรา', 'กระเทียม'], minutes: 20, allergens: [], flags: [], steps: ['สับกระเทียมและหั่นอกไก่เป็นชิ้นพอดีคำ', 'ผัดกระเทียมกับไก่จนสุก', 'ปรุงรสตามชอบ ใส่ใบกะเพรา แล้วเสิร์ฟพร้อมไข่ดาว'] },
  { id: 'r-omelette', name: 'ไข่เจียวมะเขือเทศ', emoji: '🍅', tint: 'orange-bg', description: 'เมนูเบา ๆ ใช้ไข่และมะเขือเทศที่ใกล้หมดอายุ', ingredients: ['ไข่ไก่', 'มะเขือเทศ'], extras: ['ต้นหอม'], minutes: 12, allergens: ['ไข่'], flags: [], steps: ['หั่นมะเขือเทศเป็นชิ้นเล็ก', 'ตีไข่ให้เข้ากันแล้วใส่มะเขือเทศ', 'ทอดด้วยไฟกลางจนสุกทั่ว'] },
  { id: 'r-salad', name: 'สลัดไข่ต้มผักสด', emoji: '🥗', tint: 'blue-bg', description: 'สดชื่น เหมาะกับมื้อกลางวันและใช้ผักในตู้เย็น', ingredients: ['ไข่ไก่', 'ผักโขม', 'มะเขือเทศ'], extras: ['ผักสลัด', 'น้ำสลัด'], minutes: 15, allergens: ['ไข่'], flags: [], steps: ['ต้มไข่ให้สุกตามต้องการ', 'ล้างผักและหั่นมะเขือเทศ', 'จัดใส่จานและเสิร์ฟพร้อมน้ำสลัด'] },
  { id: 'r-soup', name: 'ต้มยำกุ้งน้ำใส', emoji: '🍲', tint: 'pink-bg', description: 'ซุปรสจัดจ้าน ใช้กุ้งสดและมะเขือเทศ', ingredients: ['กุ้งสด', 'มะเขือเทศ'], extras: ['ตะไคร้', 'ข่า', 'ใบมะกรูด'], minutes: 25, allergens: ['อาหารทะเล'], flags: ['รสจัด'], steps: ['ต้มน้ำพร้อมสมุนไพรให้เดือด', 'ใส่กุ้งและมะเขือเทศ ต้มจนกุ้งสุก', 'ปรุงรสและปิดไฟ'] },
  { id: 'r-toast', name: 'โทสต์ไข่คน', emoji: '🍞', tint: 'orange-bg', description: 'อาหารเช้าทำไว ใช้ขนมปังและไข่ที่มีอยู่', ingredients: ['ขนมปังโฮลวีต', 'ไข่ไก่'], extras: ['เนย', 'พริกไทย'], minutes: 10, allergens: ['ไข่', 'กลูเตน'], flags: [], steps: ['ปิ้งขนมปังให้หอม', 'คนไข่ในกระทะด้วยไฟอ่อน', 'วางไข่คนบนขนมปังแล้วเสิร์ฟ'] },
  { id: 'r-chicken-spinach', name: 'ไก่ผัดผักโขม', emoji: '🥬', tint: '', description: 'จานผัดง่าย ๆ เพิ่มผักให้มื้ออาหาร', ingredients: ['อกไก่', 'ผักโขม'], extras: ['กระเทียม', 'น้ำมัน'], minutes: 18, allergens: [], flags: [], steps: ['หั่นอกไก่และล้างผักโขม', 'ผัดกระเทียมและไก่จนสุก', 'ใส่ผักโขม ผัดต่อจนผักนุ่ม'] },
];

function expiryStatus(food) {
  const days = dayDiff(food.expiryDate);
  if (days < 0) return { key: 'expired', label: `หมดอายุ ${Math.abs(days)} วัน`, className: 'status-expired', days };
  if (days <= 2) return { key: 'danger', label: days === 0 ? 'วันนี้' : `${days} วัน`, className: 'status-danger', days };
  if (days <= 5) return { key: 'warning', label: `${days} วัน`, className: 'status-warning', days };
  return { key: 'safe', label: `${days} วัน`, className: 'status-safe', days };
}
function foodIcon(food) {
  if (food.image) return `<img src="${food.image}" alt="${escapeHTML(food.name)}" />`;
  return escapeHTML(food.emoji || '🥬');
}
function foodThumb(food, extraClass = '') {
  return `<span class="food-thumb ${extraClass}">${foodIcon(food)}</span>`;
}
function warningForFood(food) {
  const warnings = [];
  const name = (food.name || '').toLowerCase();
  const category = (food.category || '').toLowerCase();
  const aliases = {
    'อาหารทะเล': ['กุ้ง', 'ปู', 'ปลาหมึก', 'หอย', 'ปลา', 'seafood', 'shrimp', 'prawn', 'squid', 'shellfish'],
    'นมวัว': ['นม', 'ชีส', 'เนย', 'โยเกิร์ต', 'milk', 'cheese', 'butter'],
    'ไข่': ['ไข่', 'egg'],
    'ถั่วลิสง': ['ถั่วลิสง', 'peanut'],
    'ถั่วเปลือกแข็ง': ['อัลมอนด์', 'วอลนัต', 'เม็ดมะม่วง', 'hazelnut', 'almond', 'walnut'],
    'กลูเตน': ['ขนมปัง', 'แป้งสาลี', 'พาสต้า', 'เส้นบะหมี่', 'bread', 'wheat', 'pasta'],
    'ถั่วเหลือง': ['เต้าหู้', 'นมถั่วเหลือง', 'ซีอิ๊ว', 'soy'],
  };
  db.members.forEach(member => {
    (member.allergies || []).forEach(allergy => {
      const normalized = allergy.toLowerCase().trim();
      const matchKey = Object.keys(aliases).find(key => key.toLowerCase() === normalized || (key === 'อาหารทะเล' && ['seafood', 'shellfish'].includes(normalized)));
      const terms = aliases[matchKey] || [normalized];
      const hit = terms.some(term => name.includes(term.toLowerCase())) || (matchKey === 'อาหารทะเล' && category.includes('ทะเล'));
      if (hit) warnings.push({ member, type: 'allergy', label: allergy, message: `${member.name} แพ้${allergy}` });
    });
    const conditionTerms = {
      'ความดันสูง': ['ปลาเค็ม', 'ของหมักดอง', 'บะหมี่กึ่งสำเร็จรูป', 'ไส้กรอก'],
      'โรคไต': ['ปลาเค็ม', 'ของหมักดอง', 'บะหมี่กึ่งสำเร็จรูป'],
      'เบาหวาน': ['น้ำหวาน', 'น้ำอัดลม', 'ขนมหวาน'],
      'เก๊าท์': ['เครื่องใน', 'ตับ', 'ไตหมู'],
    };
    (member.conditions || []).forEach(condition => {
      const terms = conditionTerms[condition] || [];
      if (terms.some(term => name.includes(term))) warnings.push({ member, type: 'condition', label: condition, message: `ควรตรวจสอบอาหารนี้สำหรับ${member.name} (${condition})` });
    });
  });
  return warnings;
}
function getAllWarnings() {
  return db.foods.flatMap(food => warningForFood(food).map(warning => ({ ...warning, food })));
}
function updateSidebarCount() {
  const node = $('#sidebarInventoryCount');
  if (node) node.textContent = db.foods.length;
}
function showToast(message, type = 'success') {
  const region = $('#toastRegion');
  if (!region) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'error' : ''}`;
  toast.textContent = message;
  region.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}
function emptyState(title, message, action = '') {
  return `<div class="empty-state"><div class="empty-emoji">🌱</div><strong>${title}</strong><p>${message}</p>${action}</div>`;
}
function pageHeading(title, subtitle, actions = '') {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div><div class="heading-actions">${actions}</div></div>`;
}
function statCard(label, value, unit, icon, tone, foot) {
  return `<article class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon ${tone}">${icon}</span></div><div><span class="stat-value">${value}</span><span class="stat-unit">${unit}</span></div><div class="stat-foot">${foot}</div></article>`;
}

function renderDashboard() {
  const foods = [...db.foods].sort((a, b) => dayDiff(a.expiryDate) - dayDiff(b.expiryDate));
  const expiring = foods.filter(food => dayDiff(food.expiryDate) >= 0 && dayDiff(food.expiryDate) <= 5);
  const urgent = foods.filter(food => dayDiff(food.expiryDate) >= 0 && dayDiff(food.expiryDate) <= 1);
  const expired = foods.filter(food => dayDiff(food.expiryDate) < 0);
  const warnings = getAllWarnings();
  const soon = foods.filter(food => dayDiff(food.expiryDate) >= 0).slice(0, 5);
  const familyWarnings = warnings.slice(0, 3);
  const recipe = recipes.find(item => item.id === 'r-omelette');
  const dateText = new Intl.DateTimeFormat('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(today());

  return `
    ${pageHeading('สวัสดีตอนเช้า 👋', 'มาดูกันว่ามีอะไรในครัวที่ควรใช้ก่อน และดูแลทุกคนในบ้านไปพร้อมกัน', `<span class="date-chip">◷ &nbsp;${dateText}</span><button class="btn btn-primary" data-page="add">＋ เพิ่มอาหาร</button>`)}
    <section class="stats-grid">
      ${statCard('อาหารทั้งหมดในคลัง', number(db.foods.length), 'รายการ', '▤', 'green', 'รายการที่กำลังติดตาม')}
      ${statCard('ใกล้หมดอายุ', number(expiring.length), 'รายการ', '◷', 'orange', 'ภายใน 5 วันข้างหน้า')}
      ${statCard('หมดอายุแล้ว', number(expired.length), 'รายการ', '!', 'red', 'ควรตรวจสอบก่อนบริโภค')}
      ${statCard('สมาชิกในบ้าน', number(db.members.length), 'คน', '♧', 'blue', 'มีข้อมูลสุขภาพที่บันทึกไว้')}
    </section>
    ${urgent.length || expired.length ? `<div class="alert-banner"><span class="alert-symbol">!</span><div><strong>มีอาหาร ${urgent.length + expired.length} รายการที่ต้องตรวจสอบ</strong><p>${urgent.length ? `${urgent.length} รายการจะหมดอายุวันนี้หรือพรุ่งนี้` : ''}${urgent.length && expired.length ? ' · ' : ''}${expired.length ? `${expired.length} รายการหมดอายุแล้ว` : ''} ตรวจสอบสภาพอาหารก่อนรับประทานทุกครั้ง</p></div><button class="btn btn-secondary btn-small push" data-page="inventory">ดูรายการ</button></div>` : ''}
    <div class="dashboard-grid">
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">ใกล้หมดอายุ</h2><p class="panel-subtitle">จัดเรียงตามวันที่ควรใช้ก่อน</p></div><button class="text-link" data-page="inventory">ดูคลังทั้งหมด →</button></div>
        <div class="expiring-list">
          ${soon.length ? soon.map(food => { const status = expiryStatus(food); return `<div class="food-row">${foodThumb(food)}<div class="food-main"><strong>${escapeHTML(food.name)}</strong><small>${escapeHTML(food.quantity)} · บันทึก ${thaiDate(food.recordedAt)}</small></div><div class="food-expiry"><small>หมดอายุ ${thaiDate(food.expiryDate, { year: undefined })}</small><span class="status-pill ${status.className}">${status.label}</span></div></div>`; }).join('') : emptyState('ยังไม่มีอาหารในคลัง', 'เริ่มบันทึกอาหารเพื่อให้ FreshKeep ช่วยติดตามวันหมดอายุ', '<button class="btn btn-primary" data-page="add">＋ เพิ่มรายการแรก</button>')}
        </div>
      </section>
      <div class="right-stack">
        <section class="panel"><div class="panel-header"><div><h2 class="panel-title">ข้อควรระวังสำหรับคนในบ้าน</h2><p class="panel-subtitle">ตรวจพบจากข้อมูลอาหารที่แพ้และข้อควรระวัง</p></div>${familyWarnings.length ? `<span class="status-pill status-danger">${familyWarnings.length} รายการ</span>` : '<span class="status-pill status-safe">ปลอดภัย</span>'}</div>
          <div class="safety-list">${familyWarnings.length ? familyWarnings.map(w => `<div class="safety-item ${w.type === 'condition' ? 'warning' : ''}"><span class="safety-icon">${w.type === 'allergy' ? '!' : '◷'}</span><div><strong>${escapeHTML(w.food.name)} · ${escapeHTML(w.member.name)}</strong><p>${escapeHTML(w.message)} · หมดอายุใน ${w.food.expiryDate ? (dayDiff(w.food.expiryDate) === 0 ? 'วันนี้' : `${dayDiff(w.food.expiryDate)} วัน`) : '—'}</p></div></div>`).join('') : `<div class="safety-item warning"><span class="safety-icon">✓</span><div><strong>ยังไม่พบรายการที่ตรงกับข้อควรระวัง</strong><p>ตรวจสอบข้อมูลสมาชิกและรายการอาหารให้เป็นปัจจุบันอยู่เสมอ</p></div></div>`}</div>
        </section>
        <section class="panel"><div class="panel-header"><div><h2 class="panel-title">ไอเดียมื้อนี้</h2><p class="panel-subtitle">ลองใช้วัตถุดิบที่มีอยู่แล้ว</p></div><button class="text-link" data-page="recipes">ดูทั้งหมด →</button></div><div class="mini-recipe"><span class="recipe-art">${recipe.emoji}</span><div><strong>${recipe.name}</strong><small>ใช้ไข่ไก่และมะเขือเทศ · ${recipe.minutes} นาที</small></div><button class="btn btn-secondary btn-small" data-action="recipe-detail" data-id="${recipe.id}">ดูวิธีทำ</button></div></section>
      </div>
    </div>`;
}

function renderInventory() {
  let foods = [...db.foods];
  if (app.inventorySearch.trim()) {
    const q = app.inventorySearch.toLowerCase();
    foods = foods.filter(food => `${food.name} ${food.category} ${food.quantity}`.toLowerCase().includes(q));
  }
  if (app.categoryFilter !== 'all') foods = foods.filter(food => food.category === app.categoryFilter);
  if (app.inventoryFilter === 'expiring') foods = foods.filter(food => dayDiff(food.expiryDate) >= 0 && dayDiff(food.expiryDate) <= 5);
  if (app.inventoryFilter === 'expired') foods = foods.filter(food => dayDiff(food.expiryDate) < 0);
  foods.sort((a, b) => dayDiff(a.expiryDate) - dayDiff(b.expiryDate));
  const categories = [...new Set(db.foods.map(food => food.category).filter(Boolean))];
  const tabs = [['all', 'ทั้งหมด'], ['expiring', 'ใกล้หมดอายุ'], ['expired', 'หมดอายุแล้ว']];
  return `
    ${pageHeading('คลังอาหาร', 'จัดการรายการอาหารทั้งหมด ค้นหา และตรวจสอบวันหมดอายุได้ในที่เดียว', `<button class="btn btn-primary" data-page="add">＋ เพิ่มอาหาร</button>`)}
    <section class="stats-grid">
      ${statCard('อาหารทั้งหมด', number(db.foods.length), 'รายการ', '▤', 'green', 'รายการในคลัง')}
      ${statCard('ใกล้หมดอายุ', number(db.foods.filter(f => dayDiff(f.expiryDate) >= 0 && dayDiff(f.expiryDate) <= 5).length), 'รายการ', '◷', 'orange', 'ภายใน 5 วัน')}
      ${statCard('หมดอายุแล้ว', number(db.foods.filter(f => dayDiff(f.expiryDate) < 0).length), 'รายการ', '!', 'red', 'ควรตรวจสอบ')}
      ${statCard('หมวดหมู่', number(categories.length), 'หมวด', '▦', 'blue', 'ประเภทอาหารที่บันทึก')}
    </section>
    <div class="toolbar">
      <label class="field-search"><span>⌕</span><input id="inventorySearch" type="search" placeholder="ค้นหาชื่ออาหารหรือหมวดหมู่..." value="${escapeHTML(app.inventorySearch)}" /></label>
      <select id="categoryFilter" class="filter-select"><option value="all">ทุกหมวดหมู่</option>${categories.map(category => `<option value="${escapeHTML(category)}" ${app.categoryFilter === category ? 'selected' : ''}>${escapeHTML(category)}</option>`).join('')}</select>
      <div class="filter-tabs">${tabs.map(([key, label]) => `<button class="filter-tab ${app.inventoryFilter === key ? 'active' : ''}" data-action="inventory-filter" data-filter="${key}">${label}</button>`).join('')}</div>
    </div>
    <section class="panel table-panel"><div class="table-topline"><span>รายการอาหาร <strong>${foods.length}</strong> รายการ</span><span>เรียงตามวันหมดอายุใกล้ที่สุด</span></div>
      ${foods.length ? `<div class="table-wrap"><table><thead><tr><th>ชื่ออาหาร</th><th>หมวดหมู่</th><th>จำนวน</th><th>วันที่บันทึก</th><th>วันหมดอายุ</th><th>สถานะ</th><th style="text-align:right">จัดการ</th></tr></thead><tbody>${foods.map(food => { const status = expiryStatus(food); const warnings = warningForFood(food); return `<tr><td><div class="food-cell">${foodThumb(food)}<div><strong>${escapeHTML(food.name)}</strong><small>${warnings.length ? `⚠ ${warnings.length} ข้อควรระวัง` : 'บันทึกแล้ว'}</small></div></div></td><td>${escapeHTML(food.category || 'อื่น ๆ')}</td><td>${escapeHTML(food.quantity)}</td><td>${thaiDate(food.recordedAt)}</td><td>${thaiDate(food.expiryDate)}</td><td><span class="status-pill ${status.className}">${status.label}</span></td><td><div class="table-actions"><button class="btn-icon" title="แก้ไข" data-action="edit-food" data-id="${food.id}">✎</button><button class="btn-icon" title="ใช้หมดแล้ว" data-action="use-food" data-id="${food.id}">✓</button><button class="btn-icon" title="ลบ" data-action="delete-food" data-id="${food.id}">×</button></div></td></tr>`; }).join('')}</tbody></table></div>` : emptyState('ไม่พบรายการอาหาร', app.inventorySearch || app.inventoryFilter !== 'all' ? 'ลองเปลี่ยนคำค้นหาหรือตัวกรอง' : 'เพิ่มอาหารรายการแรกของคุณได้เลย', '<button class="btn btn-primary" data-page="add">＋ เพิ่มอาหาร</button>')}
    </section>`;
}

function renderAddFood() {
  const selectedImage = app.selectedImage;
  return `
    ${pageHeading('เพิ่มอาหารเข้าคลัง', 'บันทึกข้อมูลวัตถุดิบเพื่อให้ FreshKeep ช่วยติดตามวันหมดอายุ', `<span class="date-chip">✦ บันทึกวันที่ ${thaiDate(dateOffset(0))}</span>`)}
    <div class="form-layout">
      <section class="panel form-card">
        <h2>รายละเอียดอาหาร</h2><p>กรอกข้อมูลพื้นฐานของอาหารหรือวัตถุดิบที่ต้องการติดตาม</p>
        <form id="foodForm" data-mode="add">
          <div class="form-grid">
            <div class="form-group full"><label>รูปภาพอาหาร</label><label class="upload-box" for="foodImage"><input id="foodImage" type="file" accept="image/*" /><span class="upload-symbol">＋</span><strong>คลิกเพื่ออัปโหลดรูปภาพ</strong><small>ไฟล์ JPG, PNG หรือ WEBP · แนะนำไม่เกิน 3 MB</small>${selectedImage ? `<img id="imagePreview" src="${selectedImage}" alt="ตัวอย่างรูปอาหาร" />` : ''}</label><div class="form-help">รูปภาพช่วยให้คุณจำแนกอาหารในคลังได้ง่ายขึ้น (ไม่บังคับ)</div></div>
            <div class="form-group full"><label for="foodName">ชื่ออาหาร <span class="required">*</span></label><input class="form-control" id="foodName" name="name" placeholder="เช่น นมวัว, ไข่ไก่, อกไก่สด" required maxlength="80" /></div>
            <div class="form-group"><label for="foodCategory">หมวดหมู่</label><select class="form-control" id="foodCategory" name="category"><option>ผัก</option><option>ผลไม้</option><option>เนื้อสัตว์</option><option>อาหารทะเล</option><option>นมและผลิตภัณฑ์</option><option>ไข่</option><option>เบเกอรี่</option><option>อาหารแห้ง</option><option>เครื่องปรุง</option><option>อื่น ๆ</option></select></div>
            <div class="form-group"><label for="foodQuantity">จำนวน / หน่วย <span class="required">*</span></label><input class="form-control" id="foodQuantity" name="quantity" placeholder="เช่น 2 กล่อง, 500 กรัม" required maxlength="40" /></div>
            <div class="form-group"><label for="recordedAt">วันที่บันทึก</label><input class="form-control" id="recordedAt" name="recordedAt" type="date" value="${dateOffset(0)}" required /></div>
            <div class="form-group"><label for="expiryDate">วันหมดอายุ <span class="required">*</span></label><input class="form-control" id="expiryDate" name="expiryDate" type="date" min="${dateOffset(0)}" required /></div>
            <div class="form-group full"><label for="foodNote">บันทึกเพิ่มเติม</label><textarea class="form-control" id="foodNote" name="note" placeholder="เช่น เปิดใช้แล้ว, เก็บในช่องแช่แข็ง..."></textarea></div>
          </div>
          <div id="foodWarningPreview"></div>
          <div class="form-actions"><button class="btn btn-secondary" type="reset">ล้างข้อมูล</button><button class="btn btn-primary" type="submit">✓ บันทึกรายการ</button></div>
        </form>
      </section>
      <aside class="right-stack">
        <section class="panel info-card"><h3>ระบบช่วยตรวจสอบความปลอดภัย</h3><p>FreshKeep จะเปรียบเทียบชื่ออาหารกับข้อมูลสมาชิกในบ้าน</p><div class="info-note red"><span>⚠</span><div>หากอาหารตรงกับรายการแพ้ของสมาชิก ระบบจะแสดงคำเตือนให้เห็นชัดเจน</div></div><div class="info-note"><span>◷</span><div>ตั้งวันหมดอายุให้ถูกต้อง เพื่อรับการแจ้งเตือนล่วงหน้าในหน้า Dashboard</div></div><button class="btn btn-secondary btn-small" data-page="family">จัดการข้อมูลครอบครัว →</button></section>
        <section class="panel info-card"><h3>เคล็ดลับการบันทึก</h3><p>ข้อมูลที่ครบถ้วนช่วยให้วางแผนอาหารได้ง่ายขึ้น</p><div class="info-note green"><span>✓</span><div>ตรวจสอบฉลากสินค้าก่อนกรอกวันหมดอายุทุกครั้ง</div></div><div class="info-note green"><span>✓</span><div>ระบุหน่วยให้ชัดเจน เช่น 2 กล่อง, 500 กรัม หรือ 6 ฟอง</div></div></section>
      </aside>
    </div>`;
}

function matchingFoodForIngredient(ingredient) {
  const q = ingredient.toLowerCase();
  return db.foods.filter(food => {
    const name = food.name.toLowerCase();
    if (q === 'อกไก่') return name.includes('ไก่') && !name.includes('ไข่');
    return name.includes(q);
  });
}
function recipeSafety(recipe, members) {
  const reasons = [];
  members.forEach(member => {
    (member.allergies || []).forEach(allergy => {
      if (recipe.allergens.some(a => a.toLowerCase() === allergy.toLowerCase()) || (allergy === 'อาหารทะเล' && recipe.allergens.includes('อาหารทะเล'))) {
        reasons.push(`${member.name} แพ้${allergy}`);
      }
    });
    if (member.conditions?.includes('ความดันสูง') && recipe.flags.includes('รสจัด')) reasons.push(`${member.name} มีข้อมูลโรคความดันสูง ควรพิจารณารสปรุง`);
  });
  return reasons;
}
function renderRecipes() {
  const soonFoods = db.foods.filter(food => dayDiff(food.expiryDate) >= 0 && dayDiff(food.expiryDate) <= 7);
  const ingredientIds = app.selectedIngredientIds || soonFoods.map(food => food.id);
  const memberIds = app.selectedFamilyIds || db.members.map(member => member.id);
  const selectedMembers = db.members.filter(member => memberIds.includes(member.id));
  const activeIngredients = db.foods.filter(food => ingredientIds.includes(food.id));
  let visibleRecipes = [];
  let hiddenCount = 0;
  recipes.forEach(recipe => {
    const matches = recipe.ingredients.flatMap(ingredient => matchingFoodForIngredient(ingredient)).filter(food => ingredientIds.includes(food.id));
    if (!matches.length) return;
    const reasons = recipeSafety(recipe, selectedMembers);
    if (reasons.length) { hiddenCount++; return; }
    visibleRecipes.push({ recipe, matches });
  });
  return `
    ${pageHeading('วันนี้ทำเมนูอะไรดี?', 'เลือกวัตถุดิบที่อยากใช้ และเลือกคนที่จะรับประทาน เพื่อช่วยกรองเมนูที่ควรหลีกเลี่ยง', '')}
    <section class="panel">
      <div class="recipe-ingredients"><h2 class="panel-title">เลือกวัตถุดิบที่มี</h2><p class="panel-subtitle">แสดงวัตถุดิบใกล้หมดอายุในคลัง เลือกได้มากกว่าหนึ่งรายการ</p><div class="chip-list">${soonFoods.length ? soonFoods.map(food => `<button class="chip ${ingredientIds.includes(food.id) ? 'selected' : ''}" data-action="toggle-ingredient" data-id="${food.id}">${foodIcon(food)} &nbsp;${escapeHTML(food.name)} ${ingredientIds.includes(food.id) ? '✓' : ''}</button>`).join('') : '<span class="form-help">ไม่มีวัตถุดิบใกล้หมดอายุในขณะนี้</span>'}</div></div>
      <div class="member-filter"><strong>ใครจะรับประทานมื้อนี้?</strong><label class="member-choice"><input type="checkbox" data-action="toggle-all-members" ${memberIds.length === db.members.length ? 'checked' : ''} /> ทุกคนในบ้าน</label>${db.members.map(member => `<label class="member-choice"><input type="checkbox" data-action="toggle-member-filter" data-id="${member.id}" ${memberIds.includes(member.id) ? 'checked' : ''} /> ${escapeHTML(member.name)}</label>`).join('')}</div>
    </section>
    <div class="panel-header" style="padding-left:2px;padding-right:2px;margin-top:14px"><div><h2 class="panel-title">เมนูที่แนะนำ</h2><p class="panel-subtitle">${visibleRecipes.length} เมนูที่ตรงกับวัตถุดิบและตัวเลือกสมาชิก</p></div>${hiddenCount ? `<span class="status-pill status-warning">ซ่อน ${hiddenCount} เมนูที่อาจไม่เหมาะ</span>` : ''}</div>
    ${visibleRecipes.length ? `<div class="recipe-grid">${visibleRecipes.map(({ recipe, matches }) => `<article class="recipe-card"><div class="recipe-cover ${recipe.tint}">${recipe.emoji}<span class="recipe-match">ใช้ของใกล้หมดอายุ ${matches.length} อย่าง</span></div><div class="recipe-body"><h3>${recipe.name}</h3><p>${recipe.description}</p><div class="recipe-tags"><span>◷ ${recipe.minutes} นาที</span>${recipe.allergens.length ? recipe.allergens.map(x => `<span>มี${escapeHTML(x)}</span>`).join('') : '<span>ไม่พบสารก่อภูมิแพ้ที่ระบุ</span>'}</div><div class="recipe-footer"><small>${matches.map(food => escapeHTML(food.name)).join(' · ')}</small><button class="btn btn-secondary btn-small" data-action="recipe-detail" data-id="${recipe.id}">ดูวิธีทำ</button></div></div></article>`).join('')}</div>` : emptyState('ยังไม่มีเมนูที่ตรงกับตัวเลือก', 'ลองเลือกวัตถุดิบเพิ่ม หรือเปลี่ยนสมาชิกที่จะรับประทาน', '<button class="btn btn-secondary" data-action="reset-recipe-filters">รีเซ็ตตัวกรอง</button>')}
    ${hiddenCount ? `<p class="safety-disclaimer">มี ${hiddenCount} เมนูที่ถูกซ่อนจากรายการ เนื่องจากข้อมูลวัตถุดิบอาจเกี่ยวข้องกับอาการแพ้หรือข้อควรระวังของสมาชิก โปรดตรวจสอบส่วนผสมจริงและฉลากอาหารก่อนปรุงทุกครั้ง</p>` : ''}
    <p class="safety-disclaimer">คำแนะนำนี้เป็นการจับคู่เบื้องต้นจากข้อมูลที่บันทึกไว้ ไม่ใช่คำแนะนำทางการแพทย์ หากมีอาการแพ้รุนแรงหรือโรคประจำตัว ควรตรวจสอบส่วนผสมและปรึกษาผู้เชี่ยวชาญ</p>`;
}

function avatarClass(member) { return `avatar-${member.color || 'green'}`; }
function renderFamily() {
  if (!app.selectedMemberId || !db.members.some(m => m.id === app.selectedMemberId)) app.selectedMemberId = db.members[0]?.id || null;
  const member = db.members.find(m => m.id === app.selectedMemberId);
  return `
    ${pageHeading('ข้อมูลคนในบ้าน', 'จัดการรายชื่อสมาชิก อาหารที่แพ้ และโรคประจำตัว เพื่อช่วยเตือนเมื่อมีอาหารที่ควรระวัง', `<button class="btn btn-primary" data-action="add-member">＋ เพิ่มสมาชิก</button>`)}
    <div class="family-layout">
      <section class="panel"><div class="panel-header"><div><h2 class="panel-title">สมาชิกในบ้าน</h2><p class="panel-subtitle">${db.members.length} คนในครัวเรือน</p></div></div><div class="member-list">${db.members.map(m => `<div class="member-row ${m.id === app.selectedMemberId ? 'selected' : ''}" data-action="select-member" data-id="${m.id}"><span class="member-avatar ${avatarClass(m)}">${escapeHTML(m.avatar || m.name.slice(0,1))}</span><div><strong>${escapeHTML(m.name)}</strong><small>${escapeHTML(m.relation || 'สมาชิกในบ้าน')} · ${(m.allergies?.length || 0)} อาหารที่แพ้</small></div><span class="member-arrow">›</span></div>`).join('')}</div></section>
      <section class="panel member-detail">${member ? `<div class="member-detail-head"><span class="member-avatar ${avatarClass(member)}" style="width:44px;height:44px;font-size:15px">${escapeHTML(member.avatar || member.name.slice(0,1))}</span><div><h3>${escapeHTML(member.name)}</h3><p>${escapeHTML(member.relation || 'สมาชิกในบ้าน')} · ข้อมูลส่วนตัวและสุขภาพ</p></div><button class="btn btn-secondary btn-small" data-action="edit-member" data-id="${member.id}">✎ แก้ไขข้อมูล</button></div>
      <div class="detail-section"><h4>อาหารที่แพ้</h4>${member.allergies?.length ? member.allergies.map(a => `<span class="tag">${escapeHTML(a)}</span>`).join('') : '<span class="tag neutral">ยังไม่มีข้อมูลการแพ้อาหาร</span>'}</div>
      <div class="detail-section"><h4>โรคประจำตัว / ข้อควรระวัง</h4>${member.conditions?.length ? member.conditions.map(c => `<span class="tag condition">${escapeHTML(c)}</span>`).join('') : '<span class="tag neutral">ยังไม่มีข้อมูลโรคประจำตัว</span>'}</div>
      <div class="member-alert"><span>⚠</span><div><strong>ข้อมูลนี้ใช้เพื่อช่วยแจ้งเตือนเบื้องต้น</strong>การจับคู่จากชื่ออาหารอาจไม่ครอบคลุมส่วนผสมแฝงหรือการปนเปื้อน โปรดอ่านฉลากและตรวจสอบอาหารจริงทุกครั้ง</div></div>
      <div class="detail-section" style="margin-top:8px"><h4>อาหารในคลังที่ตรงกับข้อมูลสมาชิก</h4>${db.foods.filter(food => warningForFood(food).some(w => w.member.id === member.id)).length ? db.foods.filter(food => warningForFood(food).some(w => w.member.id === member.id)).map(food => `<span class="tag">${escapeHTML(food.name)}</span>`).join('') : '<span class="tag neutral">ยังไม่พบรายการอาหารที่ตรงกับข้อมูลที่บันทึก</span>'}</div>` : emptyState('ยังไม่มีสมาชิก', 'เพิ่มสมาชิกเพื่อเริ่มจัดการข้อมูลครอบครัว', '<button class="btn btn-primary" data-action="add-member">＋ เพิ่มสมาชิก</button>')}</section>
    </div>`;
}

function pageName(page) { return ({ dashboard: 'หน้าหลัก', inventory: 'คลังอาหาร', add: 'เพิ่มอาหาร', recipes: 'แนะนำเมนู', family: 'ครอบครัว' })[page] || 'หน้าหลัก'; }
function render() {
  const content = $('#appContent');
  if (!content) return;
  const pages = { dashboard: renderDashboard, inventory: renderInventory, add: renderAddFood, recipes: renderRecipes, family: renderFamily };
  content.innerHTML = (pages[app.page] || renderDashboard)();
  $('#breadcrumbCurrent').textContent = pageName(app.page);
  $$('.nav-item[data-page]').forEach(button => button.classList.toggle('active', button.dataset.page === app.page));
  updateSidebarCount();
  updateNotificationDot();
  content.focus({ preventScroll: true });
}
function navigate(page) {
  app.page = page;
  if (page !== 'add') app.selectedImage = '';
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function updateNotificationDot() {
  const dot = $('#notificationDot');
  if (dot) dot.style.display = (getAllWarnings().length || db.foods.some(f => dayDiff(f.expiryDate) <= 1)) ? 'block' : 'none';
}

function openModal(title, subtitle, body, widthClass = '') {
  const layer = $('#modalLayer');
  layer.innerHTML = `<section class="modal ${widthClass}" role="dialog" aria-modal="true"><header class="modal-header"><div><h2>${title}</h2><p>${subtitle || ''}</p></div><button class="modal-close" data-action="close-modal" aria-label="ปิด">×</button></header><div class="modal-body">${body}</div></section>`;
  layer.classList.add('open');
  layer.setAttribute('aria-hidden', 'false');
  setTimeout(() => $('input,button,select,textarea', layer)?.focus(), 30);
}
function closeModal() {
  const layer = $('#modalLayer');
  layer.classList.remove('open');
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '';
}
function foodFormMarkup(food = {}, inModal = false) {
  return `<form id="${inModal ? 'foodModalForm' : 'foodForm'}" data-mode="${food.id ? 'edit' : 'add'}" data-id="${food.id || ''}">
    <div class="form-grid">
      <div class="form-group full"><label for="modalFoodName">ชื่ออาหาร <span class="required">*</span></label><input class="form-control" id="modalFoodName" name="name" value="${escapeHTML(food.name || '')}" required maxlength="80" placeholder="เช่น ไข่ไก่" /></div>
      <div class="form-group"><label>หมวดหมู่</label><select class="form-control" name="category">${['ผัก','ผลไม้','เนื้อสัตว์','อาหารทะเล','นมและผลิตภัณฑ์','ไข่','เบเกอรี่','อาหารแห้ง','เครื่องปรุง','อื่น ๆ'].map(c => `<option ${food.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div class="form-group"><label>จำนวน / หน่วย <span class="required">*</span></label><input class="form-control" name="quantity" value="${escapeHTML(food.quantity || '')}" required placeholder="เช่น 2 กล่อง" /></div>
      <div class="form-group"><label>วันที่บันทึก</label><input class="form-control" name="recordedAt" type="date" value="${food.recordedAt || dateOffset(0)}" required /></div>
      <div class="form-group"><label>วันหมดอายุ <span class="required">*</span></label><input class="form-control" name="expiryDate" type="date" value="${food.expiryDate || ''}" required /></div>
      <div class="form-group full"><label>บันทึกเพิ่มเติม</label><textarea class="form-control" name="note" placeholder="รายละเอียดเพิ่มเติม">${escapeHTML(food.note || '')}</textarea></div>
    </div>
    <div class="modal-actions"><button class="btn btn-secondary" type="button" data-action="close-modal">ยกเลิก</button><button class="btn btn-primary" type="submit">บันทึกข้อมูล</button></div>
  </form>`;
}
function openFoodModal(id) {
  const food = db.foods.find(item => item.id === id);
  if (!food) return;
  app.editingFoodId = id;
  openModal('แก้ไขรายการอาหาร', 'ปรับปรุงรายละเอียดและวันหมดอายุ', foodFormMarkup(food, true));
}
function openMemberModal(id = '') {
  const member = db.members.find(item => item.id === id) || { name: '', relation: '', allergies: [], conditions: [], avatar: '', color: 'mint' };
  app.editingMemberId = id || null;
  const tags = (items) => items.join(', ');
  const body = `<form id="memberForm" data-id="${id}">
    <div class="form-grid">
      <div class="form-group"><label>ชื่อสมาชิก <span class="required">*</span></label><input class="form-control" name="name" value="${escapeHTML(member.name)}" required placeholder="เช่น น้องบี" /></div>
      <div class="form-group"><label>ความสัมพันธ์</label><select class="form-control" name="relation">${['ตัวเอง','พ่อ','แม่','พี่','น้อง','คู่สมรส','รูมเมท','อื่น ๆ'].map(x => `<option ${member.relation === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
      <div class="form-group full"><label>อาหารที่แพ้</label><input class="form-control" name="allergies" value="${escapeHTML(tags(member.allergies || []))}" placeholder="เช่น ถั่ว, อาหารทะเล, นมวัว" /><small class="form-help">คั่นแต่ละรายการด้วยเครื่องหมายจุลภาค เช่น ถั่วลิสง, อาหารทะเล, ไข่</small></div>
      <div class="form-group full"><label>โรคประจำตัว / ข้อควรระวัง</label><input class="form-control" name="conditions" value="${escapeHTML(tags(member.conditions || []))}" placeholder="เช่น เบาหวาน, ความดันสูง, โรคไต" /><small class="form-help">ข้อมูลนี้ใช้เป็นตัวช่วยเตือนเบื้องต้น ไม่ใช่การประเมินทางการแพทย์</small></div>
    </div>
    <div class="modal-actions">${id ? '<button class="btn btn-danger" type="button" data-action="delete-member" data-id="'+id+'">ลบสมาชิก</button>' : ''}<button class="btn btn-secondary" type="button" data-action="close-modal">ยกเลิก</button><button class="btn btn-primary" type="submit">บันทึกข้อมูล</button></div>
  </form>`;
  openModal(id ? 'แก้ไขข้อมูลสมาชิก' : 'เพิ่มสมาชิกในบ้าน', 'กรอกข้อมูลเพื่อช่วยตรวจสอบข้อควรระวังของอาหาร', body);
}
function openNotifications() {
  const warnings = getAllWarnings();
  const expiring = db.foods.filter(food => dayDiff(food.expiryDate) >= 0 && dayDiff(food.expiryDate) <= db.settings.reminderDays).sort((a,b)=>dayDiff(a.expiryDate)-dayDiff(b.expiryDate));
  const entries = [
    ...warnings.map(w => `<div class="notification-row"><span class="notify-icon">!</span><div><strong>${escapeHTML(w.food.name)} — ${escapeHTML(w.member.name)}</strong><p>${escapeHTML(w.message)} โปรดตรวจสอบส่วนผสมก่อนรับประทาน</p></div></div>`),
    ...expiring.map(food => `<div class="notification-row"><span class="notify-icon" style="background:#fff5e5;color:#bd852e">◷</span><div><strong>${escapeHTML(food.name)} ใกล้หมดอายุ</strong><p>หมดอายุ ${thaiDate(food.expiryDate)} · เหลือ ${dayDiff(food.expiryDate)} วัน</p></div></div>`),
  ];
  openModal('การแจ้งเตือน', 'รายการที่ควรตรวจสอบในขณะนี้', entries.length ? entries.join('') : emptyState('ไม่มีการแจ้งเตือนใหม่', 'ตอนนี้ยังไม่มีรายการที่ต้องตรวจสอบเป็นพิเศษ'));
}
function openReminderSettings() {
  openModal('ตั้งค่าการแจ้งเตือน', 'เลือกช่วงเวลาที่ต้องการให้ FreshKeep แสดงรายการใกล้หมดอายุ', `<form id="reminderForm"><div class="form-grid"><div class="form-group"><label>แจ้งเตือนล่วงหน้า</label><select class="form-control" name="reminderDays">${[1,2,3,5,7,10].map(n=>`<option value="${n}" ${Number(db.settings.reminderDays)===n?'selected':''}>${n} วัน</option>`).join('')}</select></div><div class="form-group"><label>เวลาแจ้งเตือน (ตัวอย่าง)</label><input class="form-control" type="time" name="reminderTime" value="${db.settings.reminderTime}" /></div></div><p class="safety-disclaimer">การตั้งค่านี้ใช้กำหนดรายการที่แสดงในแอปเท่านั้น ยังไม่มีระบบแจ้งเตือนแบบ Push หรือส่งอีเมลในเวอร์ชัน Frontend นี้</p><div class="modal-actions"><button class="btn btn-secondary" type="button" data-action="close-modal">ยกเลิก</button><button class="btn btn-primary" type="submit">บันทึกการตั้งค่า</button></div></form>`);
}
function openHelp() {
  openModal('เริ่มต้นใช้งาน FreshKeep', 'จัดการอาหารในบ้านได้ง่าย ๆ ใน 4 ขั้นตอน', `<div class="notification-row"><span class="notify-icon" style="background:#eaf7ef;color:#259957">1</span><div><strong>เพิ่มอาหารเข้าคลัง</strong><p>บันทึกชื่ออาหาร จำนวน และวันหมดอายุให้ครบถ้วน</p></div></div><div class="notification-row"><span class="notify-icon" style="background:#eaf7ef;color:#259957">2</span><div><strong>เพิ่มสมาชิกในบ้าน</strong><p>บันทึกข้อมูลอาหารที่แพ้และข้อควรระวังของสมาชิก</p></div></div><div class="notification-row"><span class="notify-icon" style="background:#eaf7ef;color:#259957">3</span><div><strong>ตรวจสอบหน้าหลัก</strong><p>ดูอาหารที่ใกล้หมดอายุและคำเตือนที่ระบบจับคู่ได้</p></div></div><div class="notification-row"><span class="notify-icon" style="background:#eaf7ef;color:#259957">4</span><div><strong>เลือกเมนูจากวัตถุดิบที่มี</strong><p>เลือกคนที่จะรับประทาน เพื่อกรองเมนูที่มีข้อควรระวัง</p></div></div><p class="safety-disclaimer">ข้อมูลทั้งหมดจะถูกเก็บไว้ใน Browser นี้ด้วย localStorage จึงไม่ซิงก์ข้ามอุปกรณ์หรือผู้ใช้รายอื่น</p>`);
}
function openRecipeDetail(id) {
  const recipe = recipes.find(r => r.id === id);
  if (!recipe) return;
  const ingredients = [...recipe.ingredients, ...recipe.extras];
  openModal(recipe.name, `ใช้เวลาประมาณ ${recipe.minutes} นาที · วิธีทำแบบย่อ`, `<div style="display:flex;gap:10px;align-items:center;margin-bottom:14px"><span class="recipe-art" style="width:56px;height:56px;font-size:30px">${recipe.emoji}</span><div><strong style="font-size:11px;color:#45604e">วัตถุดิบที่ต้องใช้</strong><p class="form-help" style="margin:4px 0 0">${ingredients.map(escapeHTML).join(' · ')}</p></div></div><div class="detail-section"><h4>ขั้นตอนการทำ</h4><ol style="padding-left:20px;margin:0;color:#6f8075;font-size:10px;line-height:2">${recipe.steps.map(step => `<li>${escapeHTML(step)}</li>`).join('')}</ol></div>${recipe.allergens.length ? `<div class="member-alert" style="margin-top:13px"><span>⚠</span><div><strong>ตรวจสอบสารก่อภูมิแพ้</strong>เมนูนี้มี ${recipe.allergens.map(escapeHTML).join(', ')} โปรดตรวจสอบส่วนผสมและการปนเปื้อนก่อนรับประทาน</div></div>` : ''}<div class="modal-actions"><button class="btn btn-primary" data-action="close-modal">เข้าใจแล้ว</button></div>`);
}

function saveFoodFromForm(form) {
  const values = new FormData(form);
  const name = String(values.get('name') || '').trim();
  const quantity = String(values.get('quantity') || '').trim();
  const expiryDate = String(values.get('expiryDate') || '');
  if (!name || !quantity || !expiryDate) { showToast('กรุณากรอกข้อมูลที่จำเป็นให้ครบ', 'error'); return; }
  const mode = form.dataset.mode;
  const id = form.dataset.id || null;
  const old = id ? db.foods.find(food => food.id === id) : null;
  const emojis = { 'ผัก': '🥬', 'ผลไม้': '🍎', 'เนื้อสัตว์': '🍗', 'อาหารทะเล': '🦐', 'นมและผลิตภัณฑ์': '🥛', 'ไข่': '🥚', 'เบเกอรี่': '🍞', 'อาหารแห้ง': '🥫', 'เครื่องปรุง': '🧂' };
  const food = {
    id: old?.id || uid(), name, quantity,
    category: String(values.get('category') || 'อื่น ๆ'),
    recordedAt: String(values.get('recordedAt') || dateOffset(0)),
    expiryDate,
    note: String(values.get('note') || '').trim(),
    emoji: old?.emoji || emojis[String(values.get('category'))] || '🥬',
    image: old?.image || (form.id === 'foodForm' ? app.selectedImage : ''),
  };
  if (old) db.foods = db.foods.map(item => item.id === old.id ? food : item);
  else db.foods.unshift(food);
  saveData(); closeModal(); app.selectedImage = ''; app.inventorySearch = ''; app.inventoryFilter = 'all'; app.categoryFilter = 'all';
  navigate('inventory');
  showToast(old ? 'อัปเดตรายการอาหารแล้ว' : 'เพิ่มอาหารเข้าคลังแล้ว');
}
function handleFoodImage(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { showToast('กรุณาเลือกไฟล์รูปภาพ', 'error'); return; }
  if (file.size > 3 * 1024 * 1024) { showToast('รูปภาพต้องมีขนาดไม่เกิน 3 MB', 'error'); return; }
  const reader = new FileReader();
  reader.onload = () => {
    app.selectedImage = reader.result;
    const box = $('.upload-box');
    if (box) {
      let img = $('#imagePreview', box);
      if (!img) { img = document.createElement('img'); img.id = 'imagePreview'; img.alt = 'ตัวอย่างรูปอาหาร'; box.appendChild(img); }
      img.src = app.selectedImage;
      const strong = $('strong', box); if (strong) strong.textContent = 'เปลี่ยนรูปภาพ';
    }
  };
  reader.readAsDataURL(file);
}
function saveMember(form) {
  const values = new FormData(form);
  const name = String(values.get('name') || '').trim();
  if (!name) { showToast('กรุณาระบุชื่อสมาชิก', 'error'); return; }
  const id = form.dataset.id || null;
  const old = id ? db.members.find(m => m.id === id) : null;
  const split = value => String(value || '').split(',').map(x => x.trim()).filter(Boolean);
  const member = {
    id: old?.id || uid(), name,
    relation: String(values.get('relation') || 'สมาชิกในบ้าน'),
    allergies: split(values.get('allergies')),
    conditions: split(values.get('conditions')),
    avatar: old?.avatar || name.slice(0,1), color: old?.color || ['mint','peach','lavender','rose'][db.members.length % 4],
  };
  if (old) db.members = db.members.map(m => m.id === old.id ? member : m);
  else db.members.push(member);
  app.selectedMemberId = member.id;
  if (app.selectedFamilyIds) app.selectedFamilyIds = [...new Set([...app.selectedFamilyIds, member.id])];
  saveData(); closeModal(); render(); showToast(old ? 'อัปเดตข้อมูลสมาชิกแล้ว' : 'เพิ่มสมาชิกแล้ว');
}
function deleteFood(id) {
  const food = db.foods.find(item => item.id === id);
  if (!food) return;
  if (!window.confirm(`ต้องการลบ “${food.name}” ออกจากคลังหรือไม่?`)) return;
  db.foods = db.foods.filter(item => item.id !== id);
  app.selectedIngredientIds = null;
  saveData(); render(); showToast('ลบรายการอาหารแล้ว');
}
function useFood(id) {
  const food = db.foods.find(item => item.id === id);
  if (!food) return;
  if (!window.confirm(`ยืนยันว่าใช้ “${food.name}” หมดแล้ว?`)) return;
  db.foods = db.foods.filter(item => item.id !== id);
  app.selectedIngredientIds = null;
  saveData(); render(); showToast('นำอาหารออกจากคลังแล้ว');
}
function deleteMember(id) {
  const member = db.members.find(m => m.id === id);
  if (!member) return;
  if (db.members.length <= 1) { showToast('ต้องมีสมาชิกอย่างน้อย 1 คน', 'error'); return; }
  if (!window.confirm(`ต้องการลบข้อมูลของ ${member.name} หรือไม่?`)) return;
  db.members = db.members.filter(m => m.id !== id);
  app.selectedMemberId = db.members[0]?.id || null;
  app.selectedFamilyIds = null;
  saveData(); closeModal(); render(); showToast('ลบข้อมูลสมาชิกแล้ว');
}

// Main navigation and actions (event delegation keeps handlers alive after rendering).
document.addEventListener('click', (event) => {
  const pageButton = event.target.closest('[data-page]');
  if (pageButton) { navigate(pageButton.dataset.page); return; }
  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;
  const { action, id } = actionButton.dataset;
  switch (action) {
    case 'close-modal': closeModal(); break;
    case 'open-notifications': openNotifications(); break;
    case 'open-reminders': openReminderSettings(); break;
    case 'open-help': openHelp(); break;
    case 'edit-food': openFoodModal(id); break;
    case 'delete-food': deleteFood(id); break;
    case 'use-food': useFood(id); break;
    case 'add-member': openMemberModal(); break;
    case 'edit-member': openMemberModal(id); break;
    case 'delete-member': deleteMember(id); break;
    case 'select-member': app.selectedMemberId = id; render(); break;
    case 'recipe-detail': openRecipeDetail(id); break;
    case 'inventory-filter': app.inventoryFilter = actionButton.dataset.filter; render(); break;
    case 'toggle-ingredient': {
      const soonFoods = db.foods.filter(food => dayDiff(food.expiryDate) >= 0 && dayDiff(food.expiryDate) <= 7);
      const current = app.selectedIngredientIds || soonFoods.map(food => food.id);
      app.selectedIngredientIds = current.includes(id) ? current.filter(x => x !== id) : [...current, id];
      render(); break;
    }
    case 'reset-recipe-filters': app.selectedIngredientIds = null; app.selectedFamilyIds = null; render(); break;
  }
});

$('#modalLayer').addEventListener('click', (event) => { if (event.target.id === 'modalLayer') closeModal(); });

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (form.id === 'foodForm' || form.id === 'foodModalForm') { event.preventDefault(); saveFoodFromForm(form); }
  if (form.id === 'memberForm') { event.preventDefault(); saveMember(form); }
  if (form.id === 'reminderForm') {
    event.preventDefault(); const values = new FormData(form);
    db.settings.reminderDays = Number(values.get('reminderDays')) || 3;
    db.settings.reminderTime = String(values.get('reminderTime') || '08:00');
    saveData(); closeModal(); showToast('บันทึกการตั้งค่าแล้ว'); updateNotificationDot();
  }
});

document.addEventListener('change', (event) => {
  const target = event.target;
  if (target.id === 'foodImage') handleFoodImage(target.files?.[0]);
  if (target.id === 'categoryFilter') { app.categoryFilter = target.value; render(); }
  if (target.dataset.action === 'toggle-member-filter') {
    const id = target.dataset.id;
    const current = app.selectedFamilyIds || db.members.map(m => m.id);
    app.selectedFamilyIds = target.checked ? [...new Set([...current, id])] : current.filter(x => x !== id);
    render();
  }
  if (target.dataset.action === 'toggle-all-members') {
    app.selectedFamilyIds = target.checked ? db.members.map(m => m.id) : [];
    render();
  }
});

document.addEventListener('input', (event) => {
  const target = event.target;
  if (target.id === 'inventorySearch') {
    app.inventorySearch = target.value;
    const pos = target.selectionStart;
    render();
    const newInput = $('#inventorySearch');
    if (newInput) { newInput.focus(); newInput.setSelectionRange(pos, pos); }
  }
  if (target.id === 'globalSearch') {
    app.inventorySearch = target.value;
  }
  if (target.id === 'foodName') {
    const preview = $('#foodWarningPreview');
    if (!preview) return;
    const temporaryFood = { name: target.value, category: $('#foodCategory')?.value || '' };
    const warnings = warningForFood(temporaryFood);
    preview.innerHTML = warnings.length ? `<div class="info-note red" style="margin-top:13px"><span>⚠</span><div><strong>พบข้อควรระวังที่อาจเกี่ยวข้อง</strong><br/>${warnings.map(w => `${escapeHTML(w.member.name)} — ${escapeHTML(w.message)}`).join('<br/>')}</div></div>` : '';
  }
});

document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault(); $('#globalSearch')?.focus();
  }
  if (event.key === 'Escape') closeModal();
  if (event.key === 'Enter' && event.target.id === 'globalSearch') {
    event.preventDefault(); app.inventorySearch = event.target.value; navigate('inventory');
    const search = $('#inventorySearch'); if (search) search.focus();
  }
});

// Clear filters and start the initial page.
app.page = 'dashboard';
render();
