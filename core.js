'use strict';
/* =========================================================
   إدارة المصنع — النواة (بيانات + دخول + تنقّل)
   ========================================================= */

const CONFIG = {
  factoryName: 'جرين لايف للبلاستيك',
  version: '0.2',
  // مشروع سوبابيز بتاع المصنع. لو اتمسحوا = نسخة تجريبية على الجهاز بس.
  supabaseUrl: 'https://nnbvsotifkcnfgzcpliv.supabase.co',
  supabaseKey: 'sb_publishable_04YBg6FERz9KKbME26YMKg_HRu_MPal'
};

/* ---------- أدوات مساعدة ---------- */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));
const num = (n) => (Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
const money = (n) => num(n) + ' ج.م';
const todayStr = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
const fmtDate = (s) => {
  if (!s) return '';
  const d = new Date(String(s).slice(0, 10) + 'T00:00:00');
  if (isNaN(d)) return String(s);
  return d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
};
const fmtDateShort = (s) => {
  if (!s) return '';
  const d = new Date(String(s).slice(0, 10) + 'T00:00:00');
  if (isNaN(d)) return String(s);
  return d.toLocaleDateString('ar-EG-u-nu-latn', { day: '2-digit', month: '2-digit', year: 'numeric' });
};
const fmtTime = (s) => {
  const d = new Date(s);
  if (isNaN(d)) return '';
  return d.toLocaleString('ar-EG-u-nu-latn', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initial = (name) => (String(name || '?').trim().charAt(0) || '?');

function toast(msg) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}

function fail(err) {
  console.error(err);
  toast('حصل خطأ: ' + (err && err.message ? err.message : err));
}

/* ---------- الوضع الليلي ---------- */
const Theme = {
  get() {
    try { return localStorage.getItem('factory_theme') === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; }
  },
  set(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('factory_theme', t); } catch (e) { /* ignore */ }
    const b = document.querySelector('[data-act="theme"]');
    if (b) b.innerHTML = icon(t === 'dark' ? 'sun' : 'moon');
  },
  toggle() { this.set(this.get() === 'dark' ? 'light' : 'dark'); }
};

/* ---------- الحالة ---------- */
const S = {
  user: null,          // { id, name, role }
  mode: 'demo',        // demo | cloud
  workers: [],
  entries: [],
  products: [],
  orders: [],
  log: [],
  payInputs: [],
  payroll: [],
  stock: [],
  stockCounts: [],
  accounts: [],
  loaded: false,
  busy: false
};

/* ---------- أسماء الحركات ---------- */
const KIND_LABEL = { wage: 'أجر', advance: 'سلفة', deduction: 'خصم', repay: 'سداد' };
const KIND_HINT = {
  wage: 'أجر مستحق للعامل (بيزود اللي له)',
  advance: 'فلوس خدها من المصنع (بتزود اللي عليه) — سلفة',
  deduction: 'خصم عليه (بتزود اللي عليه)',
  repay: 'رجّع فلوس (بيقلل اللي عليه)'
};
const STATUS_LABEL = { new: 'جديد', in_progress: 'تحت التنفيذ', ready: 'جاهز', delivered: 'تم التسليم', canceled: 'ملغي' };
const STATUS_CLASS = { new: 'brand', in_progress: 'warn', ready: 'ok', delivered: 'grey', canceled: 'danger' };

/* رقم أو null — لخانات الأرقام اللي بتتكتب بإيد */
function numOrNull(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return isFinite(n) ? n : null;
}

/* رصيد العامل: موجب = عليه للمصنع (دين) / سالب = ليه عند المصنع */
function balanceOf(workerId) {
  return S.entries
    .filter((e) => e.workerId === workerId)
    .reduce((sum, e) => {
      const a = Number(e.amount) || 0;
      return sum + (e.kind === 'advance' || e.kind === 'deduction' ? a : -a);
    }, 0);
}

/* =========================================================
   التخزين — نسختين: على الجهاز (تجريبي) و Supabase (حقيقي)
   ========================================================= */

async function hashPass(email, password) {
  const text = String(email || '').trim().toLowerCase() + '::' + String(password || '');
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    // احتياطي لو المتصفح مش بيسمح بـ crypto.subtle
    let h = 5381;
    for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
    return 'fallback-' + h.toString(16);
  }
}

// حساب افتراضي للنسخة التجريبية: admin / 1234
const SEED_ACCOUNTS = [{
  id: 'acc-admin', name: 'الإدارة', email: 'admin@greenlife.local', role: 'owner', active: true,
  passHash: '5454a72b06b48b7b51cd09472120017ce077f6a90d7a72c8e7904f6540491869'
}];

const LS_KEY = 'factory_app_v1';

function seedData() {
  const d = (n) => {
    const x = new Date();
    x.setDate(x.getDate() - n);
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  };
  const w1 = 'w1', w2 = 'w2', w3 = 'w3', w4 = 'w4';
  const p1 = 'p1', p2 = 'p2', p3 = 'p3';
  return {
    seq: 104,
    accounts: SEED_ACCOUNTS.map((a) => Object.assign({}, a)),
    workers: [
      { id: w1, name: 'محمد سيد', phone: '0100 111 2233', job: 'مشغّل ماكينة', payType: 'daily', rate: 350, active: true, notes: '' },
      { id: w2, name: 'أحمد فتحي', phone: '0111 222 3344', job: 'تغليف', payType: 'daily', rate: 300, active: true, notes: '' },
      { id: w3, name: 'سعيد عبد الله', phone: '0122 333 4455', job: 'مقص', payType: 'piece', rate: 1.2, active: true, notes: 'بالقطعة — 1.2 ج.م للشماعة' },
      { id: w4, name: 'حسن إبراهيم', phone: '0128 444 5566', job: 'عامل مخزن', payType: 'daily', rate: 320, active: true, notes: '' }
    ],
    entries: [
      { id: uid(), workerId: w1, date: d(20), kind: 'advance', amount: 2000, note: 'سلفة', by: 'الأب' },
      { id: uid(), workerId: w1, date: d(9), kind: 'wage', amount: 6300, note: 'أجر 18 يوم', by: 'الأب' },
      { id: uid(), workerId: w1, date: d(2), kind: 'advance', amount: 1500, note: 'سلفة', by: 'العم' },
      { id: uid(), workerId: w2, date: d(16), kind: 'advance', amount: 3000, note: 'سلفة', by: 'الأب' },
      { id: uid(), workerId: w2, date: d(5), kind: 'wage', amount: 2400, note: 'أجر أسبوع', by: 'ابن العم' },
      { id: uid(), workerId: w3, date: d(12), kind: 'wage', amount: 4800, note: '4800 شماعة', by: 'الأب' },
      { id: uid(), workerId: w3, date: d(3), kind: 'deduction', amount: 200, note: 'تالف', by: 'الأب' },
      { id: uid(), workerId: w4, date: d(7), kind: 'advance', amount: 1000, note: 'سلفة', by: 'العم' }
    ],
    payInputs: seedPayInputs(),
    settings: { otRate: 30 },
    payroll: [],
    stock: seedStock(),
    stockCounts: [],
    products: [
      { id: p1, code: '2079', name: 'شماعة', unit: 'قطعة', price: 80, active: true, notes: '', photo: '' },
      { id: p2, code: '2080', name: 'كرسي بلاستيك', unit: 'قطعة', price: 190, active: true, notes: '', photo: '' },
      { id: p3, code: '2081', name: 'كيس تغليف', unit: 'كيلو', price: 32, active: true, notes: '', photo: '' },
      { id: 'p4', code: '2082', name: 'سلة زبالة جرين', unit: 'قطعة', price: 95, active: true, notes: '', photo: '' },
      { id: 'p5', code: '2083', name: 'طبق 25 سم', unit: 'قطعة', price: 18, active: true, notes: '', photo: '' },
      { id: 'p6', code: '2084', name: 'كوب بلاستيك', unit: 'قطعة', price: 12, active: true, notes: '', photo: '' },
      { id: 'p7', code: '2085', name: 'برطمان لتر', unit: 'قطعة', price: 26, active: true, notes: '', photo: '' },
      { id: 'p8', code: '2086', name: 'شماعة أطفال', unit: 'قطعة', price: 65, active: true, notes: '', photo: '' },
      { id: 'p9', code: '2087', name: 'سلك تعبئة', unit: 'كيلو', price: 140, active: true, notes: '', photo: '' },
      { id: 'p10', code: '2088', name: 'كرسي أطفال', unit: 'قطعة', price: 155, active: true, notes: '', photo: '' }
    ],
    orders: [
      {
        id: 'o1', no: 101, customer: 'مصنع النور', phone: '0100 555 1122', date: d(6), status: 'in_progress',
        paid: 40000, notes: 'التسليم على المخزن', by: 'الأب',
        items: [{ productId: p1, name: 'شماعة', qty: 2000, price: 80 }]
      },
      {
        id: 'o2', no: 102, customer: 'محل الأمانة', phone: '0111 777 8899', date: d(3), status: 'ready',
        paid: 0, notes: '', by: 'العم',
        items: [
          { productId: p2, name: 'كرسي بلاستيك', qty: 50, price: 190 },
          { productId: p3, name: 'كيس تغليف', qty: 100, price: 32 }
        ]
      },
      {
        id: 'o3', no: 103, customer: 'شركة دلتا', phone: '', date: d(1), status: 'new',
        paid: 0, notes: 'طلب جديد', by: 'ابن العم',
        items: [{ productId: p1, name: 'شماعة', qty: 500, price: 80 }]
      }
    ],
    log: [
      { id: uid(), at: new Date(Date.now() - 3600e3).toISOString(), by: 'ابن العم', action: 'إضافة', entity: 'طلب', label: '#103 — شركة دلتا', details: 'الإجمالي 40,000 ج.م' },
      { id: uid(), at: new Date(Date.now() - 7200e3).toISOString(), by: 'العم', action: 'تعديل', entity: 'طلب', label: '#102 — محل الأمانة', details: 'الحالة: جاهز' },
      { id: uid(), at: new Date(Date.now() - 86400e3).toISOString(), by: 'الأب', action: 'إضافة', entity: 'سلفة', label: 'محمد سيد', details: '1,500 ج.م' }
    ]
  };
}

/* أرقام الشهر التجريبية: الأيام واليومية والساعات */
function seedPayInputs() {
  const t = new Date();
  const mk = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0');
  return [
    { id: 'pi-1', workerId: 'w1', month: mk, days: 18, dayRate: 350, hours: 6, amount: '' },
    { id: 'pi-2', workerId: 'w2', month: mk, days: 16, dayRate: 300, hours: 0, amount: '' },
    { id: 'pi-4', workerId: 'w4', month: mk, days: 14, dayRate: 320, hours: 2, amount: '' }
  ];
}

function monthOf(dateStr) { return String(dateStr || '').slice(0, 7); }

function monthLabel(m) {
  const d = new Date(String(m || '').slice(0, 7) + '-01T00:00:00');
  return isNaN(d) ? String(m || '') : d.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });
}

/* سطر أرقام الشهر لعامل: الأيام واليومية والساعات والمبلغ */
function payInput(workerId, month) {
  return S.payInputs.find((r) => r.workerId === workerId && r.month === month) || null;
}

/* الأيام اللي اتكتبت بإيد في قبض الشهر */
function daysFor(workerId, month) {
  const r = payInput(workerId, month);
  return r ? Number(r.days) || 0 : 0;
}

/* اليومية في الشهر: اللي مكتوبة، وإلا يومية العامل */
function dayRateFor(workerId, month) {
  const w = S.workers.find((x) => x.id === workerId);
  if (!w || w.payType === 'piece') return 0;
  const r = payInput(workerId, month);
  if (r && r.dayRate !== '' && r.dayRate !== null && r.dayRate !== undefined) return Number(r.dayRate) || 0;
  return Number(w.rate) || 0;
}

/* اليومية = الأيام × اليومية (العامل بالقطعة بياخد مقداره في قبض الشهر) */
function daysAmount(workerId, month) {
  return daysFor(workerId, month) * dayRateFor(workerId, month);
}

/* سعر ساعة الإضافي — واحد للكل وبيتحدد من الإدارة */
function otRate() {
  return Number((S.settings && S.settings.otRate) || 30);
}

/* ساعات الإضافي في الشهر */
function overtimeHours(workerId, month) {
  const r = payInput(workerId, month);
  return r ? Number(r.hours) || 0 : 0;
}

/* فلوس الإضافي في الشهر = الساعات × سعر الساعة */
function overtimeFor(workerId, month) {
  return overtimeHours(workerId, month) * otRate();
}

/* المستحق = (أيام × اليومية) + (ساعات × سعر الساعة)، أو المبلغ اللي اتكتب بإيد */
function wageDue(workerId, month) {
  const r = payInput(workerId, month);
  if (r && r.amount !== '' && r.amount !== null && r.amount !== undefined) return Number(r.amount) || 0;
  return daysAmount(workerId, month) + overtimeFor(workerId, month);
}

/* آخر يوم في الشهر — تاريخ حركة الأجر */
function monthEnd(month) {
  const y = Number(String(month).slice(0, 4)), m = Number(String(month).slice(5, 7));
  const d = new Date(y, m, 0);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/* هل الشهر ده اتصرف لعامل معيّن؟ (أجر متسجل في نفس الشهر) */
function paidInMonth(workerId, month) {
  return S.entries.some((e) => e.workerId === workerId && e.kind === 'wage' && monthOf(e.date) === month);
}

/* قبض الشهر */
function payrollRunsFor(month) {
  return S.payroll.filter((r) => r.month === month).sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

/* رصيد صنف = داخل - طالع + التعديلات (التعديل بيتسجل بالفرق نفسه) */
function stockBalance(productId) {
  return S.stock
    .filter((m) => m.productId === productId)
    .reduce((sum, m) => {
      const q = Number(m.qty) || 0;
      if (m.kind === 'out') return sum - Math.abs(q);
      if (m.kind === 'adjust') return sum + q;
      return sum + Math.abs(q);
    }, 0);
}

function stockValue() {
  return S.products.reduce((sum, p) => sum + stockBalance(p.id) * (Number(p.price) || 0), 0);
}

function stockMovesOf(productId) {
  return S.stock.filter((m) => m.productId === productId);
}

const STOCK_KIND = { in: 'داخل', out: 'طالع', adjust: 'تعديل' };

/* حركة مخزن تجريبية */
function seedStock() {
  const d = (n) => {
    const x = new Date();
    x.setDate(x.getDate() - n);
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  };
  return [
    { id: 'st-1', productId: 'p1', date: d(12), kind: 'in', qty: 3000, note: 'إنتاج', by: 'الأب' },
    { id: 'st-2', productId: 'p1', date: d(6), kind: 'out', qty: 2000, note: 'تسليم الطلب', by: 'ابن العم', orderId: 'o3' },
    { id: 'st-3', productId: 'p2', date: d(10), kind: 'in', qty: 400, note: 'إنتاج', by: 'الأب' },
    { id: 'st-4', productId: 'p2', date: d(3), kind: 'out', qty: 120, note: 'تسليم الطلب', by: 'العم', orderId: 'o2' },
    { id: 'st-6', productId: 'p3', date: d(5), kind: 'in', qty: 600, note: 'إنتاج', by: 'العم' },
    { id: 'st-7', productId: 'p3', date: d(2), kind: 'out', qty: 180, note: 'طلب 104 — محل النور', by: 'الأب' },
    { id: 'st-8', productId: 'p4', date: d(9), kind: 'in', qty: 500, note: 'إنتاج', by: 'الأب' },
    { id: 'st-9', productId: 'p5', date: d(9), kind: 'in', qty: 1200, note: 'إنتاج', by: 'العم' },
    { id: 'st-10', productId: 'p6', date: d(8), kind: 'in', qty: 3000, note: 'إنتاج', by: 'الأب' },
    { id: 'st-11', productId: 'p6', date: d(4), kind: 'out', qty: 400, note: 'طلب 105 — محل الأمانة', by: 'ابن العم' },
    { id: 'st-12', productId: 'p7', date: d(7), kind: 'in', qty: 800, note: 'إنتاج', by: 'العم' },
    { id: 'st-13', productId: 'p8', date: d(6), kind: 'in', qty: 1500, note: 'إنتاج', by: 'الأب' },
    { id: 'st-14', productId: 'p9', date: d(5), kind: 'in', qty: 40, note: 'إنتاج', by: 'العم' },
    { id: 'st-15', productId: 'p10', date: d(4), kind: 'in', qty: 300, note: 'إنتاج', by: 'الأب' },
    { id: 'st-16', productId: 'p4', date: d(3), kind: 'out', qty: 60, note: 'طلب 106 — شركة دلتا', by: 'العم' }
  ];
}

const Local = {
  db: null,
  load() {
    if (this.db) return this.db;
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        this.db = JSON.parse(raw);
        if (!this.db.accounts || !this.db.accounts.length) {
          this.db.accounts = SEED_ACCOUNTS.map((a) => Object.assign({}, a));
          this.persist();
        } else {
          let changed = false;
          this.db.accounts.forEach((a) => {
            if (!a.email) { a.email = (a.username || 'admin') + '@greenlife.local'; delete a.username; changed = true; }
          });
          if (changed) this.persist();
        }
        return this.db;
      }
    } catch (e) { /* ignore */ }
    this.db = seedData();
    this.persist();
    return this.db;
  },
  persist() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(this.db)); } catch (e) { /* ignore */ }
  },
  reset() { this.db = seedData(); this.persist(); }
};

/* عميل Supabase */
let sb = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('مش قادر أحمّل مكتبة Supabase — اتأكد من الإنترنت'));
    document.head.appendChild(s);
  });
}

async function initCloud() {
  if (window.supabase && window.supabase.createClient) return;
  await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
}

/* طبقة موحّدة */
const Store = {
  get isCloud() { return S.mode === 'cloud'; },

  async loadAll() {
    if (!this.isCloud) {
      const db = Local.load();
      S.workers = db.workers.slice();
      S.entries = db.entries.slice();
      S.products = db.products.slice();
      S.orders = db.orders.slice();
      S.payInputs = (db.payInputs || []).slice();
      S.settings = Object.assign({ otRate: 30 }, db.settings || {});
      S.payroll = (db.payroll || []).slice();
      S.stock = (db.stock || []).slice();
      S.stockCounts = (db.stockCounts || []).slice();
      S.log = db.log.slice();
      S.accounts = (db.accounts || []).map((a) => ({ id: a.id, name: a.name, email: a.email, role: a.role, active: a.active !== false }));
      return;
    }
    const [w, e, p, o, l, ac, pi, pr, sm, sc] = await Promise.all([
      sb.from('workers').select('*').order('name'),
      sb.from('worker_entries').select('*').order('date', { ascending: false }),
      sb.from('products').select('*').order('name'),
      sb.from('orders').select('*').order('no', { ascending: false }),
      sb.from('activity_log').select('*').order('at', { ascending: false }).limit(300),
      sb.from('admins').select('id,name,role').order('name'),
      sb.from('payroll_inputs').select('*'),
      sb.from('payroll_runs').select('*').order('at', { ascending: false }),
      sb.from('stock_movements').select('*').order('date', { ascending: false }),
      sb.from('stock_counts').select('*').order('at', { ascending: false })
    ]);
    const err = w.error || e.error || p.error || o.error || l.error || pi.error || pr.error || sm.error || sc.error;
    if (err) throw err;
    S.workers = w.data.map((r) => ({ id: r.id, name: r.name, phone: r.phone, job: r.job, payType: r.pay_type, rate: r.rate, active: r.active, notes: r.notes }));
    S.entries = e.data.map((r) => ({ id: r.id, workerId: r.worker_id, date: r.date, kind: r.kind, amount: r.amount, note: r.note, by: r.by_name }));
    S.products = p.data.map((r) => ({ id: r.id, code: r.code, name: r.name, unit: r.unit, price: r.price, active: r.active, notes: r.notes, photo: r.photo }));
    S.orders = o.data.map((r) => ({ id: r.id, no: r.no, customer: r.customer, phone: r.phone, date: r.date, status: r.status, paid: r.paid, notes: r.notes, items: r.items || [], by: r.by_name }));
    S.log = l.data.map((r) => ({ id: r.id, at: r.at, by: r.by_name, action: r.action, entity: r.entity, label: r.label, details: r.details }));
    S.accounts = ac.data.map((r) => ({ id: r.id, name: r.name, role: r.role, email: '', active: true }));
    S.payInputs = pi.data.map((r) => ({ id: r.id, workerId: r.worker_id, month: String(r.month).slice(0, 7), days: r.days == null ? '' : r.days, dayRate: r.day_rate == null ? '' : r.day_rate, hours: r.hours == null ? '' : r.hours, amount: r.amount == null ? '' : r.amount }));
    S.payroll = pr.data.map((r) => ({ id: r.id, month: String(r.month).slice(0, 7), at: r.at, by: r.by_name, total: Number(r.total) || 0, count: r.count, lines: r.lines || [], entryIds: r.entry_ids || [] }));
    S.stock = sm.data.map((r) => ({ id: r.id, productId: r.product_id, date: r.date, kind: r.kind, qty: r.qty, note: r.note, by: r.by_name }));
    S.stockCounts = sc.data.map((r) => ({ id: r.id, date: r.date, at: r.at, by: r.by_name, lines: r.lines || [] }));
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('factory_settings') || '{}'); } catch (e) { saved = {}; }
    S.settings = Object.assign({ otRate: 30 }, saved || {});
  },

  async log(action, entity, label, details) {
    const row = { at: new Date().toISOString(), by_name: (S.user && S.user.name) || '', action, entity, label: label || '', details: details || '' };
    if (this.isCloud) {
      const { error } = await sb.from('activity_log').insert(row);
      if (error) console.warn(error);
      return;
    }
    const db = Local.load();
    db.log.unshift({ id: uid(), at: row.at, by: row.by_name, action, entity, label: row.label, details: row.details });
    db.log = db.log.slice(0, 500);
    Local.persist();
  },

  async saveWorker(w) {
    if (this.isCloud) {
      const row = { name: w.name, phone: w.phone || null, job: w.job || null, pay_type: w.payType || 'daily', rate: Number(w.rate) || 0, active: w.active !== false, notes: w.notes || null };
      if (w.id) {
        const { error } = await sb.from('workers').update(row).eq('id', w.id);
        if (error) throw error;
      } else {
        const { error } = await sb.from('workers').insert(row);
        if (error) throw error;
      }
      return;
    }
    const db = Local.load();
    if (w.id) {
      const i = db.workers.findIndex((x) => x.id === w.id);
      if (i >= 0) db.workers[i] = Object.assign({}, db.workers[i], w);
    } else {
      w.id = uid();
      db.workers.push(w);
    }
    Local.persist();
  },

  async deleteWorker(id) {
    if (this.isCloud) {
      const { error } = await sb.from('workers').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = Local.load();
    db.workers = db.workers.filter((w) => w.id !== id);
    db.entries = db.entries.filter((e) => e.workerId !== id);
    Local.persist();
  },

  async addEntry(e) {
    if (this.isCloud) {
      const row = { worker_id: e.workerId, date: e.date, kind: e.kind, amount: Number(e.amount), note: e.note || null, by_name: (S.user && S.user.name) || '' };
      const { error } = await sb.from('worker_entries').insert(row);
      if (error) throw error;
      return;
    }
    const db = Local.load();
    db.entries.push(Object.assign({ id: uid(), by: (S.user && S.user.name) || '' }, e, { amount: Number(e.amount) }));
    Local.persist();
  },

  async deleteEntry(id) {
    if (this.isCloud) {
      const { error } = await sb.from('worker_entries').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = Local.load();
    db.entries = db.entries.filter((e) => e.id !== id);
    Local.persist();
  },

  async saveProduct(p) {
    if (this.isCloud) {
      const row = { code: p.code || null, name: p.name, unit: p.unit || 'قطعة', price: Number(p.price) || 0, active: p.active !== false, notes: p.notes || null, photo: p.photo || null };
      if (p.id) {
        const { error } = await sb.from('products').update(row).eq('id', p.id);
        if (error) throw error;
      } else {
        const { error } = await sb.from('products').insert(row);
        if (error) throw error;
      }
      return;
    }
    const db = Local.load();
    if (p.id) {
      const i = db.products.findIndex((x) => x.id === p.id);
      if (i >= 0) db.products[i] = Object.assign({}, db.products[i], p);
    } else {
      p.id = uid();
      db.products.push(p);
    }
    Local.persist();
  },

  async deleteProduct(id) {
    if (this.isCloud) {
      const { error } = await sb.from('products').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = Local.load();
    db.products = db.products.filter((p) => p.id !== id);
    Local.persist();
  },

  async saveOrder(o) {
    if (this.isCloud) {
      const row = { customer: o.customer, phone: o.phone || null, date: o.date, status: o.status || 'new', paid: Number(o.paid) || 0, notes: o.notes || null, items: o.items, by_name: (S.user && S.user.name) || '' };
      if (o.id) {
        const { error } = await sb.from('orders').update(row).eq('id', o.id);
        if (error) throw error;
      } else {
        const { data, error } = await sb.from('orders').insert(row).select('no').single();
        if (error) throw error;
        o.no = data ? data.no : '';
      }
      return o;
    }
    const db = Local.load();
    if (o.id) {
      const i = db.orders.findIndex((x) => x.id === o.id);
      if (i >= 0) db.orders[i] = Object.assign({}, db.orders[i], o);
    } else {
      o.id = uid();
      db.seq = (db.seq || 100) + 1;
      o.no = db.seq;
      o.by = (S.user && S.user.name) || '';
      db.orders.push(o);
    }
    Local.persist();
    return o;
  },

  async deleteOrder(id) {
    if (this.isCloud) {
      const { error } = await sb.from('orders').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = Local.load();
    db.orders = db.orders.filter((o) => o.id !== id);
    Local.persist();
  },

  /* ---------- الإعدادات ---------- */
  async saveSettings(patch) {
    S.settings = Object.assign({}, S.settings || {}, patch);
    if (this.isCloud) {
      try { localStorage.setItem('factory_settings', JSON.stringify(S.settings)); } catch (e) { /* ignore */ }
      return;
    }
    const db = Local.load();
    db.settings = Object.assign({ otRate: 30 }, db.settings || {}, patch);
    Local.persist();
  },

  /* أرقام الشهر: الأيام واليومية والساعات والمبلغ — بتتحفظ أول ما تتغيّر */
  async setPayInput(workerId, month, patch) {
    const by = (S.user && S.user.name) || '';
    let row = S.payInputs.find((r) => r.workerId === workerId && r.month === month);
    if (!row) {
      row = { id: uid(), workerId, month, days: '', dayRate: '', hours: '', amount: '' };
      S.payInputs.push(row);
    }
    Object.assign(row, patch);
    if (this.isCloud) {
      const { error } = await sb.from('payroll_inputs').upsert({
        worker_id: workerId, month: month + '-01',
        days: numOrNull(row.days), day_rate: numOrNull(row.dayRate),
        hours: numOrNull(row.hours), amount: numOrNull(row.amount), by_name: by
      }, { onConflict: 'worker_id,month' });
      if (error) throw error;
      return;
    }
    const db = Local.load();
    if (!db.payInputs) db.payInputs = [];
    const clean = { id: row.id, workerId, month, days: row.days, dayRate: row.dayRate, hours: row.hours, amount: row.amount };
    const i = db.payInputs.findIndex((r) => r.workerId === workerId && r.month === month);
    if (i >= 0) db.payInputs[i] = clean; else db.payInputs.push(clean);
    Local.persist();
  },

  /* ---------- المخزن ---------- */
  async addStockMove(m) {
    const by = (S.user && S.user.name) || '';
    if (this.isCloud) {
      const { error } = await sb.from('stock_movements').insert({
        product_id: m.productId, date: m.date, kind: m.kind, qty: Number(m.qty),
        note: m.note || null, by_name: by, order_id: m.orderId || null
      });
      if (error) throw error;
      return;
    }
    const db = Local.load();
    if (!db.stock) db.stock = [];
    db.stock.push({ id: uid(), productId: m.productId, date: m.date, kind: m.kind, qty: Number(m.qty), note: m.note || '', by, orderId: m.orderId || '' });
    Local.persist();
  },

  async deleteStockMove(id) {
    if (this.isCloud) {
      const { error } = await sb.from('stock_movements').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = Local.load();
    db.stock = (db.stock || []).filter((m) => m.id !== id);
    Local.persist();
  },

  /* الجرد: بيتسجل كحركة تسوية لكل صنف فيه فرق، والجرد كله عملية واحدة */
  async saveStockCount(date, lines) {
    const by = (S.user && S.user.name) || '';
    const diffs = lines.filter((l) => Number(l.diff) !== 0);
    if (!diffs.length) throw new Error('مفيش فروق');
    if (this.isCloud) {
      const { error } = await sb.rpc('record_stock_count', {
        p_date: date,
        p_lines: diffs.map((l) => ({ product_id: l.productId, name: l.name, before: l.before, counted: l.counted, diff: l.diff }))
      });
      if (error) throw error;
      return diffs.length;
    }
    const db = Local.load();
    if (!db.stock) db.stock = [];
    if (!db.stockCounts) db.stockCounts = [];
    diffs.forEach((l) => {
      db.stock.push({ id: uid(), productId: l.productId, date, kind: 'adjust', qty: Number(l.diff), note: 'جرد', by });
    });
    db.stockCounts.push({ id: uid(), date, at: new Date().toISOString(), by, lines: diffs });
    Local.persist();
    return diffs.length;
  },

  /* ---------- قبض الشهر ---------- */
  async recordPayroll(month, lines) {
    const by = (S.user && S.user.name) || '';
    const clean = lines.filter((l) => Number(l.amount) > 0);
    if (!clean.length) throw new Error('مفيش مبالغ');
    const total = clean.reduce((sum, l) => sum + Number(l.amount), 0);
    if (this.isCloud) {
      const { error } = await sb.rpc('record_payroll', {
        p_month: month + '-01',
        p_lines: clean.map((l) => ({ worker_id: l.workerId, name: l.name, days: l.days, days_amount: l.daysAmount, overtime: l.overtime, amount: l.amount }))
      });
      if (error) throw error;
      return { total, count: clean.length };
    }
    const db = Local.load();
    if (!db.payroll) db.payroll = [];
    const date = monthEnd(month);
    const entryIds = clean.map((l) => {
      const id = uid();
      db.entries.push({ id, workerId: l.workerId, date, kind: 'wage', amount: Number(l.amount), note: 'أجر شهر ' + month, by });
      return id;
    });
    db.payroll.push({ id: uid(), month, at: new Date().toISOString(), by, total, count: clean.length, lines: clean, entryIds });
    Local.persist();
    return { total, count: clean.length };
  },

  async undoPayroll(runId) {
    if (this.isCloud) {
      const { error } = await sb.rpc('undo_payroll', { p_run: runId });
      if (error) throw error;
      return;
    }
    const db = Local.load();
    const run = (db.payroll || []).find((r) => r.id === runId);
    if (!run) return;
    const ids = run.entryIds || [];
    db.entries = db.entries.filter((e) => !ids.includes(e.id));
    db.payroll = db.payroll.filter((r) => r.id !== runId);
    Local.persist();
  },

  /* ---------- حسابات الإدارة ---------- */
  async createAccount({ name, email, password, role }) {
    const mail = String(email || '').trim().toLowerCase();
    if (this.isCloud) {
      const tmp = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false, storageKey: 'sb-signup-temp' }
      });
      const { data, error } = await tmp.auth.signUp({ email: mail, password });
      if (error) throw new Error('مش قادر أعمل الحساب: ' + error.message);
      const uid = data && data.user && data.user.id;
      if (!uid) throw new Error('مش قادر أعمل الحساب');
      const { error: e2 } = await sb.from('admins').insert({ id: uid, name, role: role || 'admin' });
      if (e2) throw new Error('اتعمل الحساب بس مش قادر أديه صلاحية: ' + e2.message);
      return;
    }
    const db = Local.load();
    if (!db.accounts) db.accounts = [];
    if (db.accounts.some((a) => String(a.email).toLowerCase() === mail)) {
      throw new Error('الإيميل ده مستخدم بالفعل');
    }
    db.accounts.push({
      id: uid(), name, email: mail, role: role || 'admin', active: true,
      passHash: await hashPass(mail, password)
    });
    Local.persist();
  },

  async setAccountActive(id, active) {
    if (this.isCloud) throw new Error('ده بيتم من قاعدة البيانات مش من التطبيق');
    const db = Local.load();
    const acc = (db.accounts || []).find((a) => a.id === id);
    if (!acc) throw new Error('الحساب مش موجود');
    acc.active = !!active;
    Local.persist();
  },

  async deleteAccount(id) {
    if (id === (S.user && S.user.id)) throw new Error('مش هتقدر تحذف الحساب اللي انت داخل بيه');
    if (this.isCloud) {
      const { error } = await sb.from('admins').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = Local.load();
    db.accounts = (db.accounts || []).filter((a) => a.id !== id);
    Local.persist();
  }
};

async function refresh() {
  await Store.loadAll();
  S.loaded = true;
}

/* =========================================================
   الدخول
   ========================================================= */

const Auth = {
  async init() {
    const demoWanted = /[?&]demo=1/.test(location.search) || window.__FORCE_DEMO__ === true;
    S.mode = (CONFIG.supabaseUrl && CONFIG.supabaseKey && !demoWanted) ? 'cloud' : 'demo';
    if (S.mode === 'demo') {
      try {
        const raw = sessionStorage.getItem('factory_user');
        if (raw) S.user = JSON.parse(raw);
      } catch (e) { /* ignore */ }
      return;
    }
    await initCloud();
    sb = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey);
    const { data } = await sb.auth.getSession();
    if (data && data.session) {
      try {
        await Auth._setUserFromSession(data.session.user);
      } catch (e) {
        S.user = null;
        try { await sb.auth.signOut(); } catch (e2) { /* ignore */ }
      }
    }
  },

  async _setUserFromSession(u) {
    const { data, error } = await sb.from('admins').select('name,role').eq('id', u.id).maybeSingle();
    if (error) throw error;
    if (data) {
      S.user = { id: u.id, name: data.name, role: data.role };
      return;
    }
    // مفيش سطر ليه في الإدارة: لو الجدول فاضي خالص، هو أول حساب فيبقى صاحب المصنع
    const name = (u.user_metadata && u.user_metadata.name) || String(u.email || '').split('@')[0] || 'الإدارة';
    const { error: e2 } = await sb.from('admins').insert({ id: u.id, name, role: 'owner' });
    if (e2) throw new Error('الحساب ده مش مضاف في الإدارة. كلّم اللي بيدير النظام.');
    S.user = { id: u.id, name, role: 'owner' };
  },

  /* أول حساب على قاعدة البيانات: بيعمله وبيبقى صاحب المصنع، ومرة واحدة بس */
  async firstAccount({ email, password, name }) {
    const mail = String(email || '').trim().toLowerCase();
    if (!sb) throw new Error('مش متصل بقاعدة البيانات');
    const { data, error } = await sb.auth.signUp({ email: mail, password, options: { data: { name } } });
    if (error) throw new Error('مش قادر أعمل الحساب: ' + error.message);
    if (!data || !data.user) throw new Error('مش قادر أعمل الحساب');
    if (!data.session) {
      throw new Error('الحساب اتعمل، بس محتاج تأكيد الإيميل. افتح الإيميل وأكد الحساب وبعدها ادخل.');
    }
    const { error: e2 } = await sb.from('admins').insert({ id: data.user.id, name, role: 'owner' });
    if (e2) throw new Error('الحساب اتعمل بس مش قادر أديه صلاحية الإدارة: ' + e2.message);
    S.user = { id: data.user.id, name, role: 'owner' };
  },

  // الدخول: إيميل + باسورد
  async login(email, password) {
    const mail = String(email || '').trim().toLowerCase();
    if (!mail || !password) throw new Error('اكتب الإيميل والباسورد');

    if (S.mode === 'demo') {
      const acc = (Local.load().accounts || []).find((a) => String(a.email).toLowerCase() === mail);
      const hash = await hashPass(acc ? acc.email : mail, password);
      if (!acc || acc.passHash !== hash) throw new Error('الإيميل أو الباسورد غلط');
      if (acc.active === false) throw new Error('الحساب ده متوقف. كلّم الإدارة.');
      S.user = { id: acc.id, name: acc.name, role: acc.role };
      try { sessionStorage.setItem('factory_user', JSON.stringify(S.user)); } catch (e) { /* ignore */ }
      return;
    }

    const { data, error } = await sb.auth.signInWithPassword({ email: mail, password });
    if (error) {
      const code = String(error.code || '') + ' ' + String(error.message || '');
      if (/email_not_confirmed|not confirmed/i.test(code)) {
        throw new Error('الحساب ده محتاج تأكيد الإيميل. افتح الإيميل وأكد الحساب، وبعدها ادخل.');
      }
      throw new Error('الإيميل أو الباسورد غلط');
    }
    await Auth._setUserFromSession(data.user);
  },

  // استعادة الباسورد بالإيميل (النسخة الحقيقية)
  async forgotPassword(email) {
    const mail = String(email || '').trim().toLowerCase();
    if (!mail) throw new Error('اكتب الإيميل الأول');
    if (S.mode === 'demo') throw new Error('النسخة التجريبية مفيش فيها إيميلات — الدخول admin@greenlife.local / 1234');
    const { error } = await sb.auth.resetPasswordForEmail(mail, { redirectTo: location.href.split('#')[0] });
    if (error) throw new Error(error.message);
  },

  async logout() {
    S.user = null;
    try { sessionStorage.removeItem('factory_user'); } catch (e) { /* ignore */ }
    if (S.mode === 'cloud' && sb) { try { await sb.auth.signOut(); } catch (e) { /* ignore */ } }
    S.loaded = false;
    location.hash = '';
    render();
  },

  // تغيير باسورد الحساب اللي داخل بيه
  async changeMyPassword(current, next) {
    if (!next || String(next).length < 6) throw new Error('الباسورد الجديد لازم ٦ حروف على الأقل');
    if (S.mode === 'demo') {
      const db = Local.load();
      const acc = (db.accounts || []).find((a) => a.id === S.user.id);
      if (!acc) throw new Error('الحساب مش موجود');
      if (acc.passHash !== await hashPass(acc.email, current)) throw new Error('الباسورد الحالي غلط');
      acc.passHash = await hashPass(acc.email, next);
      Local.persist();
      return;
    }
    const { error } = await sb.auth.updateUser({ password: next });
    if (error) throw new Error('مش قادر أغيّر الباسورد: ' + error.message);
  }
};

/* =========================================================
   التنقّل
   ========================================================= */

function route() {
  const h = String(location.hash || '').replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  return { name: parts[0] || 'home', arg: parts.slice(1).join('/') };
}

function go(path) {
  if (('#' + path) === location.hash) { render(); return; }
  location.hash = path;
}

window.addEventListener('hashchange', () => render());

window.addEventListener('error', (ev) => {
  const box = document.getElementById('errbox') || (() => {
    const b = document.createElement('div'); b.id = 'errbox'; document.body.appendChild(b); return b;
  })();
  box.textContent = 'خطأ: ' + (ev.message || ev.error) + (ev.filename ? ' — ' + ev.filename + ':' + ev.lineno : '');
});
