'use strict';
{
/* ---------- Settings you may want to change ---------- */
const METHODS = ['MTN MoMo', 'Telecel Cash', 'AT Money', 'Bank transfer', 'Cash', 'Card', 'Other'];
const CURRENCIES = ['GH₵', '₦', 'KSh', 'USh', 'TSh', 'R', 'CFA', '$', '£', '€'];
const KEY = 'sika.v1', DRAFT = 'sika.draft', BACKUP = 'sika.backup', LATER = 'sika.later';

/* ---------- Helpers. Money is held as whole pesewas/cents. ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const str = (v, n = 200) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, n);
const num = v => { const n = parseFloat(String(v ?? '').replace(/[,\s]/g, '')); return Number.isFinite(n) ? n : 0; };
const cents = v => Math.round(num(v) * 100);
const plain = c => (c / 100).toFixed(2);
const money = (c, cur) => cur + ' ' + (c / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const badNum = v => v.trim() !== '' && !/^\d[\d,\s]*(\.\d*)?$|^\.\d+$/.test(v.trim());
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const isoDay = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const calc = r => {
  const sub = r.items.reduce((a, i) => a + Math.round(i.q * i.p), 0), total = sub - r.disc + r.fee;
  const paid = r.pays.reduce((a, p) => a + p.a, 0);
  return { sub, total, paid, bal: total - paid };
};
const status = r => r.void ? 'Cancelled' : calc(r).bal > 0 ? 'Part paid' : 'Paid';

/* ---------- Storage (this phone only) ---------- */
const fixShop = s => ({ name: str(s?.name, 60), phone: str(s?.phone, 30), place: str(s?.place, 80), cur: CURRENCIES.includes(s?.cur) ? s.cur : 'GH₵', cc: str(s?.cc ?? '233', 4).replace(/\D/g, ''), foot: str(s?.foot ?? 'Thank you for buying from us.', 140), logo: /^data:image\/(png|jpeg);base64,/.test(s?.logo) ? s.logo : '' });
const int = v => Math.max(0, Math.round(Number(v) || 0));
const time = v => Number(v) > 0 ? Number(v) : Date.now();
const fixReceipt = r => ({ id: str(r.id, 40).replace(/[^\w]/g, '') || uid(), no: int(r.no), at: time(r.at), name: str(r.name, 80), phone: str(r.phone, 20), cur: CURRENCIES.includes(r.cur) ? r.cur : 'GH₵',
  items: (Array.isArray(r.items) ? r.items : []).map(i => ({ n: str(i.n, 80), q: Math.max(0, Number(i.q) || 0), p: int(i.p) })), disc: int(r.disc), fee: int(r.fee),
  pays: (Array.isArray(r.pays) ? r.pays : []).map(p => ({ a: int(p.a), m: str(p.m, 30), ref: str(p.ref, 60), at: time(p.at) })), note: str(r.note, 160), void: !!r.void });
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const fixAll = d => ({ shop: fixShop(d?.shop), list: (Array.isArray(d?.list) ? d.list : []).filter(r => r && typeof r === 'object').map(fixReceipt) });
let S = fixAll(read(KEY));
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(S)); $('warn').hidden = true; return true; }
  catch { $('warn').textContent = 'This browser is not saving receipts. Save a backup under My shop, or free up space.'; $('warn').hidden = false; return false; }
};
const numbered = r => 'No. ' + String(r.no || 1).padStart(4, '0');
const nextNo = () => S.list.reduce((a, r) => Math.max(a, r.no), 0) + 1;

/* ---------- The receipt picture ---------- */
let logo = null;
const loadLogo = () => new Promise(ok => { if (!S.shop.logo) { logo = null; return ok(); } const i = new Image(); i.onload = () => { logo = i; ok(); }; i.onerror = () => { logo = null; ok(); }; i.src = S.shop.logo; });
const INK = '#1b2768', RED = '#c4162a', W = 640, M = 40;
const paint = r => {
  const cv = document.createElement('canvas'), x = cv.getContext('2d'), c = calc(r), s = S.shop;
  const font = (z, w) => { x.font = `${w} ${z}px Archivo, Arial, sans-serif`; };
  const wrap = (t, max) => {
    const out = []; let line = '';
    for (let w of String(t).split(/\s+/)) {
      while (x.measureText(w).width > max) { let k = w.length; while (k > 1 && x.measureText(w.slice(0, k)).width > max) k--; if (line) { out.push(line); line = ''; } out.push(w.slice(0, k)); w = w.slice(k); }
      const t2 = line ? line + ' ' + w : w; if (x.measureText(t2).width > max) { out.push(line); line = w; } else line = t2;
    }
    if (line) out.push(line); return out;
  };
  const go = H => {
    let y = M;
    const text = (t, { z = 22, w = 400, col = INK, max = W - 2 * M, at = M, al = 'left', keep = false } = {}) => {
      font(z, w); x.fillStyle = col; x.textAlign = al; x.textBaseline = 'top';
      const L = wrap(t, max); L.forEach((l, i) => x.fillText(l, at, y + i * z * 1.28)); const h = L.length * z * 1.28; if (!keep) y += h; return h;
    };
    const rule = (d = 2) => { x.fillStyle = INK; x.fillRect(M, y, W - 2 * M, d); y += d + 16; };
    if (H) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, H - 12); for (let i = 32; i > 0; i--) x.lineTo((i - .5) * 20, H), x.lineTo((i - 1) * 20, H - 12); x.closePath(); x.fill(); }
    const top = y; let left = M;
    if (logo) { const k = Math.min(92 / logo.width, 92 / logo.height); x.drawImage(logo, M, y, logo.width * k, logo.height * k); left = M + logo.width * k + 20; }
    text(s.name || 'Your shop name', { z: 36, w: 800, at: left, max: W - M - left });
    const sub = [s.phone, s.place].filter(Boolean).join(', '); if (sub) text(sub, { z: 20, at: left, max: W - M - left });
    if (logo) y = Math.max(y, top + 92);
    y += 18; rule(4);
    text(numbered(r), { z: 26, w: 800, col: RED, at: W - M, al: 'right', max: 220, keep: true }); text('Payment receipt', { z: 26, w: 800, max: 330 });
    text(day(r.at), { z: 20 }); y += 12;
    text('Received from', { z: 18 }); text(r.name || 'Customer', { z: 24, w: 600 }); y += 14; rule();
    for (const i of r.items) {
      const h = text(money(Math.round(i.q * i.p), ''), { w: 600, at: W - M, al: 'right', max: 200, keep: true });
      const nh = text(i.n || 'Item', { w: 600, max: 370 }); y += Math.max(0, h - nh);
      text(`${i.q} × ${money(i.p, '').trim()}`, { z: 18 }); y += 10;
    }
    y += 4; rule();
    const t0 = y, line = (a, b, o = {}) => { text(b, { ...o, at: W - M, al: 'right', max: 230, keep: true }); text(a, { ...o, at: 270, max: 150 }); y += 6; };
    if (r.disc || r.fee) line('Subtotal', money(c.sub, r.cur), { z: 20 });
    if (r.fee) line('Delivery', money(r.fee, r.cur), { z: 20 });
    if (r.disc) line('Discount', '− ' + money(r.disc, r.cur), { z: 20 });
    line('Total', money(c.total, r.cur), { z: 24, w: 800 });
    line('Paid', money(c.paid, r.cur), { z: 24, w: 800 });
    if (c.bal > 0) line('Balance', money(c.bal, r.cur), { z: 24, w: 800, col: RED });
    y = Math.max(y, t0 + 120);
    if (c.total > 0) { const w = r.void ? 'CANCELLED' : c.bal > 0 ? 'PART PAID' : 'PAID'; x.save(); x.translate(M + 98, t0 + 58); x.rotate(-.14); x.globalAlpha = .85; font(w.length > 4 ? 27 : 44, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; const b = x.measureText(w).width + 28; x.strokeStyle = x.fillStyle = RED; x.lineWidth = 4; x.strokeRect(-b / 2, -33, b, 66); x.fillText(w, 0, 3); x.restore(); }
    y += 10; rule();
    for (const p of r.pays) text(`${money(p.a, r.cur)} by ${p.m}, ${day(p.at)}${p.ref ? '. ID ' + p.ref : ''}`, { z: 18 });
    if (r.note) { y += 10; text(r.note, { z: 20, w: 600 }); }
    if (s.foot) { y += 16; text(s.foot, { z: 20 }); }
    return y + 44;
  };
  cv.width = W; cv.height = 10; const H = Math.ceil(go(0)); cv.width = W * 2; cv.height = H * 2; x.scale(2, 2); go(H); return cv;
};
const words = r => {
  const c = calc(r), m = v => money(v, r.cur), L = [`*${S.shop.name || 'Payment receipt'}*`, `Payment receipt ${numbered(r)}`, day(r.at)];
  if (r.void) L.push('*CANCELLED*');
  L.push('', `Received from: ${r.name || 'Customer'}`, '', ...r.items.map(i => `${i.q} × ${i.n}: ${m(Math.round(i.q * i.p))}`));
  if (r.fee) L.push(`Delivery: ${m(r.fee)}`); if (r.disc) L.push(`Discount: −${m(r.disc)}`);
  L.push('', `*Total: ${m(c.total)}*`, `*Paid: ${m(c.paid)}*`); if (c.bal > 0) L.push(`*Balance: ${m(c.bal)}*`);
  r.pays.forEach(p => L.push(`${m(p.a)} by ${p.m}, ${day(p.at)}${p.ref ? ' (ID ' + p.ref + ')' : ''}`));
  if (r.note) L.push('', r.note); if (S.shop.foot) L.push('', S.shop.foot);
  return L.join('\n');
};
const waNumber = p => { const plus = p.trim().startsWith('+'); let d = p.replace(/\D/g, ''); if (!d) return ''; if (d.startsWith('00')) return d.slice(2); if (plus) return d; if (d.startsWith('0')) return S.shop.cc + d.slice(1); return d.length <= 9 ? S.shop.cc + d : d; };

/* ---------- Small UI pieces ---------- */
let tt; const toast = t => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 2600); };
let yes; const ask = (h, t, b, f) => { $('dch').textContent = h; $('dct').textContent = t; $('c-ok').textContent = b; $('c-no').hidden = !f; yes = f; $('dc').showModal(); };
$('c-ok').onclick = () => { $('dc').close(); yes?.(); };
document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => b.closest('dialog').close());
const opts = a => a.map(v => `<option>${esc(v)}</option>`).join('');
$('method').innerHTML = $('p-m').innerHTML = opts(METHODS); $('s-cur').innerHTML = opts(CURRENCIES);
const framed = window.top !== window.self;
let downloads = null;
const saveFile = async (filename, data, type) => {
  if (downloads) { try { await downloads.save({ filename, data }); toast('Saved'); return true; } catch (e) { if (e?.code !== 'declined') toast('Could not save here'); } return false; }
  const u = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); return true;
};

/* ---------- New receipt form ---------- */
const FIELDS = ['name', 'phone', 'method', 'paid', 'ref', 'fee', 'disc', 'date', 'note'];
let editing = '';
const itemRow = (i = {}) => { const d = document.createElement('div'); d.className = 'it'; d.innerHTML = `<label>Item<input data-k="n" list="goods" maxlength="80"></label><label>Qty<input data-k="q" inputmode="decimal"></label><label>Price each<input data-k="p" inputmode="decimal" placeholder="0.00"></label><button type="button" aria-label="Remove item">×</button>`; for (const e of d.querySelectorAll('input')) e.value = i[e.dataset.k] ?? (e.dataset.k === 'q' ? '1' : ''); d.querySelector('button').onclick = () => { d.remove(); if (!$('items').children.length) $('items').append(itemRow()); change(); }; return d; };
const readDraft = () => ({ ...Object.fromEntries(FIELDS.map(k => [k, $(k).value])), editing, items: [...$('items').children].map(d => Object.fromEntries([...d.querySelectorAll('input')].map(e => [e.dataset.k, e.value]))) });
const setDraft = d => { FIELDS.forEach(k => $(k).value = d?.[k] ?? (k === 'method' ? METHODS[0] : '')); if (!$('method').value) $('method').value = 'Other'; editing = S.list.some(r => r.id === d?.editing) ? d.editing : ''; $('items').replaceChildren(...(d?.items?.length ? d.items : [{}]).map(itemRow)); $('more').open = !!(d?.fee || d?.disc || d?.date || d?.note); $('ferr').textContent = ''; change(); };
const toReceipt = d => {
  const old = S.list.find(r => r.id === d.editing), now = Date.now();
  const at = d.date ? (old && isoDay(old.at) === d.date ? old.at : new Date(d.date + 'T12:00').getTime()) : now;
  const r = { id: old?.id || uid(), no: old?.no || nextNo(), at, name: d.name.trim(), phone: d.phone.trim(), cur: old?.cur || S.shop.cur, items: d.items.filter(i => i.n.trim() || i.p.trim()).map(i => ({ n: i.n.trim(), q: num(i.q), p: cents(i.p) })), disc: cents(d.disc), fee: cents(d.fee), pays: [], note: d.note.trim(), void: !!old?.void };
  const rest = old ? old.pays.slice(1) : [], already = rest.reduce((a, p) => a + p.a, 0);
  r.pays = [{ a: d.paid.trim() ? cents(d.paid) : Math.max(0, calc(r).total - already), m: d.method, ref: d.ref.trim(), at }, ...rest]; return r;
};
const problem = (d, r) => {
  const c = calc(r), rows = d.items.filter(i => i.n.trim() || i.p.trim());
  if (!r.name) return ['Enter the customer\'s name.', $('name')];
  if (!rows.length) return ['Add at least one item with a price.', $('items').querySelector('input')];
  for (const i of rows) { if (!i.n.trim()) return ['Give every item a name.']; if (badNum(i.q) || badNum(i.p) || num(i.q) <= 0 || cents(i.p) <= 0) return [`Check the quantity and price for ${i.n}.`]; }
  for (const k of ['fee', 'disc', 'paid']) if (badNum(d[k])) return ['Use numbers only for amounts.', $(k)];
  if (c.total <= 0) return ['The discount is bigger than the sale.', $('disc')];
  if (r.pays[0].a <= 0) return ['Enter the amount you received.', $('paid')];
  if (c.bal < 0) return ['The amount received is more than the total.', $('paid')];
};
let lt; const change = () => {
  const d = readDraft(), r = toReceipt(d); $('sum').textContent = money(calc(r).total, r.cur);
  $('newh').textContent = d.editing ? 'Edit receipt' : 'New receipt'; $('go').textContent = d.editing ? 'Save changes' : 'Create receipt';
  try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch { }
  clearTimeout(lt); lt = setTimeout(() => { if (!r.items.length) r.items = [{ n: '', q: 1, p: 0 }]; $('live').src = paint(r).toDataURL(); }, 120);
};
$('f').addEventListener('input', e => {
  if (e.target.id === 'name' && !$('phone').value) { const k = [...S.list].reverse().find(r => r.name === e.target.value && r.phone); if (k) $('phone').value = k.phone; }
  if (e.target.dataset.k === 'n') { const p = e.target.closest('.it').querySelector('[data-k=p]'); if (!p.value) for (const r of [...S.list].reverse()) { const i = r.items.find(i => i.n === e.target.value); if (i) { p.value = plain(i.p); break; } } }
  change();
});
$('add').onclick = () => { const r = itemRow(); $('items').append(r); r.querySelector('input').focus(); change(); };
$('clear').onclick = () => setDraft();
$('f').onsubmit = e => {
  e.preventDefault(); const d = readDraft(), r = toReceipt(d), bad = problem(d, r);
  if (bad) { $('ferr').textContent = bad[0]; bad[1]?.focus(); return; }
  const k = S.list.findIndex(o => o.id === r.id); if (k < 0) S.list.push(r); else S.list[k] = r;
  save(); setDraft(); location.hash = 'r-' + r.id;
};

/* ---------- One receipt ---------- */
let cur = null, blob = null;
const showOne = r => {
  cur = r; blob = null; const cv = paint(r), c = calc(r), name = fileName();
  $('oneh').textContent = `${numbered(r)}, ${r.name}`; $('big').src = cv.toDataURL(); $('big').alt = words(r);
  cv.toBlob(b => { if (cur !== r) return; blob = b; let can = false; try { can = !framed && !!navigator.canShare?.({ files: [new File([b], name, { type: 'image/png' })] }); } catch { } $('share').hidden = !can; $('wa').classList.toggle('main', !can); $('tip').textContent = can ? 'Send receipt image opens your phone\'s share menu. Choose WhatsApp, then your customer.' : 'To send the picture, save it, then attach it in the WhatsApp chat.'; }, 'image/png');
  $('wa').href = 'https://wa.me/' + waNumber(r.phone) + '?text=' + encodeURIComponent(words(r));
  $('remind').hidden = r.void || c.bal <= 0;
  $('remind').href = 'https://wa.me/' + waNumber(r.phone) + '?text=' + encodeURIComponent(`Hello ${r.name}, this is a friendly reminder${S.shop.name ? ' from ' + S.shop.name : ''}. You have a balance of *${money(c.bal, r.cur)}* on receipt ${numbered(r)} (${day(r.at)}). Total: ${money(c.total, r.cur)}. Paid: ${money(c.paid, r.cur)}. Thank you.`);
  $('paylist').innerHTML = r.pays.map(p => `<li><span>${esc(p.m)}<br><span class="small">${day(p.at)}${p.ref ? ', ID ' + esc(p.ref) : ''}</span></span><b>${esc(money(p.a, r.cur))}</b></li>`).join('');
  $('addpay').hidden = r.void || c.bal <= 0; $('addpay').textContent = `Record balance of ${money(c.bal, r.cur)}`;
  $('void').textContent = r.void ? 'Restore receipt' : 'Cancel receipt'; $('edit').hidden = r.void;
};
const fileName = () => `receipt-${String(cur.no).padStart(4, '0')}.png`;
$('share').onclick = async () => { try { await navigator.share({ files: [new File([blob], fileName(), { type: 'image/png' })] }); } catch (e) { if (e.name !== 'AbortError') toast('Sharing failed. Save the image instead.'); } };
$('save').onclick = () => blob && saveFile(fileName(), blob, 'image/png');
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(words(cur)); toast('Copied'); } catch { toast('Could not copy'); } };
$('addpay').onclick = () => { $('p-amt').value = plain(calc(cur).bal); $('p-ref').value = ''; $('perr').textContent = ''; $('dp').showModal(); };
$('p-ok').onclick = () => { const v = $('p-amt').value, a = cents(v); if (badNum(v) || a <= 0) return $('perr').textContent = 'Enter the amount you received.'; if (a > calc(cur).bal) return $('perr').textContent = 'That is more than the balance.'; cur.pays.push({ a, m: $('p-m').value, ref: $('p-ref').value.trim(), at: Date.now() }); save(); $('dp').close(); showOne(cur); toast('Payment recorded'); };
const asDraft = (r, edit) => ({ name: r.name, phone: r.phone, method: r.pays[0]?.m, paid: edit ? plain(r.pays[0]?.a || 0) : '', ref: edit ? r.pays[0]?.ref : '', fee: r.fee ? plain(r.fee) : '', disc: r.disc ? plain(r.disc) : '', date: edit ? isoDay(r.at) : '', note: r.note, editing: edit ? r.id : '', items: r.items.map(i => ({ n: i.n, q: String(i.q), p: plain(i.p) })) });
$('edit').onclick = () => { setDraft(asDraft(cur, true)); location.hash = 'new'; };
$('again').onclick = () => { setDraft(asDraft(cur, false)); location.hash = 'new'; };
$('void').onclick = () => { const f = () => { cur.void = !cur.void; save(); showOne(cur); }; cur.void ? f() : ask('Cancel this receipt?', 'It stays in your records marked as cancelled and no longer counts in your sales. You can restore it.', 'Cancel receipt', f); };

/* ---------- History ---------- */
const showList = () => {
  const now = new Date(), today = isoDay(now), month = today.slice(0, 7), cu = S.shop.cur; let a = 0, b = 0, o = 0;
  for (const r of S.list) if (!r.void && r.cur === cu) { for (const p of r.pays) { const d = isoDay(p.at); if (d === today) a += p.a; if (d.startsWith(month)) b += p.a; } o += calc(r).bal; }
  $('figs').innerHTML = [['Received today', a], ['This month', b], ['Still owed to you', o]].map(([l, v]) => `<div>${l}<b>${esc(money(v, cu))}</b></div>`).join('');
  const q = $('q').value.trim().toLowerCase(), f = $('show').value, want = { owe: 'Part paid', paid: 'Paid', void: 'Cancelled' }[f];
  const L = S.list.filter(r => (!want || status(r) === want) && (!q || [r.name, r.phone, numbered(r), ...r.items.map(i => i.n), ...r.pays.map(p => p.ref)].join(' ').toLowerCase().includes(q))).sort((x, y) => y.no - x.no);
  $('list').innerHTML = L.length ? L.map(r => `<a href="#r-${r.id}"><b>${esc(r.name)}</b><b>${esc(money(calc(r).total, r.cur))}</b><span class="small"><span class="no">${numbered(r)}</span>, ${day(r.at)}</span><span class="small">${status(r) === 'Part paid' ? 'Owes ' + esc(money(calc(r).bal, r.cur)) : status(r)}</span></a>`).join('') : `<p style="padding:24px 0">${S.list.length ? 'No receipts match.' : 'No receipts yet. Your first one will appear here.'}</p>`;
  $('csv').hidden = !S.list.length;
};
$('q').oninput = $('show').onchange = showList;
$('csv').onclick = () => { const cell = v => { v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }; const rows = S.list.map(r => { const c = calc(r); return [numbered(r), isoDay(r.at), r.name, r.phone, r.items.map(i => `${i.q} x ${i.n}`).join('; '), r.cur, plain(c.total), plain(c.paid), plain(c.bal), status(r), r.pays.map(p => p.m).join('; '), r.pays.map(p => p.ref).filter(Boolean).join('; ')]; }); saveFile('sales.csv', '\ufeff' + [['Receipt', 'Date', 'Customer', 'Phone', 'Items', 'Currency', 'Total', 'Paid', 'Balance', 'Status', 'Paid by', 'Transaction ID'], ...rows].map(r => r.map(cell).join(',')).join('\r\n'), 'text/csv'); };

/* ---------- Shop ---------- */
const SH = ['name', 'phone', 'place', 'cur', 'cc', 'foot'];
const showShop = () => { SH.forEach(k => $('s-' + k).value = S.shop[k]); $('nologo').hidden = !S.shop.logo; };
$('s').onsubmit = e => e.preventDefault();
$('s').addEventListener('input', e => { if (e.target.type === 'file') return; SH.forEach(k => S.shop[k] = $('s-' + k).value.trim()); S.shop.cc = S.shop.cc.replace(/\D/g, ''); $('saved').textContent = save() ? 'Saved.' : 'Not saved.'; change(); });
const afterLogo = async t => { save(); await loadLogo(); showShop(); change(); $('saved').textContent = t; };
$('s-logo').onchange = e => { const f = e.target.files[0]; if (!f) return; const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1, 240 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, i.width * k); c.height = Math.max(1, i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); S.shop.logo = c.toDataURL('image/png'); URL.revokeObjectURL(u); e.target.value = ''; afterLogo('Logo added.'); }; i.onerror = () => $('saved').textContent = 'That file is not a picture this phone can open.'; i.src = u; };
$('nologo').onclick = () => { S.shop.logo = ''; afterLogo('Logo removed.'); };
const backedUp = () => { try { localStorage.setItem(BACKUP, JSON.stringify({ at: Date.now(), n: S.list.length })); } catch { } showBackupTip(); };
const showBackupTip = () => {
  const b = read(BACKUP), fresh = S.list.length - int(b?.n), days = b ? Math.floor((Date.now() - int(b.at)) / 864e5) : 99;
  $('bak').hidden = !(fresh >= 5 && days >= 7);
  $('bakt').textContent = `${fresh} receipts are only on this phone. Save a backup and keep it in Google Drive or send it to yourself.`;
};
$('backup').onclick = $('bak-go').onclick = async () => { if (await saveFile(`receipts-backup-${isoDay(Date.now())}.json`, JSON.stringify({ app: 'sika-receipts', ...S }), 'application/json')) backedUp(); };
$('restore').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; let d; try { d = JSON.parse(await f.text()); if (d.app !== 'sika-receipts' || !Array.isArray(d.list)) throw 0; d = fixAll(d); } catch { return $('bmsg').textContent = 'That is not a backup from this app.'; } ask('Replace what is on this phone?', `The backup has ${d.list.length} receipts. It will replace the ${S.list.length} on this phone.`, 'Restore backup', async () => { S = d; save(); backedUp(); setDraft(); await loadLogo(); showShop(); $('bmsg').textContent = `Restored ${S.list.length} receipts.`; change(); }); };

/* ---------- Install and share the app ---------- */
let prompter = null;
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const showInstall = v => { const off = framed || installed(); $('inst2').hidden = off; $('inst').hidden = off || v !== 'new' || Date.now() - int(read(LATER)) < 7 * 864e5; };
const install = async () => {
  if (prompter) { const p = prompter; prompter = null; p.prompt(); const { outcome } = await p.userChoice; if (outcome === 'accepted') $('inst').hidden = true; return; }
  if (isApple) ask('Install on iPhone', 'Open this page in Safari. Tap the Share button, then Add to Home Screen.' + (S.list.length ? ' The installed app starts empty, so save a backup here first and restore it there.' : ''), 'OK');
  else ask('Install on this phone', 'Open your browser menu (three dots), then tap Install app or Add to Home screen.', 'OK');
};
$('inst-go').onclick = $('inst2').onclick = install;
$('inst-no').onclick = () => { try { localStorage.setItem(LATER, String(Date.now())); } catch { } $('inst').hidden = true; };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompter = e; });
addEventListener('appinstalled', () => { $('inst').hidden = $('inst2').hidden = true; toast('App installed'); });
$('tell').hidden = framed; $('tell').href = 'https://wa.me/?text=' + encodeURIComponent('Do you sell on WhatsApp? This free app makes payment receipts you can send to your customers: ' + location.origin + location.pathname);

/* ---------- Pages ---------- */
const route = () => {
  let h = location.hash.slice(1) || 'new', r = h.startsWith('r-') && S.list.find(r => r.id === h.slice(2)); if (h.startsWith('r-') && !r) h = 'receipts';
  const v = r ? 'one' : h === 'receipts' ? 'list' : h === 'shop' ? 'shop' : 'new';
  for (const k of ['new', 'one', 'list', 'shop']) $('v-' + k).hidden = k !== v;
  document.querySelectorAll('nav a').forEach(a => a.getAttribute('href') === '#' + { new: 'new', one: 'receipts', list: 'receipts', shop: 'shop' }[v] ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (v === 'one') showOne(r); if (v === 'list') { showList(); showBackupTip(); } if (v === 'shop') showShop();
  $('noshop').hidden = !!S.shop.name; showInstall(v);
  if (v === 'new') { const u = f => [...new Set(S.list.flatMap(f))].filter(Boolean).slice(-300).map(n => `<option value="${esc(n)}">`).join(''); $('people').innerHTML = u(r => r.name); $('goods').innerHTML = u(r => r.items.map(i => i.n)); change(); }
  scrollTo(0, 0);
};
addEventListener('hashchange', route);
addEventListener('storage', e => { if (e.key === KEY) { S = fixAll(read(KEY)); loadLogo().then(route); } });
setDraft(read(DRAFT)); $('share').hidden = true; route();
loadLogo().then(() => Promise.all([400, 600, 800].map(w => document.fonts.load(`${w} 20px Archivo`, 'A₵')))).catch(() => { }).then(() => { change(); if (cur && !$('v-one').hidden) showOne(cur); });
window.claude?.use?.('downloads').then(d => downloads = d).catch(() => { });
if (!framed && 'serviceWorker' in navigator && location.protocol.startsWith('http')) { navigator.serviceWorker.register('sw.js').catch(() => { }); navigator.storage?.persist?.(); }
}
