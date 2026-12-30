{
const $ = id => document.getElementById(id), fmt = n => n.toLocaleString('en-US');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const N = ORDERS.n, ST = ORDERS.states;
const NAMES = {SP:'São Paulo',RJ:'Rio de Janeiro',MG:'Minas Gerais',RS:'Rio Grande do Sul',PR:'Paraná',SC:'Santa Catarina',BA:'Bahia',DF:'Distrito Federal',ES:'Espírito Santo',GO:'Goiás',PE:'Pernambuco',CE:'Ceará',PA:'Pará',MT:'Mato Grosso',MA:'Maranhão',MS:'Mato Grosso do Sul',PB:'Paraíba',PI:'Piauí',RN:'Rio Grande do Norte',AL:'Alagoas',SE:'Sergipe',TO:'Tocantins',RO:'Rondônia',AM:'Amazonas',AC:'Acre',AP:'Amapá',RR:'Roraima'};
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
let st, ss, px, py, sx, sy, out, score, back, days, dayNo, rnd, mon;

/* ---------- plain page parts ---------- */
$('adv').innerHTML = [
  ['Protect the promised date', 'The average order arrives 12 days before the promised date, so customers expect it early. Missing the date is what they punish.', 54, 100, 'Late orders given one star', 7, 'On-time orders given one star', '%'],
  ['Sign up sellers closer to the north', 'An order from the same state arrives in about half the time, with 43% less freight per item.', 8, 16, 'Days, same state', 15, 'Days, different state', ''],
  ['Give people a reason to return', '97 in 100 customers never ordered again. A reminder or a return offer after delivery is a cheap first test.', 3, 100, 'Customers who ordered again', 97, 'Ordered once', '%'],
].map(a => `<div><div class="two"><div class="${a[0][0] === 'S' ? 'b' : ''}"><i style="--v:${Math.max(a[2] / a[3] * 72, .8)}%"></i>${a[2]}${a[7]}<small>${a[4]}</small></div><div class="${a[0][0] === 'S' ? '' : 'b'}"><i style="--v:${a[5] / a[3] * 72}%"></i>${a[5]}${a[7]}<small>${a[6]}</small></div></div><h3>${a[0]}</h3><p>${a[1]}</p></div>`).join('');

const Q = [
 ['Late parcels', `SELECT
    CASE WHEN is_late = 1 THEN 'Late' ELSE 'On time' END AS arrival,
    COUNT(*)                                 AS orders,
    ROUND(AVG(review_score), 2)              AS avg_review,
    ROUND(AVG(review_score = 1) * 100, 1)    AS one_star_pct,
    ROUND(AVG(review_score = 5) * 100, 1)    AS five_star_pct
FROM order_facts
WHERE is_late IS NOT NULL
  AND review_score IS NOT NULL
GROUP BY arrival
ORDER BY arrival;`, ['Arrival', 'Orders', 'Average review', 'One star'], [['Late', '6,382', '2.27', '53.7%'], ['On time', '89,448', '4.29', '6.6%']]],
 ['Slowest states', `SELECT
    customer_state,
    COUNT(*)                                 AS orders,
    ROUND(AVG(delivery_days), 1)             AS avg_delivery_days,
    ROUND(AVG(is_late) * 100, 1)             AS late_pct,
    ROUND(AVG(freight), 2)                   AS avg_freight
FROM order_facts
GROUP BY customer_state
HAVING COUNT(*) >= 300
ORDER BY avg_delivery_days DESC
LIMIT 10;`, ['State', 'Orders', 'Days', 'Late'], [['AL', '413', '24.5', '21.4%'], ['PA', '975', '23.7', '11.2%'], ['SE', '350', '21.5', '15.2%'], ['MA', '747', '21.5', '17.4%'], ['CE', '1,336', '21.2', '13.8%'], ['PB', '536', '20.4', '10.4%']]],
 ['Top sellers', `WITH ranked AS (
    SELECT
        seller_id,
        SUM(price)                                       AS sales,
        ROW_NUMBER() OVER (ORDER BY SUM(price) DESC)     AS rn,
        COUNT(*)     OVER ()                             AS sellers
    FROM order_item_dataset
    GROUP BY seller_id
)
SELECT
    MAX(sellers)                             AS sellers,
    ROUND(SUM(CASE WHEN rn <= sellers * 0.01 THEN sales END) * 100 / SUM(sales), 1) AS top_1_pct_share,
    ROUND(SUM(CASE WHEN rn <= sellers * 0.10 THEN sales END) * 100 / SUM(sales), 1) AS top_10_pct_share
FROM ranked;`, ['Sellers', 'Share of sales'], [['Top 1%', '25.7%'], ['Top 10%', '67.5%']]],
 ['Coming back', `WITH per_customer AS (
    SELECT customer_unique_id, COUNT(*) AS orders
    FROM order_facts
    GROUP BY customer_unique_id
)
SELECT
    COUNT(*)                                 AS customers,
    SUM(orders > 1)                          AS came_back,
    ROUND(AVG(orders > 1) * 100, 2)          AS came_back_pct
FROM per_customer;`, ['Customers', 'Came back', 'Share'], [['96,096', '2,997', '3.12%']]],
];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const paint = s => esc(s).replace(/('[^']*')|\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|OVER|WITH|AS|CASE|WHEN|THEN|ELSE|END|DESC|IN|AVG|SUM|COUNT|MAX|HAVING|LIMIT|AND|IS|NOT|NULL|ROUND|LAG|ROW_NUMBER|YEAR)\b/g, (m, a) => `<span class="${a ? 'st' : 'kw'}">${m}</span>`);
let cur = 0;
const showQ = i => { cur = i; $('q').innerHTML = paint(Q[i][1]); $('copy').textContent = 'Copy query';
  $('res').innerHTML = `<thead><tr>${Q[i][2].map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${Q[i][3].map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>`;
  [...$('tabs').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
$('tabs').innerHTML = Q.map((q, i) => `<button type="button" data-i="${i}">${q[0]}</button>`).join('');
$('tabs').onclick = e => e.target.dataset.i && showQ(+e.target.dataset.i); showQ(0);
$('copy').onclick = () => navigator.clipboard.writeText(Q[cur][1]).then(() => $('copy').textContent = 'Copied', () => $('copy').textContent = 'Select the text to copy');
const byName = ST.map((s, i) => [i, NAMES[s]]).sort((a, b) => a[1].localeCompare(b[1]));
const opts = (id, all, a) => $(id).innerHTML = `<option value="">${all}` + a.map(x => `<option value="${x[0]}">${x[1]}`).join('');
opts('fc', 'Any state', byName); opts('fm', 'Any month', MONTHS.map((m, i) => [i, m]));

function route() {
  const v = ['fs','fc','fm'].map(k => $(k).value === '' ? -1 : +$(k).value), h = new Uint32Array(41), d = new Uint32Array(255); let n = 0, late = 0, s = 0, sn = 0;
  for (let i = 0; i < N; i++) if (days[i] < 255 && (v[0] < 0 || ss[i] === v[0]) && (v[1] < 0 || st[i] === v[1]) && (v[2] < 0 || mon[i] === v[2])) { n++; d[days[i]]++; h[Math.min(40, days[i])]++; if (out[i] === 1) late++; if (score[i]) { s += score[i]; sn++; } }
  let m = 0, k = 0; while (n && k + d[m] < n / 2) k += d[m++];
  $('num').innerHTML = n ? `${m}<small>${m === 1 ? 'day' : 'days'}</small>` : '0<small>orders</small>';
  $('say').textContent = n ? `Half of these ${fmt(n)} ${n === 1 ? 'order' : 'orders'} arrived within that time. ${(late / n * 100).toFixed(1)}% were late, and customers gave them ${sn ? (s / sn).toFixed(1) : 'no'} stars on average.${n < 100 ? ' That is a small group, so treat it with care.' : ''}` : 'No delivered orders on this route. Try a wider choice.';
  const mx = Math.max(1, ...h); $('hist').innerHTML || ($('hist').innerHTML = '<i></i>'.repeat(41)); [...$('hist').children].forEach((e, i) => e.style.height = h[i] / mx * 100 + '%');
}

/* ---------- layouts: each returns target positions in CSS pixels plus labels ---------- */
const stage = $('stage'), lab = $('lab'), gl = $('gl').getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
let W, H, box, M;
const size = () => { W = stage.clientWidth; H = stage.clientHeight; const big = W > 820;
  box = big ? { x: W * .43, y: H * .09, w: W * .52, h: H * .8 } : { x: 18, y: 26, w: W - 36, h: H * .47 };
  const s = big ? Math.min(W * .58, H * 1.0) : Math.min(W * .93, H * .5); M = { s, x: big ? W * .69 - s / 2 : (W - s) / 2, y: big ? (H - s) / 2 : 22 }; };
const fill = (P, ids, x, y, w, h) => { // pack points evenly into a rectangle, from the bottom up
  const n = ids.length; if (!n || w <= 0 || h <= 0) return; const cols = Math.max(1, Math.round(Math.sqrt(n * w / h))), rows = Math.ceil(n / cols), sx = w / cols, sy = h / rows;
  for (let k = 0; k < n; k++) { const i = ids[k]; P[i * 2] = x + (k % cols + .5 + (rnd[i] - .5) * .9) * sx; P[i * 2 + 1] = y + h - ((k / cols | 0) + .5 + (rnd[(i * 7) % N] - .5) * .9) * sy; } };
const groups = (n, f) => { const g = Array.from({ length: n }, () => []); for (let i = 0; i < N; i++) g[f(i)].push(i); return g; };
const byScore = ids => { const a = [[], [], [], [], [], []]; for (const i of ids) a[score[i]].push(i); return a; };
const L = (x, y, html, c = '', t = 'translate(-50%,0)') => `<span class="${c}" style="left:${x}px;top:${y}px;transform:${t}">${html}</span>`;
const line = (x1, y1, x2, y2) => `<i style="left:${x1}px;top:${y1}px;width:${Math.hypot(x2 - x1, y2 - y1)}px;transform:rotate(${Math.atan2(y2 - y1, x2 - x1)}rad)"></i>`;

const pt = (lng, lat) => [M.x + (lng + 74) / 40 * M.s, M.y + (5.4 - lat) / 39.4 * M.s * .985];
const gauss = i => { const u = Math.sqrt(-2 * Math.log(rnd[(i * 3 + 1) % N] + 1e-6)), a = rnd[(i * 5 + 2) % N] * 6.2832; return [u * Math.cos(a), u * Math.sin(a)]; };
const map = (P, X, Y, j) => { for (let i = 0; i < N; i++) { const g = gauss(i), k = M.s * j * (rnd[(i * 7 + 3) % N] > .8 ? 2.4 : 1); P[i * 2] = M.x + X[i] / 1023 * M.s + g[0] * k; P[i * 2 + 1] = M.y + Y[i] / 1023 * M.s * .985 + g[1] * k; } };
const city = (n, lng, lat, t, big) => { const [x, y] = pt(lng, lat); return L(x, y, big ? `<b>${n}</b>` : n, big ? '' : 'ax', t || 'translate(12px,-50%)'); };

const scenes = [
  P => { map(P, px, py, .0052); return { mode: 0, flow: 1, html: W > 820 ? city('Manaus', -60, -3.1, 'translate(-50%,-190%)') + city('Belém', -48.5, -1.45, 'translate(-50%,-190%)') + city('Fortaleza', -38.5, -3.7) + city('Recife', -34.9, -8.05, 'translate(10px,-50%)') + city('Salvador', -38.5, -12.97) + city('Rio de Janeiro', -43.2, -22.9, 'translate(10px,60%)') + city('Porto Alegre', -51.2, -30, 'translate(18px,20%)') : '' }; },
  P => { map(P, sx, sy, .0075); for (let i = 0; i < N; i++) if (ss[i] > 26) P[i * 2] = -99; const [x, y] = pt(-47, -22.5); return { mode: 3, html: L(x + M.s * .1, y + M.s * .13, `<b>71%</b>from São Paulo state`, '', W > 820 ? 'none' : 'translate(-75%,60%)') }; },
  P => { map(P, px, py, .0052); return { mode: 2, html: city('24 days', -48.5, -1.45, 'translate(-50%,-150%)', 1) + city('9 days', -47.5, -23, 'translate(38px,60%)', 1) + city('29 days', -60.7, 2.8, 'translate(-50%,-130%)', 1) + (W > 820 ? city('24 days', -35.7, -9.6, 'translate(0,20%)', 1) : '') }; },
  P => { const g = [[], []]; for (let i = 0; i < N; i++) { if (out[i] < 2 && score[i]) g[out[i]].push(i); else P[i * 2] = P[i * 2 + 1] = -99; }
    const top = box.y + 30, h = box.h - 80, gap = 26, tot = g[0].length + g[1].length; let x = box.x, html = '';
    g.forEach((ids, k) => { const w = (box.w - gap - 60) * ids.length / tot; let y = top + h; const a = byScore(ids); [1, 2, 3, 4, 5].forEach(s => { const q = h * a[s].length / ids.length; fill(P, a[s], x, y - q, w, q); y -= q; });
      const one = a[1].length / ids.length; html += L(k ? x + w + 8 : x + w / 2, top + h * (1 - one) + (k ? h * one / 2 : -30), `<b>${Math.round(one * 100)}%</b>${k ? 'one star' : ''}`, '', k ? 'translate(0,-50%)' : 'translate(-50%,0)') + L(x + w / 2, top + h + 10, k ? 'Late' : 'On time'); x += w + gap; });
    return { mode: 1, html }; },
  P => { const g = Array.from({ length: 46 }, () => []); for (let i = 0; i < N; i++) { if (days[i] < 255 && score[i]) g[Math.min(45, days[i])].push(i); else P[i * 2] = P[i * 2 + 1] = -99; }
    const w = box.w / 46, b = box.y + box.h - 40, h = box.h - 70; let html = '';
    g.forEach((ids, k) => { let y = b; const a = byScore(ids); [1, 2, 3, 4, 5].forEach(s => { const q = h * a[s].length / Math.max(1, ids.length); fill(P, a[s], box.x + w * k, y - q, w * .84, q); y -= q; }); if (k % 5 === 0) html += L(box.x + w * (k + .4), b + 8, k === 45 ? '45+' : k, 'ax'); });
    return { mode: 1, html: html + L(box.x + box.w / 2, b + 28, 'Days from order to door', 'ax') + L(box.x, box.y, W > 820 ? 'Share of orders by review score. Each column adds up to 100%.' : 'Share of orders by review score', 'ax', 'none') }; },
  P => { const D = 605, g = Array.from({ length: D + 1 }, () => []); for (let i = 0; i < N; i++) { if (dayNo[i] <= D) g[dayNo[i]].push(i); else P[i * 2] = P[i * 2 + 1] = -99; }
    const w = box.w / D, b = box.y + box.h - 34, u = (box.h - 80) / 1176; let html = '';
    g.forEach((ids, k) => { const a = ids.filter(i => out[i] === 1), c = ids.filter(i => out[i] !== 1); let y = b; for (const q of [a, c]) q.forEach((i, r) => { P[i * 2] = box.x + w * (k + rnd[i]); P[i * 2 + 1] = y - (r + rnd[(i * 7) % N]) * u; }), y -= q.length * u; });
    ['Jan 2017','Jul 2017','Jan 2018','Jul 2018'].forEach((n, k) => html += L(box.x + w * [0, 181, 365, 546][k], b + 10, n, 'ax', k ? 'translate(-50%,0)' : 'none'));
    return { mode: 0, big: 1, html: html + L(box.x + w * 327, b - 1176 * u - 46, `<b>1,176 orders</b>Black Friday`) }; },
  P => { const a = [], c = []; for (let i = 0; i < N; i++) (back[i] ? a : c).push(i); const h = box.h - 60, w = box.w, y = box.y + 30, f = a.length / N, ah = Math.sqrt(f), gw = w * ah, gh = h * ah;
    fill(P, a, box.x, y + h - gh, gw, gh); // the rest fills the L shape around it
    const top = (h - gh - 12), A1 = w * top, A2 = (w - gw - 12) * (gh + 12), cut = Math.round(c.length * A1 / (A1 + A2)); c.sort((p, q) => rnd[(p * 11 + 4) % N] - rnd[(q * 11 + 4) % N]); fill(P, c.slice(0, cut), box.x, y, w, top); fill(P, c.slice(cut), box.x + gw + 12, y + top, w - gw - 12, gh + 12);
    return { mode: 4, big: 1, html: L(box.x, y + h + 8, `<b>${fmt(a.length)} orders</b>from returning customers`, '', 'none') + L(box.x + w, y + h + 8, `<b>${fmt(c.length)}</b>one-time customers`, '', 'translate(-100%,0)') }; },
];

/* ---------- WebGL: move and recolour every point between two layouts on the GPU ---------- */
let prog, U = {}, bufA, bufB, A, B, S, t = 1, t0 = 0, now = -1, meta = {}, prev = {}, live = true, flow = 0;
function start() {
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, `attribute vec2 a,b;attribute vec3 m;attribute vec2 e;uniform vec2 res;uniform float t,dpr,ma,mb,flow,time,siz;varying vec4 c;varying float rd;
    const vec3 Y=vec3(1.,.784,.24),T=vec3(.247,.812,.682),G=vec3(.36,.5,.46);
    vec4 col(float k){
      if(k<.5)return m.x<.5?vec4(T,.5):m.x<1.5?vec4(Y,.98):vec4(G,.55);
      if(k<1.5)return m.z<.5?vec4(G,.3):m.z<1.5?vec4(Y,.95):m.z<2.5?vec4(.72,.57,.24,.9):m.z<3.5?vec4(.37,.49,.43,.9):m.z<4.5?vec4(.2,.6,.53,.85):vec4(T,.85);
      if(k<2.5){if(e.x>250.)return vec4(G,.12);float d=clamp((e.x-5.)/17.,0.,1.);return vec4(d<.5?mix(T,vec3(.66,.74,.48),d*2.):mix(vec3(.66,.74,.48),Y,d*2.-1.),.72);}
      if(k<3.5)return mod(floor(e.y/2.),2.)>.5?vec4(Y,.6):vec4(T,.75);
      return mod(e.y,2.)>.5?vec4(Y,.98):vec4(.2,.5,.44,.75);}
    void main(){float k=clamp(t*1.7-m.y*.7,0.,1.);k=k*k*(3.-2.*k);float go=0.;
      if(flow>.5&&m.y>.985){k=fract(time*.11+m.y*271.);go=sin(k*3.14159);k=k*k*(3.-2.*k);}
      vec2 d=b-a;vec2 v=mix(a,b,k)+vec2(-d.y,d.x)*sin(k*3.14159)*(go>0.?.16:(m.y-.5)*.4);if(a.x<-50.||b.x<-50.)v=b;
      gl_Position=vec4(v/res*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);c=mix(col(ma),col(mb),smoothstep(.2,.9,k));if(go>0.)c=mix(col(0.),vec4(1.,.97,.86,1.),go);
      c.a*=.72+.28*sin(time*1.7+m.y*900.);gl_PointSize=dpr*(siz+go*2.4+(mb<.5&&m.x>.5&&m.x<1.5?.7:0.));rd=siz+go*2.4;}`));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec4 c;varying float rd;void main(){if(rd>2.2&&length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(c.rgb*c.a,c.a);}`));
  gl.linkProgram(prog); gl.useProgram(prog);
  for (const u of ['res','t','dpr','ma','mb','flow','time','siz']) U[u] = gl.getUniformLocation(prog, u);
  const D = new Float32Array(N * 3), E = new Float32Array(N * 2); for (let i = 0; i < N; i++) { D[i * 3] = out[i]; D[i * 3 + 1] = rnd[i]; D[i * 3 + 2] = score[i]; E[i * 2] = days[i]; E[i * 2 + 1] = back[i] + 2 * (ss[i] === 0); }
  const buf = (name, n, data) => { const b = gl.createBuffer(), l = gl.getAttribLocation(prog, name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); return b; };
  A = new Float32Array(N * 2); B = new Float32Array(N * 2); S = new Float32Array(N * 2); bufA = buf('a', 2, A); bufB = buf('b', 2, B); buf('m', 3, D); buf('e', 2, E);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(6 / 255, 32 / 255, 29 / 255, 1);
}
const up = () => { gl.bindBuffer(gl.ARRAY_BUFFER, bufA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, A); gl.bindBuffer(gl.ARRAY_BUFFER, bufB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, B); };
function go(s, jump) {
  if (s === now && !jump) return; const T = A; A = B; B = T; prev = meta; meta = scenes[s](B); now = s; flow = 0; if (jump || calm) A.set(B), prev = meta; up();
  t = jump || calm ? 1 : 0; t0 = performance.now() - (jump ? 1900 : 0); lab.style.opacity = 0; clearTimeout(go.k); go.k = setTimeout(() => { lab.innerHTML = meta.html; lab.style.opacity = 1; }, jump || calm ? 0 : 1100);
}
function resize() { size(); const d = Math.min(devicePixelRatio || 1, 2), c = $('gl'); c.width = W * d; c.height = H * d; gl.viewport(0, 0, c.width, c.height); gl.uniform2f(U.res, W, H); gl.uniform1f(U.dpr, d); if (now >= 0) go(now, true); }
function frame(ms) {
  requestAnimationFrame(frame); if (!live) return;
  const steps = $('steps').children, mid = innerHeight * (W > 820 ? .62 : .8); let s = 0; for (let i = 0; i < steps.length; i++) if (steps[i].getBoundingClientRect().top < mid) s = i; go(s);
  t = calm ? 1 : Math.min(1, (ms - t0) / 1900);
  if (t === 1 && meta.flow && !flow && !calm) { map(S, sx, sy, .0052); for (let i = 0; i < N; i++) if (ss[i] > 26) { S[i * 2] = B[i * 2]; S[i * 2 + 1] = B[i * 2 + 1]; } A.set(S); up(); flow = 1; }
  gl.uniform1f(U.t, t); gl.uniform1f(U.ma, flow ? meta.mode : prev.mode ?? meta.mode); gl.uniform1f(U.mb, meta.mode); gl.uniform1f(U.flow, flow); gl.uniform1f(U.time, calm ? 0 : ms / 1000);
  gl.uniform1f(U.siz, W > 820 ? 1.7 : 1.15); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
}

(async () => {
  const bin = Uint8Array.from(atob(ORDERS.data), c => c.charCodeAt(0));
  const u = new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const c = k => u.subarray(N * k, N * (k + 1)), pair = (a, b, f) => Float32Array.from(a, (v, i) => f(v, b[i]));
  st = c(0); ss = c(1); px = pair(c(2), c(3), (v, h) => v | (h & 3) << 8); py = pair(c(4), c(3), (v, h) => v | (h >> 2 & 3) << 8); sx = pair(c(5), c(6), (v, h) => v | (h & 3) << 8); sy = pair(c(7), c(6), (v, h) => v | (h >> 2 & 3) << 8);
  out = c(8).map(v => v & 3); score = c(8).map(v => v >> 2 & 7); back = c(8).map(v => v >> 5 & 1); days = c(9); dayNo = Uint16Array.from(c(10), (v, i) => v | c(11)[i] << 8);
  mon = Uint8Array.from(dayNo, d => d > 620 ? 99 : new Date(Date.UTC(2017, 0, 1 + d)).getUTCMonth());
  let r = 7; rnd = new Float32Array(N).map(() => (r = (r * 16807) % 2147483647) / 2147483647);
  const has = new Set(ss); opts('fs', 'Any state', byName.filter(x => has.has(x[0])));
  for (const k of ['fs','fc','fm']) $(k).onchange = route; route();
  if (!gl) { $('load').textContent = 'The moving parcels need WebGL, which this browser has turned off. The findings are all in the text.'; return; }
  start(); resize(); new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(e => live = e[0].isIntersecting).observe($('story')); $('load').remove(); requestAnimationFrame(frame);
})().catch(e => { $('load').textContent = 'The moving parcels could not start here. The findings are all in the text.'; console.error(e); });
}
