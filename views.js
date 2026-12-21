'use strict';
/* =========================================================
   إدارة المصنع — الواجهات
   ========================================================= */

const LOGO = window.LOGO_SRC || '';

const ICONS = {
  home: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  workers: '<circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-3.6 3.1-6.2 7-6.2S19 16.4 19 20"/>',
  orders: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  products: '<path d="M20 12.5 12.5 20 4 11.5V4h7.5z"/><circle cx="8" cy="8" r="1.3"/>',
  log: '<path d="M9 6h11M9 12h11M9 18h11M4.6 6h.01M4.6 12h.01M4.6 18h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7"/>',
  moon: '<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2z"/>',
  stock: '<path d="M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5z"/><path d="M3.5 8.5 12 13l8.5-4.5M12 13v7"/>',
  payroll: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.6 9.6v4.8M17.4 9.6v4.8"/>',
  admin: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.6M12 18.4V21M4.2 7.5l2.3 1.3M17.5 15.2l2.3 1.3M4.2 16.5l2.3-1.3M17.5 8.8l2.3-1.3"/>'
};
function icon(name) {
  return '<svg class="ico" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
}

const NAV = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'workers', label: 'العمال' },
  { id: 'payroll', label: 'قبض الشهر' },
  { id: 'orders', label: 'الطلبيات' },
  { id: 'products', label: 'البضاعة' },
  { id: 'stock', label: 'الجرد' },
  { id: 'log', label: 'السجل' },
  { id: 'admin', label: 'الإدارة' }
];

let draft = null;        // مسودة الطلب الجديد
let productDraft = null; // مسودة منتج
let productSearch = '';
let stockState = { date: todayStr(), counting: false };
let mvState = { productId: '' };
/* أسباب تعديل المخزن — كلمات نور */
const ADJUST_REASONS = ['جرد', 'تالف', 'مرتجع', 'غلط في التسجيل'];
let stockSearch = '';

const orderTotal = (o) => (o.items || []).reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
const monthKey = () => todayStr().slice(0, 7);

/* ---------------- شاشة الدخول ---------------- */
function loginHTML() {
  const demo = S.mode === 'demo';
  return `
  <div class="login">
    <button class="icon-btn login-theme" data-act="theme" title="الوضع الليلي">${icon(Theme.get() === 'dark' ? 'sun' : 'moon')}</button>
    <div class="lcard">
      <div class="lhead">
        <img src="${LOGO}" alt="${esc(CONFIG.factoryName)}">
        <div>
          <div class="lnm">${esc(CONFIG.factoryName)}</div>
          <div class="lmeta"><b>نسخة الإدارة</b> · ${demo ? 'نسخة تجريبية' : 'متصل بقاعدة البيانات'}</div>
        </div>
      </div>
      <hr>
      <form id="loginForm" onsubmit="return false">
        <div class="field"><label for="lgEmail">الإيميل</label>
          <input class="input" id="lgEmail" type="email" dir="ltr" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="name@example.com"></div>
        <div class="field"><label for="lgPass">الباسورد</label>
          <input class="input" id="lgPass" type="password" dir="ltr" autocomplete="current-password" placeholder="••••••"></div>
        <button class="btn primary block" data-act="login">دخول</button>
        <button class="lforgot" data-act="forgot-pass">نسيت الباسورد؟</button>
      </form>
      ${demo
        ? `<p class="ldemo">نسخة تجريبية — الدخول:<br><b dir="ltr">admin@greenlife.local</b> / <b dir="ltr">1234</b></p>`
        : `<p class="ldemo">مفيش تسجيل مفتوح. الإدارة هي اللي بتعمل الحسابات.</p>
      <details class="lfirst">
        <summary>أول مرة على قاعدة البيانات دي؟</summary>
        <div class="field"><label for="fnName">الاسم</label><input class="input" id="fnName" placeholder="مثال: الأب"></div>
        <div class="field"><label for="fnEmail">الإيميل</label><input class="input" id="fnEmail" type="email" dir="ltr" autocapitalize="none" spellcheck="false" placeholder="name@example.com"></div>
        <div class="field"><label for="fnPass">الباسورد</label><input class="input" id="fnPass" type="password" dir="ltr" placeholder="6 حروف على الأقل"></div>
        <button class="btn block" data-act="first-account">إنشاء حساب الإدارة الأول</button>
        <p class="hint" style="margin:8px 0 0">بيشتغل مرة واحدة بس: أول حساب على قاعدة البيانات بيبقى صاحب المصنع، وبعد كده بيتقفل لوحده.</p>
        <p class="hint" style="margin:6px 0 0">لو حسابك متعمل من لوحة سوبابيز قبل كده، ادخل بيه من فوق على طول.</p>
      </details>`}
    </div>
    <p class="lfoot">${esc(CONFIG.factoryName)} · نسخة ${esc(CONFIG.version || '0.1')}</p>
  </div>`;
}

/* ---------------- الهيكل ---------------- */
function shellHTML(route) {
  const alias = { worker: 'workers', order: 'orders' };
  const active = NAV.some((n) => n.id === (alias[route.name] || route.name)) ? (alias[route.name] || route.name) : '';
  return `
  <div class="topbar">
    <img class="mark-img" src="${LOGO}" alt="">
    <div>
      <div class="t1">${esc(CONFIG.factoryName)}</div>
      <div class="t2">${S.mode === 'demo' ? 'نسخة تجريبية' : 'متصل بقاعدة البيانات'}</div>
    </div>
    <div class="spacer"></div>
    <button class="icon-btn" data-act="theme" title="الوضع الليلي">${icon(Theme.get() === 'dark' ? 'sun' : 'moon')}</button>
    <button class="btn sm installbtn" id="installBtn" data-act="install" hidden>ثبّت التطبيق</button>
    <button class="user-chip" data-act="logout">
      <span class="dot"></span>${esc(S.user.name)} • خروج
    </button>
  </div>
  <nav class="nav">
    ${NAV.map((n) => `<a class="${n.id === active ? 'on' : ''}" data-act="nav" data-go="/${n.id}">${icon(n.id)}${n.label}</a>`).join('')}
  </nav>
  <main class="wrap" id="main">${viewHTML(route)}
    <p class="appfoot">${esc(CONFIG.factoryName)} · نسخة ${esc(CONFIG.version || '0.1')}</p>
  </main>`;
}

function viewHTML(route) {
  switch (route.name) {
    case 'workers': return viewWorkers();
    case 'worker': return viewWorker(route.arg);
    case 'payroll': return viewPayroll();
    case 'stock': return viewStock();
    case 'orders': return viewOrders();
    case 'order': return viewOrder(route.arg);
    case 'products': return viewProducts();
    case 'log': return viewLog();
    case 'admin': return viewAdmin();
    default: return viewHome();
  }
}

/* ---------------- الرئيسية ---------------- */
function viewHome() {
  const activeWorkers = S.workers.filter((w) => w.active !== false);
  const balances = activeWorkers.map((w) => ({ w, b: balanceOf(w.id) }));
  const debt = balances.filter((x) => x.b > 0).reduce((s, x) => s + x.b, 0);
  const owed = balances.filter((x) => x.b < 0).reduce((s, x) => s + Math.abs(x.b), 0);
  const openOrders = S.orders.filter((o) => ['new', 'in_progress', 'ready'].includes(o.status));
  const openValue = openOrders.reduce((s, o) => s + orderTotal(o), 0);
  const monthSales = S.orders.filter((o) => String(o.date || '').slice(0, 7) === monthKey() && o.status !== 'canceled').reduce((s, o) => s + orderTotal(o), 0);
  const monthWages = S.entries.filter((e) => e.kind === 'wage' && String(e.date || '').slice(0, 7) === monthKey());
  const wageTotal = monthWages.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const dueTotal = activeWorkers.reduce((sum, w) => sum + wageDue(w.id, monthKey()), 0);
  const topDebtors = balances.filter((x) => x.b > 0).sort((a, b) => b.b - a.b).slice(0, 4);
  const recent = S.log.slice(0, 6);

  return `
  <div class="phead">
    <h1 class="h1">الرئيسية</h1>
    <span class="pdate">${fmtDate(todayStr())}</span>
  </div>

  <div class="homegrid">
    <div class="card pad">
      <div class="secttl">العمال</div>
      <div class="kv"><span class="k">ديون على العمال</span><span class="v ${debt ? 'amount-pos' : ''}">${money(debt)}</span></div>
      <div class="kv"><span class="k">مستحق للعمال</span><span class="v ${owed ? 'amount-neg' : ''}">${money(owed)}</span></div>
      <div class="kv"><span class="k">عمال نشطين</span><span class="v">${num(activeWorkers.length)}</span></div>
    </div>
    <div class="card pad">
      <div class="secttl">الطلبيات والأجور — ${monthLabel(monthKey())}</div>
      <div class="kv"><span class="k">طلبيات مفتوحة</span><span class="v">${num(openOrders.length)}<span class="hint"> بقيمة ${money(openValue)}</span></span></div>
      <div class="kv"><span class="k">مبيعات الشهر</span><span class="v">${money(monthSales)}</span></div>
      <div class="kv"><span class="k">أجور اتسجلت الشهر ده</span><span class="v">${money(wageTotal)}</span></div>
      <div class="kv"><span class="k">مستحق في قبض الشهر</span><span class="v">${money(dueTotal)}</span></div>
    </div>
  </div>

  <div class="actions" style="margin-top:12px;justify-content:flex-start">
    <button class="btn primary" data-act="nav" data-go="/order/new">طلب جديد</button>
    <button class="btn" data-act="nav" data-go="/payroll">قبض الشهر</button>
    <button class="btn" data-act="nav" data-go="/workers">العمال</button>
  </div>

  ${topDebtors.length ? `
  <div class="section-head"><h2>أكبر ديون</h2><div class="spacer"></div><a class="hint" data-act="nav" data-go="/workers">كل العمال ←</a></div>
  <div class="card"><div class="tbl-wrap"><table class="tbl">
    <thead><tr><th>العامل</th><th>عليه</th></tr></thead>
    <tbody>${topDebtors.map(({ w, b }) => `<tr data-act="nav" data-go="/worker/${w.id}" style="cursor:pointer">
      <td style="font-weight:600">${esc(w.name)}</td>
      <td class="amount-pos">${money(b)}</td>
    </tr>`).join('')}</tbody>
  </table></div></div>` : ''}

  <div class="section-head"><h2>آخر الحركات</h2><div class="spacer"></div><a class="hint" data-act="nav" data-go="/log">السجل ←</a></div>
  <div class="card">
    ${recent.length ? `<div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>الوقت</th><th>اللي عملها</th><th>الحركة</th></tr></thead>
      <tbody>${recent.map((l) => `<tr>
        <td class="hint" style="white-space:nowrap">${fmtTime(l.at)}</td>
        <td>${esc(l.by || '—')}</td>
        <td>${esc(l.action)} ${esc(l.entity)}${l.label ? ' — ' + esc(l.label) : ''}${l.details ? ' <span class="hint">' + esc(l.details) + '</span>' : ''}</td>
      </tr>`).join('')}</tbody>
    </table></div>` : `<div class="empty">مفيش حركات لسه</div>`}
  </div>`;
}

let payrollState = { month: monthKey() };

/* ---------------- تصفية الشهر ---------------- */
/* ---------------- الجرد ---------------- */
function viewStock() {
  const q = (stockSearch || '').trim();
  const products = S.products
    .filter((p) => !q || String(p.code || '').includes(q) || String(p.name || '').includes(q))
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
  const rows = products.map((p) => ({ p, bal: stockBalance(p.id) }));
  const totalValue = S.products.reduce((sum, p) => sum + stockBalance(p.id) * (Number(p.price) || 0), 0);
  const moves = S.stock.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 20);
  const counting = !!stockState.counting;
  return `
  <div class="phead">
    <h1 class="h1">الجرد</h1>
    <span class="pdate">${fmtDate(todayStr())}</span>
  </div>

  <div class="sheet-tools">
    <input class="sheet-search" id="stockSearch" value="${esc(q)}" placeholder="دوّر بالكود أو الاسم">
    <span class="sheet-note">${num(rows.length)} من ${num(S.products.length)} صنف</span>
    <div class="spacer"></div>
    ${counting
      ? `<span class="sheet-note">اكتب العدد اللي اتعده — سيب اللي مااتعدش فاضي</span>
         <button class="btn sm" data-act="stock-count-cancel">إلغاء الجرد</button>
         <button class="btn sm primary" data-act="stock-count">تسجيل الجرد</button>`
      : `<button class="btn sm" data-act="stock-count-start">ابدأ الجرد</button>`}
  </div>

  <div class="sheet-wrap">
    <table class="sheet">
      <thead><tr>
        <th class="rn">#</th>
        <th class="c-name">الاسم</th>
        <th class="c-code">الكود</th>
        <th class="c-qty">الكمية</th>
        <th class="c-price">السعر</th>
      </tr></thead>
      <tbody>${rows.map(({ p, bal }, i) => `<tr>
        <td class="rn">${i + 1}</td>
        <td class="c-name"><div class="cell-inline">${p.photo ? `<span class="thumb sm"><img src="${p.photo}" alt=""></span>` : ''}<span class="cv" data-edit="name" data-id="${p.id}">${esc(p.name)}</span></div></td>
        <td class="c-code"><span class="cv num" dir="ltr" data-edit="code" data-id="${p.id}">${esc(p.code || '')}</span></td>
        <td class="c-qty">${counting
          ? `<div class="cell-count"><input class="cnt" id="cnt_${p.id}" data-p="${p.id}" data-bal="${bal}" data-price="${Number(p.price) || 0}" type="text" inputmode="decimal" data-num="1" step="any" placeholder="${num(bal)}"><span class="diff" id="diff_${p.id}">—</span></div>`
          : `<span class="cv num" data-edit="qty" data-id="${p.id}" data-bal="${bal}">${num(bal)}</span>`}</td>
        <td class="c-price"><span class="cv num" data-edit="price" data-id="${p.id}">${money(p.price)}</span></td>
      </tr>`).join('')}</tbody>
      <tfoot>
        <tr><td class="rn"></td><td class="sumlabel" colspan="2">قيمة المخزن</td><td class="c-qty"></td><td class="c-price num sumval" id="stockValue">${money(totalValue)}</td></tr>
        <tr><td class="rn"></td><td class="sumlabel" colspan="2">عدد الأصناف</td><td class="c-qty num sumval" id="stockCount">${num(S.products.length)}</td><td class="c-price"></td></tr>
      </tfoot>
    </table>
    ${rows.length ? '' : `<div class="sheet-empty">${q ? 'مفيش صنف بالكود أو الاسم ده' : 'ضيف بضاعة الأول من شاشة البضاعة'}</div>`}
  </div>

`;
}

/* تعديل خانة في الجدول بالدوس عليها */
let cellEdit = null;
function startCellEdit(span) {
  if (cellEdit || stockState.counting) return;
  const kind = span.dataset.edit;
  const pid = span.dataset.id;
  const p = S.products.find((x) => x.id === pid);
  if (!p) return;
  const before = kind === 'qty' ? Number(span.dataset.bal) : 0;
  const raw = kind === 'qty' ? String(before)
    : kind === 'price' ? String(Number(p.price) || 0)
    : kind === 'code' ? String(p.code || '')
    : String(p.name || '');
  const input = document.createElement('input');
  input.className = 'cell-input' + (kind === 'name' ? '' : ' num');
  if (kind === 'qty' || kind === 'price') { input.type = 'number'; input.step = 'any'; input.inputMode = 'decimal'; }
  else input.type = 'text';
  if (kind === 'code') input.dir = 'ltr';
  input.value = raw;
  span.replaceWith(input);
  input.focus();
  input.select();
  cellEdit = { input, kind, pid, before };
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); commitCellEdit(true); }
    else if (ev.key === 'Escape') { ev.preventDefault(); commitCellEdit(false); }
  });
  input.addEventListener('blur', () => { if (cellEdit) commitCellEdit(true); });
}

async function commitCellEdit(save) {
  const st = cellEdit;
  if (!st) return;
  cellEdit = null;
  const { input, kind, pid, before } = st;
  const p = S.products.find((x) => x.id === pid);
  const raw = String(input.value || '').trim();
  if (!save || !p) { render(); return; }
  try {
    if (kind === 'name') {
      if (!raw) { toast('الاسم مش فاضي'); return render(); }
      if (raw === p.name) return render();
      await Store.saveProduct(Object.assign({}, p, { name: raw }));
      await Store.log('تعديل', 'بضاعة', raw, 'الاسم');
    } else if (kind === 'code') {
      if (raw === String(p.code || '')) return render();
      await Store.saveProduct(Object.assign({}, p, { code: raw }));
      await Store.log('تعديل', 'بضاعة', p.name, 'الكود ' + raw);
    } else if (kind === 'price') {
      const v = Number(raw);
      if (!isFinite(v) || v < 0) { toast('السعر مش مظبوط'); return render(); }
      if (v === Number(p.price || 0)) return render();
      await Store.saveProduct(Object.assign({}, p, { price: v }));
      await Store.log('تعديل', 'بضاعة', p.name, 'السعر ' + money(v));
    } else if (kind === 'qty') {
      const v = Number(raw);
      if (!isFinite(v) || v < 0) { toast('الكمية مش مظبوطة'); return render(); }
      const diff = v - Number(before);
      if (diff === 0) return render();
      await Store.addStockMove({ productId: pid, kind: 'adjust', qty: diff, date: todayStr(), note: 'تعديل يدوي' });
      await Store.log('تعديل', 'مخزن — ' + p.name, '', (diff > 0 ? '+' : '−') + num(Math.abs(diff)));
    }
    await refresh(); render(); toast('اتحفظ');
  } catch (e) {
    toast(e && e.message ? e.message : 'مش قادر أحفظ');
    render();
  }
}

document.addEventListener('click', (ev) => {
  const span = ev.target && ev.target.closest ? ev.target.closest('[data-edit]') : null;
  if (!span) return;
  startCellEdit(span);
});

function viewPayroll() {
  const month = payrollState.month || monthKey();
  const workers = S.workers.filter((w) => w.active !== false);
  const runs = payrollRunsFor(month);
  const rows = workers.map((w) => {
    const piece = w.payType === 'piece';
    return {
      w, piece,
      days: daysFor(w.id, month),
      dayRate: piece ? 0 : dayRateFor(w.id, month),
      hours: overtimeHours(w.id, month),
      ot: overtimeFor(w.id, month),
      due: wageDue(w.id, month),
      paid: paidInMonth(w.id, month)
    };
  });
  const fresh = rows.filter((r) => !r.paid);
  const total = fresh.reduce((sum, r) => sum + r.due, 0);
  return `
  <div class="section-head" style="margin-top:0">
    <h2 style="font-size:19px">قبض الشهر</h2><div class="spacer"></div>
    <input class="input" type="month" id="payMonth" value="${month}" style="width:170px;padding:7px 10px">
  </div>
  <div class="card pad" style="margin-bottom:12px">
    <div class="kv"><span class="k">الشهر</span><span class="v">${monthLabel(month)}</span></div>
    <div class="kv"><span class="k">عمال مستحق لهم</span><span class="v">${fresh.length} من ${workers.length}</span></div>
    <div class="kv"><span class="k"><b>إجمالي القبض</b></span><span class="v" style="color:var(--brand);font-size:17px" id="payTotal">${money(total)}</span></div>
    <p class="hint" style="margin:8px 0 0">كل الأرقام هنا بتتكتب بإيدك: الأيام، اليومية، ساعات الإضافي. المبلغ بيتحسب لوحده (أيام × اليومية + ساعات × سعر الساعة)، وتقدر تكتبه بإيدك لو عايز مبلغ تاني.</p>
    <p class="hint" style="margin:4px 0 0">سعر ساعة الإضافي: <b>${money(otRate())}</b> — بيتغيّر من الإدارة.</p>
  </div>
  <div class="card">
    ${workers.length ? `<div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>العامل</th><th>أيام</th><th>اليومية</th><th>ساعات إضافي</th><th>المبلغ (ج.م)</th><th>داخل القبض</th></tr></thead>
      <tbody>${rows.map((r) => `<tr>
        <td>${esc(r.w.name)}${r.paid ? ' <span class="badge grey">اتسجل له أجر الشهر</span>' : ''}<div class="hint">${r.piece ? 'بالقطعة' : money(r.w.rate)}</div></td>
        <td><input class="input pay-days" data-w="${r.w.id}" id="payDays_${r.w.id}" type="text" inputmode="decimal" data-num="1" value="${r.days || ''}" placeholder="0" style="width:74px;padding:6px 8px;font-weight:700"></td>
        <td>${r.piece ? `<span class="hint">بالقطعة</span>` : `<input class="input pay-rate" data-w="${r.w.id}" id="payRate_${r.w.id}" type="text" inputmode="decimal" data-num="1" value="${r.dayRate}" style="width:100px;padding:6px 8px;font-weight:700">`}</td>
        <td><div class="othours"><input class="input pay-ot" data-w="${r.w.id}" id="payOt_${r.w.id}" type="text" inputmode="decimal" data-num="1" value="${r.hours || ''}" placeholder="0" style="width:74px;padding:6px 8px;font-weight:700"><span class="hint" id="payOtMoney_${r.w.id}">${r.ot ? money(r.ot) : '—'}</span></div></td>
        <td><input class="input pay-amt" data-w="${r.w.id}" id="payAmt_${r.w.id}" type="text" inputmode="decimal" data-num="1" value="${r.due}" style="width:132px;padding:7px 10px;font-weight:700"></td>
        <td style="text-align:center"><input type="checkbox" class="pay-inc" data-w="${r.w.id}" id="payInc_${r.w.id}" ${r.paid || r.due <= 0 ? '' : 'checked'} style="width:18px;height:18px"></td>
      </tr>`).join('')}</tbody>
    </table></div>` : `<div class="empty">مفيش عمال</div>`}
  </div>
  <button class="btn primary block" style="margin-top:12px" data-act="pay-run" data-month="${month}">تسجيل أجر الشهر للكل</button>
  <p class="hint" style="text-align:center;margin-top:8px">بيتسجلوا كلهم مرة واحدة، وكل مبلغ بيتسجل كأجر على حساب العامل.</p>

  <div class="section-head"><h2>تصفيات اتعملت (${runs.length})</h2></div>
  <div class="card">
    ${runs.length ? `<div class="list">${runs.map((r) => `
      <div class="item" style="cursor:default">
        <div class="av" style="width:44px;border-radius:12px;font-size:11px">${num(r.count)} عامل</div>
        <div class="body">
          <div class="n">${money(r.total)}</div>
          <div class="m">${monthLabel(r.month)} • ${fmtTime(r.at)}${r.by ? ' • سجّلها ' + esc(r.by) : ''}</div>
        </div>
        <div class="end"><button class="btn sm danger" data-act="pay-undo" data-id="${r.id}">تراجع</button></div>
      </div>`).join('')}</div>` : `<div class="empty">مفيش قبض للشهر ده لسه</div>`}
  </div>`;
}

/* ---------------- العمال ---------------- */
function viewWorkers() {
  const rows = S.workers.slice().sort((a, b) => (a.active === b.active ? String(a.name).localeCompare(String(b.name), 'ar') : a.active ? -1 : 1));
  const activeCount = S.workers.filter((w) => w.active !== false).length;
  return `
  <div class="phead">
    <h1 class="h1">العمال</h1>
    <span class="pdate">${num(S.workers.length)} عامل · ${num(activeCount)} نشطين</span>
  </div>
  <div class="actions" style="margin-bottom:12px">
    <button class="btn primary" data-act="nav" data-go="/worker/new">+ عامل</button>
  </div>
  <div class="card">
    ${rows.length ? `<div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>العامل</th><th>طريقة الأجر</th><th>الحساب</th></tr></thead>
      <tbody>${rows.map((w) => {
        const b = balanceOf(w.id);
        const bal = b > 0
          ? `<span class="amount-pos">عليه ${money(b)}</span>`
          : b < 0 ? `<span class="amount-neg">ليه ${money(-b)}</span>` : `<span class="hint">مسدد</span>`;
        return `<tr data-act="nav" data-go="/worker/${w.id}" style="cursor:pointer">
          <td style="font-weight:600">${esc(w.name)}${w.active === false ? ' <span class="hint">موقوف</span>' : ''}</td>
          <td class="hint">${payLabel(w)}</td>
          <td>${bal}</td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>` : `<div class="empty">ضيف أول عامل</div>`}
  </div>`;
}

function payLabel(w) {
  if (w.payType === 'monthly') return 'شهري ' + money(w.rate);
  if (w.payType === 'piece') return 'بالقطعة ' + num(w.rate) + ' ج.م';
  return 'يومي ' + money(w.rate);
}

function viewWorker(arg) {
  const parts = String(arg || '').split('/');
  const wid = parts[0], sub = parts[1];
  if (wid === 'new' || !wid) {
    const w = { name: '', phone: '', job: '', payType: 'daily', rate: '', active: true, notes: '' };
    return workerFormHTML(w, false);
  }
  const w = S.workers.find((x) => x.id === wid);
  if (!w) return `<div class="empty">العامل مش موجود</div>`;
  if (sub === 'edit') return workerFormHTML(w, true);
  const b = balanceOf(w.id);
  const entries = S.entries.filter((e) => e.workerId === w.id).sort((a, b2) => String(b2.date).localeCompare(String(a.date)));
  return `
  <a class="backlink" data-act="nav" data-go="/workers">← العمال</a>
  <div class="phead">
    <h1 class="h1">${esc(w.name)}</h1>
    <div style="display:flex;gap:10px;align-items:center">
      <span class="pdate">${w.phone ? esc(w.phone) : ''}</span>
      <button class="btn sm" data-act="nav" data-go="/worker/${w.id}/edit">تعديل</button>
    </div>
  </div>
  <div class="card pad">
    <div class="kv"><span class="k">${b > 0 ? 'عليه للمصنع' : b < 0 ? 'ليه عند المصنع' : 'الحساب'}</span>
      <span class="v ${b > 0 ? 'amount-pos' : b < 0 ? 'amount-neg' : ''}">${money(Math.abs(b))}</span></div>
    <div class="kv"><span class="k">طريقة الأجر</span><span class="v">${payLabel(w)}</span></div>
    <div class="kv"><span class="k">أيام ${monthLabel(monthKey())}</span><span class="v">${num(daysFor(w.id, monthKey()))} يوم</span></div>
    ${w.payType !== 'piece' ? `<div class="kv"><span class="k">اليومية</span><span class="v">${money(daysAmount(w.id, monthKey()))}</span></div>` : ''}
    <div class="kv"><span class="k">إضافي الشهر</span><span class="v">${money(overtimeFor(w.id, monthKey()))}</span></div>
    <div class="kv" style="border-bottom:0"><span class="k"><b>إجمالي المستحق</b></span><span class="v" style="color:var(--brand);font-size:17px">${money(wageDue(w.id, monthKey()))}</span></div>
  </div>

  <div class="section-head"><h2>تسجيل حركة</h2></div>
  <div class="card pad">
    <form id="entryForm" onsubmit="return false">
      <div class="row2">
        <div class="field"><label>النوع</label>
          <select id="eKind">
            <option value="advance">سلفة (خد فلوس)</option>
            <option value="wage">أجر (استحقاق)</option>
            <option value="deduction">خصم</option>
            <option value="repay">سداد (رجّع)</option>
          </select></div>
        <div class="field"><label>المبلغ (ج.م)</label><input class="input" id="eAmount" type="text" inputmode="decimal" data-num="1" min="0" step="any" placeholder="0"></div>
      </div>
      <div class="row2">
        <div class="field"><label>التاريخ</label><input class="input" id="eDate" type="date" value="${todayStr()}"></div>
        <div class="field"><label>ملاحظة</label><input class="input" id="eNote" placeholder="اختياري"></div>
      </div>
      ${w.payType !== 'piece' && Number(w.rate) > 0 ? `
      <div class="hint" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--card2);border:1px dashed var(--line);border-radius:11px;padding:9px 11px;margin-bottom:12px">
        <span>حساب سريع:</span>
        <input class="input" id="eDays" type="text" inputmode="decimal" data-num="1" min="0" step="any" placeholder="أيام" style="width:90px;padding:7px 10px">
        <span>× ${money(w.rate)}</span>
        <button class="btn sm" data-act="calc-wage" data-rate="${Number(w.rate)}">احسب</button>
        <b id="eCalc" style="color:var(--brand)"></b>
      </div>` : ''}
      <button class="btn primary block" data-act="entry-add" data-id="${w.id}">تسجيل</button>
    </form>
  </div>


  <div class="section-head"><h2>الحركات (${entries.length})</h2></div>
  <div class="card">
    ${entries.length ? `<div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>التاريخ</th><th>النوع</th><th>المبلغ</th><th>ملاحظات</th><th></th></tr></thead>
      <tbody>${entries.map((e) => `<tr>
        <td class="hint" style="white-space:nowrap">${fmtDateShort(e.date)}</td>
        <td>${KIND_LABEL[e.kind] || e.kind}</td>
        <td style="font-weight:700">${money(e.amount)}</td>
        <td class="hint">${esc(e.note || '')}${e.by ? ' · سجّلها ' + esc(e.by) : ''}</td>
        <td style="text-align:end"><button class="btn sm danger" data-act="entry-del" data-id="${e.id}">حذف</button></td>
      </tr>`).join('')}</tbody>
    </table></div>` : `<div class="empty">مفيش حركات لسه</div>`}
  </div>`;
}

function workerFormHTML(w, isEdit) {
  return `
  <a class="backlink" data-act="nav" data-go="/workers">← العمال</a>
  <h1 class="h1">${isEdit ? 'تعديل عامل' : 'عامل جديد'}</h1>
  <div class="card pad">
    <form id="workerForm" onsubmit="return false">
      <div class="field"><label>الاسم *</label><input class="input" id="wName" value="${esc(w.name)}" placeholder="اسم العامل"></div>
      <div class="field"><label>التليفون</label><input class="input" id="wPhone" value="${esc(w.phone || '')}" inputmode="tel"></div>
      <div class="row2">
        <div class="field"><label>طريقة الأجر</label>
          <select id="wPayType">
            <option value="daily" ${w.payType === 'daily' ? 'selected' : ''}>يومي</option>
            <option value="monthly" ${w.payType === 'monthly' ? 'selected' : ''}>شهري</option>
            <option value="piece" ${w.payType === 'piece' ? 'selected' : ''}>بالقطعة</option>
          </select></div>
        <div class="field"><label>السعر / اليومية</label><input class="input" id="wRate" type="text" inputmode="decimal" data-num="1" min="0" step="any" value="${esc(w.rate)}"></div>
      </div>
      <div class="field"><label>ملاحظات</label><textarea id="wNotes" rows="2">${esc(w.notes || '')}</textarea></div>
      <label class="hint" style="display:flex;gap:8px;align-items:center;margin-bottom:12px">
        <input type="checkbox" id="wActive" ${w.active !== false ? 'checked' : ''} style="width:auto"> شغّال
      </label>
      <button class="btn primary block" data-act="worker-save" data-id="${esc(w.id || '')}">${isEdit ? 'حفظ التعديل' : 'إضافة العامل'}</button>
      ${isEdit ? `<button class="btn danger block" style="margin-top:8px" data-act="worker-del" data-id="${esc(w.id)}">حذف العامل وكل حركاته</button>` : ''}
    </form>
  </div>`;
}

/* ---------------- الطلبيات ---------------- */
function viewOrders() {
  const rows = S.orders.slice().sort((a, b) => (b.no || 0) - (a.no || 0));
  return `
  <div class="section-head" style="margin-top:0">
    <h2 style="font-size:19px">الطلبيات (${S.orders.length})</h2><div class="spacer"></div>
    <button class="btn primary sm" data-act="nav" data-go="/order/new">+ طلب</button>
  </div>
  <div class="card">
    ${rows.length ? `<div class="list">${rows.map((o) => {
      const total = orderTotal(o);
      const rest = total - (Number(o.paid) || 0);
      return `<div class="item" data-act="nav" data-go="/order/${o.id}">
        <div class="av">#${esc(o.no)}</div>
        <div class="body">
          <div class="n">${esc(o.customer)}</div>
          <div class="m">${fmtDateShort(o.date)} • ${(o.items || []).length} صنف • ${rest > 0 ? 'باقي ' + money(rest) : 'مدفوع'}</div>
        </div>
        <div class="end">
          <div style="font-weight:700">${money(total)}</div>
          <span class="badge ${STATUS_CLASS[o.status] || 'grey'}">${STATUS_LABEL[o.status] || o.status}</span>
        </div>
      </div>`;
    }).join('')}</div>` : `<div class="empty">مفيش طلبيات</div>`}
  </div>`;
}

function viewOrder(arg) {
  if (arg === 'new' || !arg) return orderFormHTML(null);
  if (arg.endsWith('/edit')) return orderFormHTML(S.orders.find((o) => o.id === arg.split('/')[0]) || null);
  const o = S.orders.find((x) => x.id === arg);
  if (!o) return `<div class="empty">الطلب مش موجود</div>`;
  const total = orderTotal(o);
  const rest = total - (Number(o.paid) || 0);
  const orderMoves = S.stock.filter((m) => m.orderId === o.id).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return `
  <a class="backlink" data-act="nav" data-go="/orders">← الطلبيات</a>
  <div class="card pad">
    <div style="display:flex;align-items:center;gap:10px">
      <div style="flex:1">
        <div style="font-weight:700;font-size:17px">${esc(o.customer)}</div>
        <div class="hint">طلب #${esc(o.no)} • ${fmtDate(o.date)}${o.phone ? ' • ' + esc(o.phone) : ''}</div>
      </div>
      <span class="badge ${STATUS_CLASS[o.status] || 'grey'}">${STATUS_LABEL[o.status] || o.status}</span>
    </div>
    <div class="divider"></div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>صنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead>
      <tbody>${(o.items || []).map((it) => `<tr><td>${esc(it.name)}</td><td>${num(it.qty)}</td><td>${money(it.price)}</td><td><b>${money((Number(it.qty) || 0) * (Number(it.price) || 0))}</b></td></tr>`).join('')}</tbody>
    </table></div>
    <div class="totals">
      <div class="tr big"><span>إجمالي الطلب</span><span>${money(total)}</span></div>
      <div class="tr"><span>المدفوع</span><span>${money(o.paid)}</span></div>
      <div class="tr"><span>الباقي</span><span class="${rest > 0 ? 'amount-pos' : 'amount-neg'}">${money(rest)}</span></div>
    </div>
    ${o.notes ? `<p class="hint" style="margin-top:10px">ملاحظات: ${esc(o.notes)}</p>` : ''}
  </div>

  <div class="section-head"><h2>تغيير الحالة</h2></div>
  <div class="card pad">
    <div class="chips">
      ${Object.keys(STATUS_LABEL).map((k) => `<button class="pill ${o.status === k ? 'on' : ''}" data-act="order-status" data-id="${o.id}" data-status="${k}">${STATUS_LABEL[k]}</button>`).join('')}
    </div>
  </div>

  <div class="section-head"><h2>حركة المخزن على الطلب</h2><div class="spacer"></div><span class="hint">${num(orderMoves.length)} حركة</span></div>
  <div class="card">
    ${movesTableHTML(orderMoves, { hideOrder: true, empty: 'مفيش حركة مخزن على الطلب ده لسه' })}
    <form class="mvform" onsubmit="return false" style="margin-top:10px">
      <select id="mvProduct">
        ${((o.items || []).map((it) => S.products.find((x) => String(x.name).trim() === String(it.name).trim())).filter(Boolean)
          .filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i)
          .map((p) => `<option value="${p.id}">${esc(p.code ? p.code + ' — ' + p.name : p.name)}</option>`).join(''))
          || S.products.map((p) => `<option value="${p.id}">${esc(p.code ? p.code + ' — ' + p.name : p.name)}</option>`).join('')}
      </select>
      <select id="mvKind">
        <option value="out">طالع</option>
        <option value="in">داخل</option>
        <option value="adjust">تعديل</option>
      </select>
      <select id="mvReason" hidden>
        <option value="">سبب التعديل</option>
        ${ADJUST_REASONS.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}
      </select>
      <input id="mvQty" type="text" inputmode="decimal" data-num="1" placeholder="الكمية">
      <input id="mvDate" type="date" value="${todayStr()}">
      <input id="mvNote" placeholder="ملاحظة">
      <button class="btn sm primary" data-act="stock-move-add" data-order="${o.id}">تسجيل الحركة</button>
    </form>
  </div>

  <div class="actions" style="margin-top:14px">
    <button class="btn" data-act="nav" data-go="/order/${o.id}/edit">تعديل الطلب</button>
    <button class="btn danger" data-act="order-del" data-id="${o.id}">حذف الطلب</button>
  </div>`;
}

function orderFormHTML(o) {
  const isEdit = !!(o && o.id);
  if (!draft || draft.__for !== (isEdit ? o.id : 'new')) {
    draft = {
      __for: isEdit ? o.id : 'new',
      id: isEdit ? o.id : '',
      customer: isEdit ? o.customer : '',
      phone: isEdit ? (o.phone || '') : '',
      date: isEdit ? String(o.date).slice(0, 10) : todayStr(),
      status: isEdit ? o.status : 'new',
      paid: isEdit ? Number(o.paid) || 0 : 0,
      notes: isEdit ? (o.notes || '') : '',
      items: isEdit && o.items && o.items.length ? o.items.map((it) => ({ name: it.name, qty: it.qty, price: it.price })) : [{ name: '', qty: 1, price: '' }]
    };
  }
  return `
  <a class="backlink" data-act="nav" data-go="${isEdit ? '/order/' + o.id : '/orders'}">← رجوع</a>
  <h1 class="h1">${isEdit ? 'تعديل الطلب #' + esc(o.no) : 'طلب جديد'}</h1>
  <div class="card pad">
    <form id="orderForm" onsubmit="return false">
      <div class="row2">
        <div class="field"><label>اسم الزبون *</label><input class="input" data-of="customer" value="${esc(draft.customer)}" placeholder="اسم الزبون أو المحل"></div>
        <div class="field"><label>التليفون</label><input class="input" data-of="phone" value="${esc(draft.phone)}" inputmode="tel"></div>
      </div>
      <div class="row2">
        <div class="field"><label>التاريخ</label><input class="input" type="date" data-of="date" value="${draft.date}"></div>
        <div class="field"><label>المدفوع (ج.م)</label><input class="input" type="text" inputmode="decimal" data-num="1" min="0" step="any" data-of="paid" value="${draft.paid}"></div>
      </div>

      <div class="section-head" style="margin:6px 0 8px"><h2>الأصناف</h2><div class="spacer"></div>
        <button class="btn sm" data-act="item-add">+ صنف</button></div>
      <datalist id="prodlist">${S.products.map((p) => `<option value="${esc(p.name)}" data-price="${esc(p.price)}"></option>`).join('')}</datalist>
      <div id="itemsBox">${itemsHTML()}</div>
      <div class="totals" id="ordTotals">${totalsHTML()}</div>

      <div class="field" style="margin-top:12px"><label>ملاحظات</label><textarea rows="2" data-of="notes">${esc(draft.notes)}</textarea></div>
      <button class="btn primary block" data-act="order-save" data-id="${esc(draft.id)}">${isEdit ? 'حفظ التعديل' : 'حفظ الطلب'}</button>
    </form>
  </div>`;
}

function itemsHTML() {
  return draft.items.map((it, i) => `
    <div class="card pad" style="margin-bottom:10px;box-shadow:none;background:var(--card2)">
      <div class="row3">
        <div class="field" style="margin:0"><label>الصنف</label>
          <input class="input" list="prodlist" data-if="name" data-i="${i}" value="${esc(it.name)}" placeholder="مثال: شماعة"></div>
        <div class="field" style="margin:0"><label>الكمية</label>
          <input class="input" type="text" inputmode="decimal" data-num="1" min="0" step="any" data-if="qty" data-i="${i}" value="${esc(it.qty)}"></div>
        <div class="field" style="margin:0"><label>سعر الوحدة</label>
          <input class="input" type="text" inputmode="decimal" data-num="1" min="0" step="any" data-if="price" data-i="${i}" value="${esc(it.price)}" placeholder="0"></div>
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
        <span class="hint">إجمالي الصنف: <b style="color:var(--brand)">${money((Number(it.qty) || 0) * (Number(it.price) || 0))}</b></span>
        <span style="flex:1"></span>
        <button class="btn sm danger" data-act="item-del" data-i="${i}">حذف الصنف</button>
      </div>
    </div>`).join('');
}

function totalsHTML() {
  const total = draft.items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
  const paid = Number(draft.paid) || 0;
  return `
    <div class="tr big"><span>الإجمالي</span><span>${money(total)}</span></div>
    <div class="tr"><span>المدفوع</span><span>${money(paid)}</span></div>
    <div class="tr"><span>الباقي</span><span class="${total - paid > 0 ? 'amount-pos' : 'amount-neg'}">${money(total - paid)}</span></div>`;
}

/* ---------------- البضاعة ---------------- */
function viewProducts() {
  const q = (productSearch || '').trim();
  const list = S.products
    .filter((p) => !q || String(p.code || '').includes(q) || String(p.name || '').includes(q))
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
  const d = productDraft || { id: '', code: '', name: '', unit: 'قطعة', price: '', photo: '' };
  return `
  <div class="phead">
    <h1 class="h1">البضاعة</h1>
    <span class="pdate">${num(S.products.length)} صنف</span>
  </div>

  <div class="card pad">
    <form id="productForm" onsubmit="return false">
      <div class="row3">
        <div class="field" style="margin:0"><label>الكود</label><input class="input" id="pCode" dir="ltr" value="${esc(d.code || '')}" placeholder="2079"></div>
        <div class="field" style="margin:0"><label>الاسم *</label><input class="input" id="pName" value="${esc(d.name)}" placeholder="سلة زبالة جرين"></div>
        <div class="field" style="margin:0"><label>الوحدة</label><input class="input" id="pUnit" value="${esc(d.unit)}" placeholder="قطعة"></div>
      </div>
      <div class="row2" style="margin-top:10px">
        <div class="field" style="margin:0"><label>السعر (ج.م) *</label><input class="input" id="pPrice" type="text" inputmode="decimal" data-num="1" min="0" step="any" value="${esc(d.price)}" placeholder="80"></div>
        <div class="field" style="margin:0"><label>الصورة</label>
          <div class="photofield">
            <span class="thumb" id="pPhotoPrev">${d.photo ? `<img src="${d.photo}" alt="">` : ''}</span>
            <label class="photobtn" for="pPhoto">اختار صورة</label>
            <input type="file" id="pPhoto" accept="image/*" class="filehide">
            <span class="hint" id="pPhotoName">${d.photo ? 'في صورة' : 'مفيش صورة'}</span>
          </div>
        </div>
      </div>
      <div class="actions" style="margin-top:10px">
        <button class="btn primary" data-act="product-save" data-id="${esc(d.id)}">${d.id ? 'حفظ التعديل' : 'إضافة بضاعة'}</button>
        ${d.id ? `<button class="btn ghost" data-act="product-cancel">إلغاء</button>` : ''}
      </div>
    </form>
  </div>

  <div class="section-head"><h2>الأصناف</h2><div class="spacer"></div>
    <input class="input" id="prodSearch" value="${esc(q)}" placeholder="دوّر بالكود أو الاسم" style="width:200px;padding:7px 10px">
  </div>
  <div class="card">
    ${list.length ? `<div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>الاسم</th><th>الكود</th><th>الوحدة</th><th>السعر</th><th>الرصيد</th><th></th></tr></thead>
      <tbody>${list.map((p) => `<tr>
        <td><div class="withthumb"><span class="thumb">${p.photo ? `<img src="${p.photo}" alt="">` : ''}</span><b>${esc(p.name)}</b></div></td>
        <td class="hint" dir="ltr" style="text-align:start">${esc(p.code || '—')}</td>
        <td class="hint">${esc(p.unit || 'قطعة')}</td>
        <td style="white-space:nowrap">${money(p.price)}</td>
        <td class="num" style="white-space:nowrap"><b>${num(stockBalance(p.id))}</b></td>
        <td style="text-align:end;white-space:nowrap">
          <button class="btn sm" data-act="stock-move-open" data-id="${p.id}">حركة</button>
          <button class="btn sm" data-act="product-edit" data-id="${p.id}">تعديل</button>
        </td>
      </tr>${mvState.productId === p.id ? moveFormHTML(p) : ''}`).join('')}</tbody>
    </table></div>` : `<div class="empty">${q ? 'مفيش صنف بالكود أو الاسم ده' : 'ضيف أول بضاعة وسعرها'}</div>`}
  </div>
  <p class="hint" style="margin-top:10px">السعر هنا هو اللي بيتحط أوتوماتيك في الطلبات الجديدة، وتقدر تغيّره في أي طلب لوحده.</p>`;
}

/* ---------------- السجل ---------------- */
/* حركة على صنف من شاشة البضاعة (داخل / طالع / تعديل) */
function moveFormHTML(p) {
  return `<tr class="mvrow"><td colspan="6">
    <form class="mvform" onsubmit="return false">
      <span class="mvlabel">حركة على ${esc(p.name)}</span>
      <select id="mvKind">
        <option value="in">داخل</option>
        <option value="out">طالع</option>
        <option value="adjust">تعديل</option>
      </select>
      <select id="mvReason" hidden>
        <option value="">سبب التعديل</option>
        ${ADJUST_REASONS.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}
      </select>
      <input id="mvQty" type="text" inputmode="decimal" data-num="1" placeholder="الكمية">
      <input id="mvDate" type="date" value="${todayStr()}">
      <input id="mvNote" placeholder="ملاحظة">
      <button class="btn sm primary" data-act="stock-move-add" data-p="${p.id}">تسجيل</button>
      <button class="btn sm ghost" data-act="stock-move-cancel">إلغاء</button>
    </form>
  </td></tr>`;
}

/* جدول حركات المخزن — بيتعرض في السجل وفي الطلب */
function movesTableHTML(list, opts) {
  const o = opts || {};
  if (!list.length) return `<div class="empty">${o.empty || 'مفيش حركات على المخزن'}</div>`;
  return `<div class="tbl-wrap"><table class="tbl">
    <thead><tr><th>الصنف</th><th>التاريخ</th><th>النوع</th><th>الكمية</th>${o.hideOrder ? '' : '<th>الطلب</th>'}<th>ملاحظة</th></tr></thead>
    <tbody>${list.map((m) => {
      const pr = S.products.find((x) => x.id === m.productId);
      const ord = m.orderId ? S.orders.find((x) => x.id === m.orderId) : null;
      const sign = m.kind === 'out' ? '−' : m.kind === 'adjust' ? (Number(m.qty) < 0 ? '−' : '+') : '+';
      return `<tr>
        <td>${esc(pr ? (pr.code ? pr.code + ' — ' + pr.name : pr.name) : '—')}</td>
        <td class="hint" style="white-space:nowrap">${fmtDateShort(m.date)}</td>
        <td class="hint">${esc(STOCK_KIND[m.kind] || m.kind)}</td>
        <td style="font-weight:700;white-space:nowrap">${sign}${num(Math.abs(Number(m.qty) || 0))}</td>
        ${o.hideOrder ? '' : `<td>${ord ? `<button class="linkbtn" data-act="nav" data-go="/order/${ord.id}">#${esc(ord.no)}</button>` : '<span class="hint">—</span>'}</td>`}
        <td class="hint">${esc(m.note || '')}</td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
}

function viewLog() {
  const rows = S.log.slice(0, 200);
  return `
  <h1 class="h1">سجل الحركات</h1>
  <p class="sub">كل إضافة أو تعديل أو حذف بتتسجل باسم اللي عملها.</p>
  <div class="card">
    ${rows.length ? `<div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>الوقت</th><th>اللي عملها</th><th>الحركة</th><th>التفاصيل</th></tr></thead>
      <tbody>${rows.map((l) => `<tr>
        <td class="hint" style="white-space:nowrap">${fmtTime(l.at)}</td>
        <td>${esc(l.by || '—')}</td>
        <td>${esc(l.action)} ${esc(l.entity)}${l.label ? ' — ' + esc(l.label) : ''}</td>
        <td class="hint">${esc(l.details || '')}</td>
      </tr>`).join('')}</tbody>
    </table></div>` : `<div class="empty">مفيش حركات</div>`}
  </div>

  <div class="section-head"><h2>حركات المخزن</h2><div class="spacer"></div><span class="hint">${num(S.stock.length)} حركة</span></div>
  <div class="card">
    ${movesTableHTML(S.stock.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 200))}
  </div>
  <p class="hint" style="margin-top:10px">حركة المخزن بتتسجل من جوه الطلب (طالع للطلب) أو من شاشة البضاعة (داخل من الإنتاج).</p>`;
}

/* ---------------- الإدارة ---------------- */
function viewAdmin() {
  const demo = S.mode === 'demo';
  const accounts = S.accounts || [];
  return `
  <h1 class="h1">الإدارة</h1>
  <p class="sub">الحسابات والنسخ الاحتياطي وإعدادات المصنع.</p>

  <div class="card pad">
    <div class="kv"><span class="k">انت داخل باسم</span><span class="v">${esc(S.user.name)}</span></div>
    <div class="kv"><span class="k">نوع التشغيل</span><span class="v">${demo ? 'نسخة تجريبية — على الجهاز' : 'قاعدة بيانات مشتركة'}</span></div>
    <div class="kv"><span class="k">عدد العمال / الطلبيات</span><span class="v">${S.workers.length} / ${S.orders.length}</span></div>
  </div>

  <div class="section-head"><h2>إعدادات المصنع</h2></div>
  <div class="card pad">
    <form id="settingsForm" onsubmit="return false">
      <div class="row2">
        <div class="field" style="margin:0"><label>سعر ساعة الإضافي (ج.م)</label>
          <input class="input" id="setOtRate" type="text" inputmode="decimal" data-num="1" value="${num(otRate())}"></div>
        <div class="field" style="margin:0;align-self:end">
          <button class="btn primary" data-act="settings-save">حفظ الإعداد</button>
        </div>
      </div>
      <p class="hint" style="margin:8px 0 0">السعر ده واحد لكل العمال، وبيتحسب بيه الإضافي في قبض الشهر: الساعات × السعر.</p>
    </form>
  </div>

  <div class="section-head"><h2>الحسابات (${accounts.length})</h2></div>
  <div class="card">
    ${accounts.length ? `<div class="list">
      ${accounts.map((a) => `
        <div class="item" style="cursor:default">
          <div class="av">${esc(initial(a.name))}</div>
          <div class="body">
            <div class="n">${esc(a.name)} ${a.active === false ? '<span class="badge danger">متوقف</span>' : ''} ${a.role === 'owner' ? '<span class="badge brand">صاحب المصنع</span>' : ''}</div>
            <div class="m" dir="ltr" style="text-align:right">${esc(a.email || '')}</div>
          </div>
          <div class="end" style="display:flex;gap:6px">
            ${demo && a.id !== S.user.id ? `<button class="btn sm" data-act="account-toggle" data-id="${a.id}" data-active="${a.active === false ? '1' : '0'}">${a.active === false ? 'تفعيل' : 'تعطيل'}</button>` : ''}
            ${a.id !== S.user.id ? `<button class="btn sm danger" data-act="account-del" data-id="${a.id}">حذف</button>` : ''}
          </div>
        </div>`).join('')}
    </div>` : `<div class="empty">مفيش حسابات</div>`}
  </div>

  <div class="section-head"><h2>إضافة حساب</h2></div>
  <div class="card pad">
    <form id="accForm" onsubmit="return false">
      <div class="row2">
        <div class="field"><label>الاسم اللي يظهر في السجل *</label><input class="input" id="accName" placeholder="مثال: عبدالله"></div>
        <div class="field"><label>الإيميل *</label><input class="input" id="accEmail" type="email" dir="ltr" autocapitalize="none" spellcheck="false" placeholder="name@example.com"></div>
      </div>
      <div class="row2">
        <div class="field"><label>الباسورد *</label><input class="input" id="accPass" type="text" dir="ltr" placeholder="6 حروف على الأقل"></div>
        <div class="field"><label>النوع</label>
          <select id="accRole">
            <option value="admin">إدارة</option>
            <option value="owner">صاحب المصنع</option>
          </select></div>
      </div>
      <button class="btn primary" data-act="account-add">إضافة الحساب</button>
      <p class="hint" style="margin:10px 0 0">كل واحد بيدخل بإيمهيله والباسورد بتاعه، والاسم اللي كتبته هنا هو اللي بيتسجل مع كل حركة في السجل.</p>
    </form>
  </div>

  <div class="section-head"><h2>تغيير باسوردي</h2></div>
  <div class="card pad">
    <form id="passForm" onsubmit="return false">
      <div class="row2">
        <div class="field"><label>الباسورد الحالي</label><input class="input" id="pcCurrent" type="password" dir="ltr"></div>
        <div class="field"><label>الباسورد الجديد</label><input class="input" id="pcNew" type="password" dir="ltr"></div>
      </div>
      <button class="btn" data-act="pass-change">تغيير</button>
    </form>
  </div>

  <div class="section-head"><h2>النسخ الاحتياطي</h2></div>
  <div class="card pad">
    <div class="actions">
      <button class="btn primary" data-act="export-xlsx">تصدير كل البيانات (Excel)</button>
      <button class="btn" data-act="export-json">تنزيل نسخة من البيانات</button>
      ${demo ? `<button class="btn danger" data-act="reset-demo">رجّع البيانات التجريبية</button>` : ''}
    </div>
    <p class="hint" style="margin:10px 0 0">${demo
      ? 'النسخة دي ملف على جهازك — مفيدة قبل أي تجربة كبيرة.'
      : 'الخطة المجانية في سوبابيز مفيهاش نسخة احتياطية تلقائية، والمشروع بيتوقف لو قعد أسبوع من غير استخدام. نزّل ملف Excel ده كل فترة وخليه عندك.'}</p>
  </div>

  ${demo ? `
  <div class="section-head"><h2>تشغيل النسخة الحقيقية</h2></div>
  <div class="card pad">
    <ol class="hint" style="margin:0;padding-inline-start:18px;line-height:2">
      <li>افتح supabase.com واعمل مشروع جديد (مجاني).</li>
      <li>من SQL Editor الصق ملف <b>sql/supabase-setup.sql</b> كله وشغّله مرة واحدة.</li>
      <li>من Project Settings ← API خد Project URL والمفتاح (anon / publishable).</li>
      <li>حطهم في أول ملف <b>core.js</b> في <b>supabaseUrl</b> و <b>supabaseKey</b> وابني الملف تاني.</li>
      <li>افتح الأبلكيشن: أول حساب بيدخل بيبقى صاحب المصنع أوتوماتيك، وبعدها تعمل باقي الحسابات من هنا.</li>
    </ol>
  </div>` : ''}`;
}

/* =========================================================
   الأحداث
   ========================================================= */

document.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const id = el.dataset.id;

  try {
    if (act === 'nav') { draft = null; productDraft = null; go(el.dataset.go); return; }

    if (act === 'login') {
      const u = $('#lgEmail').value, pass = $('#lgPass').value;
      el.disabled = true;
      try {
        await Auth.login(u, pass);
        await refresh();
        render();
      } catch (e) { fail(e); }
      finally { el.disabled = false; }
      return;
    }
    if (act === 'first-account') {
      const name = ($('#fnName') || {}).value.trim();
      const email = ($('#fnEmail') || {}).value.trim();
      const pass = ($('#fnPass') || {}).value;
      if (!name || name.length < 2) return toast('اكتب الاسم');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast('اكتب إيميل صح');
      if (String(pass).length < 6) return toast('الباسورد 6 حروف على الأقل');
      el.disabled = true;
      try {
        await Auth.firstAccount({ name, email, password: pass });
        await refresh();
        render();
        toast('اتعمل حساب الإدارة');
      } catch (e) { fail(e); }
      finally { el.disabled = false; }
      return;
    }
    if (act === 'forgot-pass') {
      try {
        await Auth.forgotPassword($('#lgEmail').value);
        toast('بعتنالك لينك على الإيميل');
      } catch (e) { fail(e); }
      return;
    }
    if (act === 'account-add') {
      const name = $('#accName').value.trim();
      const email = $('#accEmail').value.trim();
      const password = $('#accPass').value;
      const role = $('#accRole').value;
      if (name.length < 2) return toast('اكتب الاسم');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast('اكتب إيميل صح');
      if (String(password).length < 6) return toast('الباسورد 6 حروف على الأقل');
      el.disabled = true;
      try {
        await Store.createAccount({ name, email, password, role });
        await Store.log('إضافة', 'حساب', name, email);
        await refresh(); render(); toast('اتعمل الحساب');
      } catch (e) { fail(e); }
      finally { el.disabled = false; }
      return;
    }
    if (act === 'account-toggle') {
      const active = el.dataset.active === '1';
      const acc = (S.accounts || []).find((a) => a.id === id);
      await Store.setAccountActive(id, active);
      await Store.log('تعديل', 'حساب', acc ? acc.name : '', active ? 'تفعيل' : 'تعطيل');
      await refresh(); render(); toast(active ? 'اتفعّل' : 'اتوقف');
      return;
    }
    if (act === 'account-del') {
      const acc = (S.accounts || []).find((a) => a.id === id);
      if (!confirm('تحذف حساب ' + (acc ? acc.name : '') + '؟ مش هيقدر يدخل تاني.')) return;
      await Store.deleteAccount(id);
      await Store.log('حذف', 'حساب', acc ? acc.name : '', '');
      await refresh(); render(); toast('اتحذف');
      return;
    }
    if (act === 'pass-change') {
      const cur = $('#pcCurrent').value, next = $('#pcNew').value;
      if (String(next).length < 6) return toast('الباسورد الجديد 6 حروف على الأقل');
      await Auth.changeMyPassword(cur, next);
      $('#pcCurrent').value = ''; $('#pcNew').value = '';
      toast('اتغيّر الباسورد');
      return;
    }
    if (act === 'theme') { Theme.toggle(); return; }
    if (act === 'install') { await doInstall(); return; }
    if (act === 'settings-save') {
      const val = Number(($('#setOtRate') || {}).value);
      if (!isFinite(val) || val < 0) return toast('السعر مش مظبوط');
      await Store.saveSettings({ otRate: val });
      await Store.log('تعديل', 'الإعدادات', 'سعر ساعة الإضافي', money(val));
      await refresh(); render(); toast('اتحفظ');
      return;
    }
    if (act === 'stock-move-open') { mvState.productId = id; render(); return; }
    if (act === 'stock-move-cancel') { mvState.productId = ''; render(); return; }
    if (act === 'stock-count-start') { stockState.counting = true; render(); return; }
    if (act === 'stock-count-cancel') { stockState.counting = false; render(); return; }
    if (act === 'stock-move-add') {
      const productId = el.dataset.p || mvState.productId || ($('#mvProduct') || {}).value || '';
      const kind = $('#mvKind').value;
      const qty = Number($('#mvQty').value);
      const date = $('#mvDate').value || todayStr();
      const note = $('#mvNote').value.trim();
      const orderId = el.dataset.order || '';
      if (!productId) return toast('اختار الصنف');
      if (!qty) return toast('اكتب الكمية');
      const pr = S.products.find((x) => x.id === productId);
      const ord = orderId ? S.orders.find((x) => x.id === orderId) : null;
      await Store.addStockMove({ productId, kind, qty, date, note, orderId });
      await Store.log('تسجيل', 'مخزن — ' + (STOCK_KIND[kind] || kind), pr ? pr.name : '', num(Math.abs(qty)) + (ord ? ' — طلب #' + ord.no : ''));
      mvState.productId = '';
      await refresh(); render(); toast('اتسجلت الحركة');
      return;
    }
    if (act === 'stock-move-del') {
      if (!confirm('تحذف الحركة دي من المخزن؟')) return;
      await Store.deleteStockMove(id);
      await Store.log('حذف', 'حركة مخزن', '', '');
      await refresh(); render(); toast('اتحذفت');
      return;
    }
    if (act === 'stock-count') {
      const inputs = Array.from(document.querySelectorAll('.cnt'));
      const lines = inputs.map((el) => {
        if (el.value === '' || el.value === null) return null;
        const counted = Number(el.value);
        const before = Number(el.dataset.bal);
        const pr = S.products.find((x) => x.id === el.dataset.p);
        return { productId: el.dataset.p, name: pr ? pr.name : '', before, counted, diff: counted - before };
      }).filter(Boolean);
      if (!lines.length) return toast('اكتب العدد اللي اتعده في صنف واحد على الأقل');
      const diffs = lines.filter((l) => l.diff !== 0);
      if (!diffs.length) return toast('مفيش فروق — الأعداد زي الرصيد المسجل');
      if (!confirm('تسجيل الجرد لـ ' + lines.length + ' صنف؟ فيه ' + diffs.length + ' صنف بفرق.')) return;
      el.disabled = true;
      try {
        const n = await Store.saveStockCount(todayStr(), lines);
        await Store.log('جرد', 'مخزن', fmtDateShort(todayStr()), n + ' صنف بفرق');
        stockState.counting = false;
        await refresh(); render(); toast('اتسجل الجرد');
      } catch (err) {
        el.disabled = false;
        toast(err && err.message ? err.message : 'مش قادر أسجل الجرد');
      }
      return;
    }
    if (act === 'pay-run') {
      const month = el.dataset.month || monthKey();
      const boxes = Array.from(document.querySelectorAll('.pay-inc')).filter((c) => c.checked);
      const valOf = (pre, wid) => {
        const el = document.getElementById(pre + wid);
        return el ? (Number(el.value) || 0) : 0;
      };
      const lines = boxes.map((c) => {
        const wid = c.dataset.w;
        const w = S.workers.find((x) => x.id === wid);
        const days = valOf('payDays_', wid);
        const rate = valOf('payRate_', wid);
        const hours = valOf('payOt_', wid);
        return {
          workerId: wid, name: w ? w.name : '',
          days, daysAmount: days * rate, overtime: hours * otRate(),
          amount: valOf('payAmt_', wid)
        };
      }).filter((l) => l.amount > 0);
      if (!lines.length) return toast('مفيش عمال داخلين القبض');
      const total = lines.reduce((sum, l) => sum + l.amount, 0);
      if (!confirm('تسجيل أجر ' + monthLabel(month) + ' لـ ' + lines.length + ' عامل بإجمالي ' + money(total) + '؟ بيتسجلوا كلهم مرة واحدة.')) return;
      el.disabled = true;
      try {
        const res = await Store.recordPayroll(month, lines);
        await Store.log('قبض', 'أجور', monthLabel(month), lines.length + ' عامل — ' + money(res.total));
        await refresh(); render(); toast('اتسجل قبض الشهر');
      } catch (err) {
        el.disabled = false;
        toast(err && err.message ? err.message : 'مش قادر أسجل القبض');
      }
      return;
    }
    if (act === 'pay-undo') {
      const run = (S.payroll || []).find((r) => r.id === id);
      const label = monthLabel(run ? run.month : '');
      if (!confirm('تراجع عن قبض ' + label + '؟ هيتشال الأجر اللي اتسجل فيه بس، الأرقام اللي كتبتها في قبض الشهر بتفضل زي ما هي.')) return;
      await Store.undoPayroll(id);
      await Store.log('تراجع', 'قبض', label, '');
      await refresh(); render(); toast('اتشال القبض');
      return;
    }
    if (act === 'retry-load') {
      el.disabled = true;
      try {
        S.loaded = false;
        await refresh();
        render();
      } catch (e) { fail(e); }
      finally { el.disabled = false; }
      return;
    }
    if (act === 'logout') { await Auth.logout(); return; }

    if (act === 'calc-wage') {
      const days = Number($('#eDays').value);
      const rate = Number(el.dataset.rate) || 0;
      if (!days || days <= 0) return toast('اكتب عدد الأيام');
      const total = days * rate;
      $('#eAmount').value = total;
      $('#eCalc').textContent = money(total);
      return;
    }
    if (act === 'entry-add') {
      const kind = $('#eKind').value;
      const amount = Number($('#eAmount').value);
      const date = $('#eDate').value || todayStr();
      const note = $('#eNote').value.trim();
      if (!amount || amount <= 0) return toast('اكتب مبلغ صح');
      await Store.addEntry({ workerId: id, date, kind, amount, note });
      const w = S.workers.find((x) => x.id === id);
      await Store.log('تسجيل', KIND_LABEL[kind], w ? w.name : '', money(amount) + (note ? ' — ' + note : ''));
      await refresh(); render(); toast('تم التسجيل');
      return;
    }
    if (act === 'entry-del') {
      if (!confirm('تحذف الحركة دي؟')) return;
      await Store.deleteEntry(id);
      await Store.log('حذف', 'حركة', '', '');
      await refresh(); render(); toast('تم الحذف');
      return;
    }
    if (act === 'worker-save') {
      const name = $('#wName').value.trim();
      if (!name) return toast('اكتب اسم العامل');
      const w = {
        id: id || undefined,
        name,
        phone: $('#wPhone').value.trim(),
        job: '',
        payType: $('#wPayType').value,
        rate: Number($('#wRate').value) || 0,
        notes: $('#wNotes').value.trim(),
        active: $('#wActive').checked
      };
      await Store.saveWorker(w);
      await Store.log(id ? 'تعديل' : 'إضافة', 'عامل', name, '');
      await refresh();
      toast(id ? 'تم التعديل' : 'تمت الإضافة');
      draft = null; go('/workers');
      return;
    }
    if (act === 'worker-del') {
      if (!confirm('تحذف العامل وكل حركاته؟ مش هينفع نرجّعهم.')) return;
      const w = S.workers.find((x) => x.id === id);
      await Store.deleteWorker(id);
      await Store.log('حذف', 'عامل', w ? w.name : '', '');
      await refresh(); toast('تم الحذف'); go('/workers');
      return;
    }

    if (act === 'product-save') {
      const name = $('#pName').value.trim();
      const code = $('#pCode').value.trim();
      const price = Number($('#pPrice').value);
      if (!name) return toast('اكتب اسم البضاعة');
      if (!price || price <= 0) return toast('اكتب سعر صح');
      const p = { id: id || undefined, code, name, unit: $('#pUnit').value.trim() || 'قطعة', price, active: true, photo: (productDraft && productDraft.photo) || '' };
      await Store.saveProduct(p);
      await Store.log(id ? 'تعديل' : 'إضافة', 'بضاعة', name, money(price));
      productDraft = null;
      await refresh(); render(); toast(id ? 'تم التعديل' : 'تمت الإضافة');
      return;
    }
    if (act === 'product-edit') {
      const p = S.products.find((x) => x.id === id);
      if (p) { productDraft = { id: p.id, code: p.code || '', name: p.name, unit: p.unit, price: p.price, photo: p.photo || '' }; render(); window.scrollTo(0, 0); }
      return;
    }
    if (act === 'product-cancel') { productDraft = null; render(); return; }

    if (act === 'item-add') {
      draft.items.push({ name: '', qty: 1, price: '' });
      $('#itemsBox').innerHTML = itemsHTML();
      $('#ordTotals').innerHTML = totalsHTML();
      return;
    }
    if (act === 'item-del') {
      const i = Number(el.dataset.i);
      if (draft.items.length <= 1) return toast('لازم صنف واحد على الأقل');
      draft.items.splice(i, 1);
      $('#itemsBox').innerHTML = itemsHTML();
      $('#ordTotals').innerHTML = totalsHTML();
      return;
    }
    if (act === 'order-save') {
      if (!draft.customer.trim()) return toast('اكتب اسم الزبون');
      const items = draft.items
        .filter((it) => it.name.trim() && Number(it.qty) > 0)
        .map((it) => ({ name: it.name.trim(), qty: Number(it.qty), price: Number(it.price) || 0 }));
      if (!items.length) return toast('ضيف صنف وكمية');
      const o = {
        id: draft.id || undefined,
        customer: draft.customer.trim(),
        phone: draft.phone.trim(),
        date: draft.date || todayStr(),
        status: draft.status || 'new',
        paid: Number(draft.paid) || 0,
        notes: draft.notes.trim(),
        items
      };
      const saved = await Store.saveOrder(o);
      const total = items.reduce((s, it) => s + it.qty * it.price, 0);
      await Store.log(draft.id ? 'تعديل' : 'إضافة', 'طلب', (saved && saved.no ? '#' + saved.no + ' — ' : '') + o.customer, 'الإجمالي ' + money(total));
      await refresh();
      toast(draft.id ? 'تم التعديل' : 'تم حفظ الطلب');
      const newId = saved && saved.id ? saved.id : draft.id;
      draft = null;
      go(newId ? '/order/' + newId : '/orders');
      return;
    }
    if (act === 'order-status') {
      const o = S.orders.find((x) => x.id === id);
      if (!o) return;
      const st = el.dataset.status;
      await Store.saveOrder({ id: o.id, customer: o.customer, phone: o.phone, date: o.date, status: st, paid: o.paid, notes: o.notes, items: o.items });
      await Store.log('تعديل', 'طلب', '#' + o.no + ' — ' + o.customer, 'الحالة: ' + STATUS_LABEL[st]);
      await refresh(); render(); toast('تم تغيير الحالة');
      return;
    }
    if (act === 'order-del') {
      const o = S.orders.find((x) => x.id === id);
      if (!confirm('تحذف الطلب ده؟')) return;
      await Store.deleteOrder(id);
      await Store.log('حذف', 'طلب', o ? '#' + o.no + ' — ' + o.customer : '', '');
      await refresh(); toast('تم الحذف'); go('/orders');
      return;
    }

    if (act === 'export-xlsx') {
      try {
        exportWorkbook();
        await Store.log('تصدير', 'نسخة احتياطية', 'ملف Excel', 'كل الجداول');
        toast('تم تنزيل ملف Excel');
      } catch (e) { fail(e); }
      return;
    }
    if (act === 'export-json') {
      const data = Local.db || { workers: S.workers, entries: S.entries, products: S.products, orders: S.orders, log: S.log };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'نسخة-المصنع-' + todayStr() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      toast('تم تنزيل النسخة');
      return;
    }
    if (act === 'reset-demo') {
      if (!confirm('هترجع البيانات التجريبية وتضيع أي حاجة كتبتها في النسخة التجريبية. متأكد؟')) return;
      Local.reset(); await refresh(); render(); toast('رجعت البيانات التجريبية');
      return;
    }
  } catch (e) { fail(e); }
});


/* =========================================================
   تصدير كل البيانات — ملف Excel واحد (.xlsx)
   ========================================================= */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

/* زيب من غير ضغط (STORE) — كفاية لملف Excel ومفيش مكتبات بره */
function zipStore(files) {
  const enc = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF;
  const dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;

  files.forEach((f) => {
    const name = enc.encode(f.name);
    const data = f.bytes;
    const crc = crc32(data);
    const lh = new Uint8Array(30 + name.length);
    const v = new DataView(lh.buffer);
    v.setUint32(0, 0x04034b50, true);
    v.setUint16(4, 20, true);
    v.setUint16(6, 0x0800, true);      // أسماء UTF-8
    v.setUint16(8, 0, true);           // STORE
    v.setUint16(10, dosTime, true);
    v.setUint16(12, dosDate, true);
    v.setUint32(14, crc, true);
    v.setUint32(18, data.length, true);
    v.setUint32(22, data.length, true);
    v.setUint16(26, name.length, true);
    v.setUint16(28, 0, true);
    lh.set(name, 30);
    parts.push(lh, data);

    const ch = new Uint8Array(46 + name.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    ch.set(name, 46);
    central.push(ch);
    offset += lh.length + data.length;
  });

  const centralSize = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const all = parts.concat(central, [end]);
  const total = all.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  all.forEach((p) => { out.set(p, at); at += p.length; });
  return out;
}

const xmlEsc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

function colName(i) {
  let s = '';
  let n = i + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function sheetXml(rows) {
  const body = rows.map((row, ri) => {
    const cells = row.map((cell, ci) => {
      const ref = colName(ci) + (ri + 1);
      if (cell === null || cell === undefined || cell === '') return '';
      const isNum = typeof cell === 'number' && isFinite(cell);
      if (isNum) return `<c r="${ref}"><v>${cell}</v></c>`;
      const st = ri === 0 ? ' s="1"' : '';
      return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${xmlEsc(cell)}</t></is></c>`;
    }).join('');
    return `<row r="${ri + 1}">${cells}</row>`;
  }).join('');

  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<sheetViews><sheetView rightToLeft="1" workbookViewId="0">'
    + '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'
    + '</sheetView></sheetViews>'
    + '<cols><col min="1" max="30" width="19" customWidth="1"/></cols>'
    + '<sheetData>' + body + '</sheetData></worksheet>';
}

function buildXlsx(sheets) {
  const enc = new TextEncoder();
  const used = {};
  const clean = sheets.map((s, i) => {
    let name = String(s.name || 'ورقة').replace(/[\\\/\?\*\[\]:]/g, ' ').trim().slice(0, 31) || ('ورقة' + (i + 1));
    let n = 2;
    while (used[name]) { name = (name.slice(0, 28) + ' ' + n).slice(0, 31); n++; }
    used[name] = true;
    return { name, rows: s.rows };
  });

  const files = [];
  const ct = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'];
  clean.forEach((s, i) => {
    ct.push(`<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
  });
  ct.push('</Types>');
  files.push({ name: '[Content_Types].xml', bytes: enc.encode(ct.join('')) });

  files.push({ name: '_rels/.rels', bytes: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
    + '</Relationships>') });

  const wb = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
    '<sheets>'];
  clean.forEach((s, i) => {
    wb.push(`<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`);
  });
  wb.push('</sheets></workbook>');
  files.push({ name: 'xl/workbook.xml', bytes: enc.encode(wb.join('')) });

  const rels = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'];
  clean.forEach((s, i) => {
    rels.push(`<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`);
  });
  rels.push(`<Relationship Id="rId${clean.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`);
  rels.push('</Relationships>');
  files.push({ name: 'xl/_rels/workbook.xml.rels', bytes: enc.encode(rels.join('')) });

  files.push({ name: 'xl/styles.xml', bytes: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
    + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
    + '<borders count="1"><border/></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>'
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
    + '</styleSheet>') });

  clean.forEach((s, i) => {
    files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, bytes: enc.encode(sheetXml(s.rows || [])) });
  });

  return zipStore(files);
}

/* أوراق الملف: كل جدول في ورقة، من اللي محمّل في الشاشة (بيشتغل من غير نت) */
function workbookSheets() {
  const wName = (id) => { const w = S.workers.find((x) => x.id === id); return w ? w.name : ''; };
  const pName = (id) => { const p = S.products.find((x) => x.id === id); return p ? p.name : ''; };
  const oLabel = (id) => {
    const o = S.orders.find((x) => x.id === id);
    return o ? '#' + o.no + ' — ' + o.customer : '';
  };
  const kindLabel = { wage: 'أجر', advance: 'سلفة', deduction: 'خصم', repay: 'سداد' };
  const statusLabel = { new: 'جديد', in_progress: 'تحت التنفيذ', ready: 'جاهز', delivered: 'تم التسليم', canceled: 'ملغي' };

  const workers = [['الاسم', 'التليفون', 'طريقة الأجر', 'السعر / اليومية', 'الحالة', 'ملاحظات', 'الرصيد']];
  S.workers.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar')).forEach((w) => {
    workers.push([
      w.name, w.phone || '',
      w.payType === 'piece' ? 'بالقطعة' : w.payType === 'monthly' ? 'شهري' : 'يومي',
      Number(w.rate) || 0,
      w.active === false ? 'موقوف' : 'نشط',
      w.notes || '',
      Number(balanceOf(w.id)) || 0
    ]);
  });

  const entries = [['التاريخ', 'العامل', 'النوع', 'المبلغ', 'ملاحظة', 'اللي سجلها']];
  S.entries.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).forEach((e) => {
    entries.push([e.date, wName(e.workerId), kindLabel[e.kind] || e.kind, Number(e.amount) || 0, e.note || '', e.by || '']);
  });

  const products = [['الكود', 'الاسم', 'الوحدة', 'السعر', 'الرصيد', 'قيمة المخزن', 'الحالة', 'ملاحظات']];
  S.products.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar')).forEach((p) => {
    const bal = stockBalance(p.id);
    products.push([p.code || '', p.name, p.unit || '', Number(p.price) || 0, bal, bal * (Number(p.price) || 0), p.active === false ? 'موقوف' : 'نشط', p.notes || '']);
  });

  const moves = [['التاريخ', 'الصنف', 'الحركة', 'الكمية', 'الطلب', 'ملاحظة', 'اللي عملها']];
  S.stock.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).forEach((m) => {
    moves.push([m.date, pName(m.productId), STOCK_KIND[m.kind] || m.kind, Number(m.qty) || 0, oLabel(m.orderId), m.note || '', m.by || '']);
  });

  const counts = [['تاريخ الجرد', 'الصنف', 'قبل', 'اتعد', 'الفرق', 'اللي عمله']];
  S.stockCounts.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).forEach((c) => {
    (c.lines || []).forEach((l) => {
      counts.push([c.date, l.name || pName(l.productId), Number(l.before) || 0, Number(l.counted) || 0, Number(l.diff) || 0, c.by || '']);
    });
  });

  const orders = [['رقم الطلب', 'الزبون', 'التليفون', 'التاريخ', 'الحالة', 'الأصناف', 'الإجمالي', 'المدفوع', 'الباقي', 'ملاحظات', 'اللي سجله']];
  S.orders.slice().sort((a, b) => Number(b.no) - Number(a.no)).forEach((o) => {
    const tot = orderTotal(o);
    const paid = Number(o.paid) || 0;
    const items = (o.items || []).map((it) => `${it.name} × ${num(it.qty)} × ${num(it.price)}`).join(' · ');
    orders.push(['#' + o.no, o.customer, o.phone || '', o.date, statusLabel[o.status] || o.status, items, tot, paid, tot - paid, o.notes || '', o.by || '']);
  });

  const payRows = [['الشهر', 'العامل', 'أيام', 'اليومية', 'ساعات إضافي', 'قيمة الإضافي', 'المبلغ', 'اتسجل في القبض']];
  S.payInputs.slice().sort((a, b) => String(b.month).localeCompare(String(a.month))).forEach((r) => {
    payRows.push([
      r.month, wName(r.workerId), Number(r.days) || 0, Number(r.dayRate) || 0,
      Number(r.hours) || 0, (Number(r.hours) || 0) * otRate(),
      Number(r.amount !== '' && r.amount != null ? r.amount : daysFor(r.workerId, r.month) * dayRateFor(r.workerId, r.month) + overtimeFor(r.workerId, r.month)),
      paidInMonth(r.workerId, r.month) ? 'اتسجل' : 'لسه'
    ]);
  });

  const runs = [['الشهر', 'الإجمالي', 'عدد العمال', 'اللي سجلها', 'وقت التسجيل']];
  S.payroll.slice().sort((a, b) => String(b.at).localeCompare(String(a.at))).forEach((r) => {
    runs.push([monthLabel(r.month), Number(r.total) || 0, Number(r.count) || 0, r.by || '', String(r.at || '').slice(0, 16).replace('T', ' ')]);
  });

  const log = [['الوقت', 'اللي عملها', 'الحركة', 'النوع', 'التفاصيل']];
  S.log.slice(0, 500).forEach((l) => {
    log.push([String(l.at || '').slice(0, 16).replace('T', ' '), l.by || '', l.action || '', l.entity || '', [l.label, l.details].filter(Boolean).join(' — ')]);
  });

  return [
    { name: 'العمال', rows: workers },
    { name: 'حركات العمال', rows: entries },
    { name: 'البضاعة', rows: products },
    { name: 'حركات المخزن', rows: moves },
    { name: 'الجرد', rows: counts },
    { name: 'الطلبيات', rows: orders },
    { name: 'أرقام الشهر', rows: payRows },
    { name: 'القبض', rows: runs },
    { name: 'السجل', rows: log }
  ];
}

function exportWorkbook() {
  const bytes = buildXlsx(workbookSheets());
  const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'بيانات-المصنع-' + todayStr() + '.xlsx';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  return blob;
}

/* الأرقام العربي والفارسي بتتحول إنجليزي في أي خانة رقمية، قبل أي حساب */
const AR_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/;
const AR_SEPS = /[\u066B\u066C]/;
function toLatinNum(v) {
  return String(v)
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/\u066B/g, '.').replace(/\u066C/g, '');
}
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (!t || !t.dataset || !t.dataset.num) return;
  if (!AR_DIGITS.test(t.value) && !AR_SEPS.test(t.value)) return;
  const pos = t.selectionStart;
  t.value = toLatinNum(t.value);
  try { t.setSelectionRange(pos, pos); } catch (e) {}
}, true);

/* إدخال في نموذج الطلب */
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (!t || !t.dataset) return;

  if (t.dataset.of) {                       // بيانات الطلب الأساسية
    if (!draft) return;
    if (t.dataset.of === 'paid') {
      draft.paid = Number(t.value) || 0;
      const box = $('#ordTotals');
      if (box) box.innerHTML = totalsHTML();
      return;
    }
    draft[t.dataset.of] = t.value;
    return;
  }

  if (t.dataset.if && draft) {              // بنود الطلب
    const i = Number(t.dataset.i);
    const f = t.dataset.if;
    if (!draft.items[i]) return;
    draft.items[i][f] = f === 'name' ? t.value : t.value;
    const box = $('#ordTotals');
    if (box) box.innerHTML = totalsHTML();
    if (f === 'qty' || f === 'price' || f === 'name') {
      const line = t.closest('.card');
      const hint = line ? line.querySelector('.hint b') : null;
      if (hint) hint.textContent = money((Number(draft.items[i].qty) || 0) * (Number(draft.items[i].price) || 0));
    }
  }
});

/* Enter في خانة الاسم */
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Enter') return;
  const el = document.activeElement;
  if (!el || (el.id !== 'lgEmail' && el.id !== 'lgPass')) return;
  ev.preventDefault();
  const b = document.querySelector('[data-act="login"]');
  if (b) b.click();
});

/* تغيير شهر قبض الشهر */
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (!t || !t.id) return;
  if (t.id === 'payMonth' && t.value) { payrollState.month = t.value; render(); }
});

/* البحث في البضاعة والجرد */
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (!t || !t.id) return;
  if (t.id === 'prodSearch' || t.id === 'stockSearch') {
    const val = t.value;
    if (t.id === 'prodSearch') productSearch = val; else stockSearch = val;
    const pos = t.selectionStart;
    render();
    const again = document.getElementById(t.id);
    if (again) { again.focus(); again.setSelectionRange(pos, pos); }
  }
});

/* صورة الصنف: بتتصغّر لـ 120 بكسل وتتحفظ مع الصنف */
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (!t || t.id !== 'pPhoto' || !t.files || !t.files[0]) return;
  const file = t.files[0];
  const note = document.getElementById('pPhotoName');
  if (note) note.textContent = 'بيتصغّر…';
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const size = 120;
      const c = document.createElement('canvas');
      c.width = size; c.height = size;
      const ctx = c.getContext('2d');
      const side = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      const data = c.toDataURL('image/jpeg', 0.82);
      productDraft = productDraft || {};
      productDraft.photo = data;
      const prev = document.getElementById('pPhotoPrev');
      if (prev) prev.innerHTML = '<img src="' + data + '" alt="">';
      if (note) note.textContent = 'الصورة اتظبطت';
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

/* الجرد: الفرق وقيمة المخزن بيتحدثوا مع أي عدد بيتكتب */
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (!t || !t.classList || !t.classList.contains('cnt')) return;
  const pid = t.dataset.p;
  const bal = Number(t.dataset.bal) || 0;
  const price = Number(t.dataset.price) || 0;
  const filled = t.value !== '';
  const counted = filled ? Number(t.value) : bal;
  const diff = counted - bal;
  const diffEl = document.getElementById('diff_' + pid);
  const valEl = document.getElementById('val_' + pid);
  if (diffEl) {
    if (!filled) { diffEl.textContent = '—'; diffEl.className = 'diff'; }
    else if (diff === 0) { diffEl.textContent = 'مطابق'; diffEl.className = 'diff ok'; }
    else {
      diffEl.textContent = (diff > 0 ? '+' : '−') + num(Math.abs(diff));
      diffEl.className = 'diff ' + (diff > 0 ? 'pos' : 'neg');
    }
  }
  if (valEl) valEl.textContent = money(counted * price);
  let total = 0;
  document.querySelectorAll('.cnt').forEach((el) => {
    const b = Number(el.dataset.bal) || 0;
    const pr = Number(el.dataset.price) || 0;
    const c = el.value !== '' ? Number(el.value) : b;
    total += c * pr;
  });
  const box = document.getElementById('stockValue');
  if (box) box.textContent = money(total);
});

/* أرقام قبض الشهر: كل خانة بتتكتب بإيد، والمبلغ والإجمالي بيتحسبوا مع الكتابة */
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (!t || !t.classList) return;
  const isDays = t.classList.contains('pay-days');
  const isRate = t.classList.contains('pay-rate');
  const isOt = t.classList.contains('pay-ot');
  const isAmt = t.classList.contains('pay-amt');
  if (!isDays && !isRate && !isOt && !isAmt) return;
  const wid = t.dataset.w;
  const valOf = (pre) => { const el = document.getElementById(pre + wid); return el ? (Number(el.value) || 0) : 0; };
  if (isOt) {
    const moneyCell = document.getElementById('payOtMoney_' + wid);
    const h = valOf('payOt_');
    if (moneyCell) moneyCell.textContent = h ? money(h * otRate()) : '—';
  }
  if (!isAmt) {
    const days = valOf('payDays_');
    const rate = valOf('payRate_');
    const hours = valOf('payOt_');
    const amt = document.getElementById('payAmt_' + wid);
    if (amt) amt.value = String(Math.round((days * rate + hours * otRate()) * 100) / 100);
  }
  recalcPayrollTotal();
});

document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (!t || !t.classList || !t.dataset || !t.dataset.w) return;
  const fields = { 'pay-days': 'days', 'pay-rate': 'dayRate', 'pay-ot': 'hours', 'pay-amt': 'amount' };
  let field = '';
  Object.keys(fields).forEach((c) => { if (t.classList.contains(c)) field = fields[c]; });
  if (!field) return;
  const wid = t.dataset.w;
  const month = payrollState.month || monthKey();
  const patch = {};
  patch[field] = t.value;
  if (field !== 'amount') patch.amount = '';   // أي تغيير في الأيام أو اليومية أو الساعات بيرجّع المبلغ للحساب التلقائي
  Store.setPayInput(wid, month, patch)
    .then(() => refresh())
    .catch((e) => toast(e && e.message ? e.message : 'مش قادر أحفظ أرقام الشهر'));
});

/* إجمالي القبض بيتحدث مع أي تعديل في المبالغ أو العلامات */
function recalcPayrollTotal() {
  const box = document.getElementById('payTotal');
  if (!box) return;
  let total = 0;
  document.querySelectorAll('.pay-inc').forEach((c) => {
    if (!c.checked) return;
    const el = document.getElementById('payAmt_' + c.dataset.w);
    total += Number(el ? el.value : 0) || 0;
  });
  box.textContent = money(total);
}
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t && t.classList && t.classList.contains('pay-amt')) recalcPayrollTotal();
});
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t && t.classList && t.classList.contains('pay-inc')) recalcPayrollTotal();
});

/* اختيار منتج من القائمة يملأ السعر */
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (!t || !t.dataset || t.dataset.if !== 'name' || !draft) return;
  const i = Number(t.dataset.i);
  const p = S.products.find((x) => String(x.name).trim() === String(t.value).trim());
  if (!p) return;
  draft.items[i].name = p.name;
  draft.items[i].price = Number(p.price) || 0;
  $('#itemsBox').innerHTML = itemsHTML();
  $('#ordTotals').innerHTML = totalsHTML();
});

/* =========================================================
   التشغيل
   ========================================================= */
let rendering = false;
async function render() {
  if (rendering) return;
  rendering = true;
  const app = $('#app');
  try {
    if (!S.user) { app.innerHTML = loginHTML(); return; }
    if (!S.loaded) {
      app.innerHTML = '<div class="empty">بنجهّز البيانات…</div>';
      await refresh();
    }
    app.innerHTML = shellHTML(route());
    window.scrollTo(0, 0);
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="wrap"><div class="card pad">
      <h2 style="margin:0 0 8px">مش قادر أحمّل البيانات</h2>
      <p class="hint">${esc(e && e.message ? e.message : e)}</p>
      ${S.mode === 'cloud' ? `<p class="hint">لو المشروع في سوبابيز متوقف (بيحصل لو مفيش استخدام لمدة أسبوع)، افتح supabase.com ← المشروع ← Restore project، وبعد ما يرجع دوس «حاول تاني».</p>` : ''}
      <div class="actions">
        <button class="btn primary" data-act="retry-load">حاول تاني</button>
        <button class="btn" data-act="logout">رجوع للدخول</button>
      </div></div></div>`;
  } finally {
    rendering = false;
  }
}

(async function boot() {
  Theme.set(Theme.get());
  setTimeout(() => {
    let seen = '1';
    try { seen = localStorage.getItem('install_hint_done') || ''; } catch (e) {}
    if (installEvent && !seen) {
      toast('تقدر تثبّت التطبيق على اللاب: من قايمة كروم ⋮ ← تثبيت التطبيق');
      try { localStorage.setItem('install_hint_done', '1'); } catch (e) {}
    }
  }, 2500);
  try { await Auth.init(); } catch (e) { console.warn(e); }
  render();
})();


/* =========================================================
   تثبيت التطبيق على اللاب (PWA)
   ========================================================= */
let installEvent = null;
function showInstallBtn() {
  const b = document.getElementById('installBtn');
  if (b) b.hidden = false;
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
  showInstallBtn();
});
window.addEventListener('appinstalled', () => {
  installEvent = null;
  const b = document.getElementById('installBtn');
  if (b) b.hidden = true;
  try { localStorage.setItem('install_hint_done', '1'); } catch (e) {}
  toast('التطبيق اتثبت — هتلاقيه على الديسك توب');
});

async function doInstall() {
  if (!installEvent) {
    toast('من قايمة كروم (⋮) فوق على اليمين ← تثبيت التطبيق');
    return;
  }
  installEvent.prompt();
  const res = await installEvent.userChoice;
  if (res && res.outcome === 'accepted') {
    const b = document.getElementById('installBtn');
    if (b) b.hidden = true;
  }
  installEvent = null;
}
