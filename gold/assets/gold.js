'use strict';
const GOLD_CONFIG = Object.freeze({ priceMode: 'MANUAL', emailEnabled: false });
// 오늘의 금시세: /gold/data/price.json 한 파일만 읽는다. 하루 한 번 이 파일의 숫자와 기준일만 고치면 된다.
const GoldPrice = (() => {
  let data = null;
  const purities = ['24k', '18k', '14k'];
  const num = v => typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;
  const ready = fetch('/gold/data/price.json', {cache: 'no-cache', credentials: 'omit'}).then(r => r.ok ? r.json() : null).then(value => {
    if (value && typeof value.source === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.date) && value.prices) data = value;
  }).catch(() => {});
  // 1돈(3.75g) 기준 원. 원본이 1g 가격이면 3.75를 곱한다. 없는 값은 null.
  function get(purity, direction) {
    const v = num(data?.prices?.[purity]?.[direction]);
    return v === null ? null : Math.round(data.unit === 'g' ? v * 3.75 : v);
  }
  // 영업일 계산용 간단 목록(토·일 제외 + 2026~2027 공휴일·대체공휴일). 참고용이며 틀려도 날짜 강조 색만 달라진다.
  const holidays = new Set(['2026-01-01','2026-02-16','2026-02-17','2026-02-18','2026-03-02','2026-05-05','2026-05-25','2026-06-03','2026-08-17','2026-09-24','2026-09-25','2026-09-26','2026-10-05','2026-10-09','2026-12-25',
    '2027-01-01','2027-02-08','2027-02-09','2027-03-01','2027-05-05','2027-05-13','2027-08-16','2027-09-14','2027-09-15','2027-09-16','2027-10-04','2027-10-11','2027-12-25','2027-12-27']);
  const todayKst = () => new Date().toLocaleDateString('sv-SE', {timeZone: 'Asia/Seoul'});
  // 기준일 다음 날부터 오늘까지의 영업일 수.
  function businessDaysSince(date, today) {
    let n = 0;
    const d = new Date(date + 'T00:00:00Z'), end = Date.parse(today + 'T00:00:00Z');
    for (let i = 0; i < 4000; i++) {
      d.setUTCDate(d.getUTCDate() + 1);
      if (d.getTime() > end) break;
      const day = d.getUTCDay();
      if (day !== 0 && day !== 6 && !holidays.has(d.toISOString().slice(0, 10))) n++;
    }
    return n;
  }
  // 영업일 기준으로 3일을 넘게 지났을 때만 true(주말·휴일 공백은 제외): 날짜만 눈에 띄게 표시한다.
  const stale = () => !!data && businessDaysSince(data.date, todayKst()) > 3;
  // "11월 27일(금) 기준" + 오늘 새 고시가 없으면 " · 최근 영업일 시세"
  function label() {
    if (!data) return '';
    const d = new Date(data.date + 'T00:00:00Z');
    const text = (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일(' + '일월화수목금토'[d.getUTCDay()] + ') 기준';
    return data.date === todayKst() ? text : text + ' · 최근 영업일 시세';
  }
  const asOf = () => data ? data.date.replace(/-/g, '.') : '';
  function read(purity) { try { const n = Number(sessionStorage.getItem('gold:price:' + purity)); return Number.isFinite(n) && n > 0 ? n : null; } catch (_) { return null; } }
  function save(purity, price) { if (!purities.includes(purity)) return; try { if (Number.isFinite(price) && price > 0) sessionStorage.setItem('gold:price:' + purity, String(price)); else sessionStorage.removeItem('gold:price:' + purity); } catch (_) {} }
  return {ready, get, stale, label, asOf, read, save, current: () => data};
})();
const Gold = (() => {
  const toGrams = (value, unit) => unit === 'don' ? value * 3.75 : value;
  function calculate({price, priceUnit, weight, weightUnit, quantity}) {
    const grams = toGrams(Number(weight), weightUnit);
    const rate = Number(price) / (priceUnit === 'don' ? 3.75 : 1);
    const count = Number(quantity);
    if (!Number.isFinite(grams) || grams < 0.001 || grams > 37500 || !Number.isFinite(rate) || rate <= 0 || !Number.isInteger(count) || count < 1 || count > 999) throw new Error('기준가와 무게(0.001~37,500g), 수량(1~999개)을 확인해 주세요.');
    const raw = rate * grams * count;
    const total = Math.round(raw);
    if (!Number.isSafeInteger(total) || total <= 0) throw new Error('계산할 수 없는 금액입니다. 입력값을 확인해 주세요.');
    return total;
  }
  const allowed = new Set(['page_view','result_view','related_click','portfolio_cta_view','portfolio_cta_click']);
  function emit(name, component) {
    if (!allowed.has(name) || !/^[a-z0-9_-]+$/.test(component)) return;
    document.dispatchEvent(new CustomEvent('gold:analytics', {detail: {event: name, component_id: component}}));
  }
  function once(name, component) {
    const key = 'gold:' + name + ':' + component;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (_) { return; }
    emit(name, component);
  }
  return {toGrams, calculate, emit, once};
})();
// C안 선택 컴포넌트(.switch/.chips/.tiles.choice 공용): role=radiogroup, 화살표·Home/End 이동, 하나만 탭 정지.
const GoldUI = (() => {
  function choice(group, onPick) {
    const items = () => [...group.querySelectorAll('[role=radio]')];
    const sync = () => { const list = items(), cur = list.find(i => i.getAttribute('aria-checked') === 'true') || list[0]; list.forEach(i => { i.tabIndex = i === cur ? 0 : -1; }); };
    const set = value => { items().forEach(i => i.setAttribute('aria-checked', String(value !== null && i.dataset.value === String(value)))); sync(); };
    const value = () => items().find(i => i.getAttribute('aria-checked') === 'true')?.dataset.value ?? null;
    group.addEventListener('click', event => {
      const button = event.target.closest('[role=radio]');
      if (!button || !group.contains(button)) return;
      set(button.dataset.value);
      if (onPick) onPick(button.dataset.value, button);
    });
    group.addEventListener('keydown', event => {
      const list = items(), index = list.indexOf(document.activeElement);
      if (index < 0) return;
      const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[event.key];
      let next = null;
      if (step) next = list[(index + step + list.length) % list.length];
      else if (event.key === 'Home') next = list[0];
      else if (event.key === 'End') next = list[list.length - 1];
      if (!next) return;
      event.preventDefault(); next.focus(); next.click();
    });
    sync();
    return {set, value};
  }
  return {choice};
})();
document.addEventListener('DOMContentLoaded', () => {
  Gold.emit('page_view', document.body.dataset.page);
  document.querySelectorAll('[data-related]').forEach(link => link.addEventListener('click', () => Gold.emit('related_click', link.dataset.related)));
  const form = document.querySelector('[data-calculator]');
  if (form) {
    const weight = form.elements.weight, unit = form.elements.weightUnit;
    const purity = () => form.elements.purity?.value || (['18k', '14k'].includes(document.body.dataset.page) ? document.body.dataset.page : '24k');
    function applyPrice() {
      const saved = GoldPrice.read(purity()), quoted = GoldPrice.get(purity(), 'sell');
      form.elements.price.value = saved ?? quoted ?? '';
      form.elements.priceUnit.value = 'don';
      previousPriceUnit = 'don';
      document.querySelector('[data-result]').textContent = '';
    }
    form.elements.purity?.addEventListener('change', applyPrice);
    let previousPriceUnit = form.elements.priceUnit.value;
    form.elements.priceUnit.addEventListener('change', () => {
      const value = Number(form.elements.price.value);
      if (form.elements.price.value !== '' && Number.isFinite(value)) {
        const perDon = previousPriceUnit === 'g' ? value * 3.75 : value;
        form.elements.price.value = String(Number((form.elements.priceUnit.value === 'g' ? perDon / 3.75 : perDon).toPrecision(14)));
      }
      previousPriceUnit = form.elements.priceUnit.value;
    });
    form.elements.price.addEventListener('input', () => {
      const value = Number(form.elements.price.value);
      GoldPrice.save(purity(), form.elements.priceUnit.value === 'g' ? value * 3.75 : value);
    });
    GoldPrice.ready.then(() => { if (!form.elements.price.value) applyPrice(); });
    let previousUnit = unit.value;
    unit.addEventListener('change', () => {
      const value = Number(weight.value);
      if (weight.value !== '' && Number.isFinite(value)) weight.value = String(Number((Gold.toGrams(value, previousUnit) / (unit.value === 'don' ? 3.75 : 1)).toPrecision(14)));
      previousUnit = unit.value;
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const result = document.querySelector('[data-result]');
      try {
        const total = Gold.calculate({price: form.elements.price.value, priceUnit: form.elements.priceUnit.value, weight: weight.value, weightUnit: unit.value, quantity: form.elements.quantity.value});
        result.textContent = '예상 금의 가치: 약 ' + total.toLocaleString('ko-KR') + '원';
        result.className = 'result'; Gold.emit('result_view', 'calculator');
      } catch (error) { result.className = 'error'; result.textContent = error.message; }
    });
    form.addEventListener('input', () => { document.querySelector('[data-result]').textContent = ''; });
  }
  const cta = document.querySelector('[data-interest]');
  if (cta) {
    let timer;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      clearTimeout(timer);
      if (entry.isIntersecting && entry.intersectionRatio >= .5 && !document.hidden) timer = setTimeout(() => Gold.once('portfolio_cta_view', 'interest'), 1000);
    }), {threshold: [.5]});
    observer.observe(cta);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); });
    let saving = false, saved = false;
    cta.addEventListener('click', () => {
      if (saving || saved) return;
      saving = true; cta.setAttribute('aria-busy', 'true');
      GoldStats.track('portfolio_cta_click').then(ok => {
        saving = false; cta.removeAttribute('aria-busy');
        if (ok) { saved = true; cta.textContent = '관심을 표시했어요'; Gold.emit('portfolio_cta_click', 'interest'); }
        else cta.textContent = '잠시 뒤 다시 눌러 주세요';
      });
    });
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const weightForm = document.querySelector('[data-weight]');
  if (weightForm) {
    const result = document.querySelector('[data-weight-result]');
    document.querySelectorAll('[data-don]').forEach(button => button.addEventListener('click', () => {
      document.querySelector('[data-preset-result]').textContent = button.textContent + ' = ' + (Number(button.dataset.don) * 3.75).toLocaleString('ko-KR') + 'g';
      document.querySelectorAll('[data-don]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    }));
    weightForm.addEventListener('input', () => { result.textContent = ''; });
    weightForm.addEventListener('submit', event => {
      event.preventDefault();
      const value = Number(weightForm.elements.weight.value), unit = weightForm.elements.unit.value;
      const grams = Gold.toGrams(value, unit);
      if (!Number.isFinite(grams) || grams < .001 || grams > 37500) { result.className = 'error'; result.textContent = '무게는 0.001~37,500g 범위로 입력해 주세요.'; return; }
      result.className = 'result'; result.textContent = '환산 결과: ' + Number((unit === 'don' ? grams : grams / 3.75).toPrecision(12)).toLocaleString('ko-KR', {maximumFractionDigits: 12}) + (unit === 'don' ? 'g' : '돈'); Gold.emit('result_view', 'weight');
    });
  }
  const comparison = document.querySelector('[data-comparison]');
  if (comparison) {
    const result = document.querySelector('[data-comparison-result]'), note = comparison.querySelector('[data-comparison-note]');
    let edited = false;
    const rl = result.querySelector('[data-cr-label]'), ra = result.querySelector('[data-cr-amount]'), rc = result.querySelector('[data-cr-cond]');
    function setResult(state, label, amount, cond) { result.className = 'result-card' + (state ? ' is-' + state : ''); rl.textContent = label; ra.textContent = amount; rc.textContent = cond; }
    function clearResult() { setResult('empty', '', '', ''); }
    function calculate() {
      const buy = Number(comparison.elements.buy.value), sell = Number(comparison.elements.sell.value), difference = Math.round(buy - sell);
      if (!Number.isFinite(buy) || !Number.isFinite(sell) || buy <= 0 || sell <= 0 || !Number.isSafeInteger(difference) || !Number.isSafeInteger(Math.round(buy)) || !Number.isSafeInteger(Math.round(sell))) { setResult('error', '', '같은 기준의 유효한 두 가격을 입력해 주세요.', ''); return; }
      const purity = comparison.elements.purity.selectedOptions[0].textContent;
      setResult('', purity + ' · 1' + comparison.elements.unit.value + ' 기준 살 때 − 팔 때', difference.toLocaleString('ko-KR') + '원', '차이율 ' + ((buy - sell) / buy * 100).toLocaleString('ko-KR', {maximumFractionDigits: 2}) + '% (살 때 가격 기준). 세금과 공임 등 거래 조건에 따라 달라요.'); Gold.emit('result_view', 'buy-sell');
    }
    function applyQuote() {
      const data = GoldPrice.current();
      if (!data || comparison.elements.purity.value !== '24k') return;
      comparison.elements.buy.value = GoldPrice.get('24k', 'buy'); comparison.elements.sell.value = GoldPrice.get('24k', 'sell'); comparison.elements.unit.value = '돈';
      if (GoldPrice.get('24k', 'buy') === null || GoldPrice.get('24k', 'sell') === null) { comparison.elements.buy.value = ''; comparison.elements.sell.value = ''; return; }
      note.textContent = data.source + ' · 기준일 ' + GoldPrice.asOf() + ' · 1돈 환산 (같은 출처의 두 가격)'; calculate();
    }
    comparison.addEventListener('input', () => { edited = true; clearResult(); note.textContent = '같은 순도·중량과 출처·시각 및 거래 조건을 확인해 주세요.'; });
    comparison.elements.purity.addEventListener('change', () => { comparison.elements.buy.value = ''; comparison.elements.sell.value = ''; clearResult(); if (comparison.elements.purity.value === '24k') applyQuote(); });
    comparison.elements.unit.addEventListener('change', () => { comparison.elements.buy.value = ''; comparison.elements.sell.value = ''; clearResult(); });
    comparison.addEventListener('submit', event => { event.preventDefault(); calculate(); });
    GoldPrice.ready.then(() => { if (!edited) applyQuote(); });
  }
});

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-portfolio-link]').forEach(link => {
    let timer;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      clearTimeout(timer);
      if (entry.isIntersecting && entry.intersectionRatio >= .5 && !document.hidden) timer = setTimeout(() => Gold.once('portfolio_cta_view', 'navigation'), 1000);
    }), {threshold: [.5]});
    observer.observe(link);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); });
    link.addEventListener('click', () => Gold.once('portfolio_cta_click', 'navigation'));
  });
});

/* 방문 통계(gold 전용 비식별): 기존 /counter.html 의 mycalc_page_views 수집 방식을 재사용한다.
   - 전송 값: page_path(쿼리·해시 제외), 제목, 'gold', 허용 분류값(ref_type). referrer 전체·user agent·입력값·금액은 전송하지 않는다.
   - 접속 정보(주소·키)는 새 파일에 복제하지 않고 기존 counter.html 에서 실행 시 읽는다.
   - 이벤트는 새 테이블·컬럼 없이 같은 행 형식으로 저장한다: page_path=/gold/_event/<이벤트명>, page_title=<이벤트명>.
     저장 대상: interest 의 portfolio_cta_view/click, result_view, related_click (세션당 이벤트별 1회, component 값은 보내지 않음). navigation 링크는 저장하지 않는다.
   - '전송됨' 기록(세션 dedup)은 HTTP 성공 응답을 확인한 뒤에만 남긴다. 실패(네트워크·429·5xx)는 짧게 최대 2회 재시도 후 포기하며 화면을 막지 않는다.
   - 테스트 기록 분리: URL 에 goldtest=1 이 있거나 localStorage 'goldtest' 가 있으면 /gold/_test/<이벤트명> 으로 보내 운영 집계와 분리한다.
   - 이메일/waitlist 이벤트는 없다. */
const GoldStats = (() => {
  const none = {track: () => Promise.resolve(false)};
  if (GOLD_CONFIG.emailEnabled) return none;
  const BOT = /bot|crawler|spider|crawling|googlebot|bingbot|yandexbot|baiduspider|slurp|duckduckbot|facebookexternalhit|ia_archiver|msnbot|scrapy|applebot|semrushbot|ahrefsbot|petalbot|bytespider/i;
  if (BOT.test(navigator.userAgent) || navigator.webdriver) return none;
  const path = location.pathname.replace(/index\.html$/, '');
  if (!/^\/gold\/(?:[a-z0-9-]+\/)?$/.test(path)) return none;
  let testMode = false;
  try { testMode = new URLSearchParams(location.search).get('goldtest') === '1' || !!localStorage.getItem('goldtest'); } catch (_) {}
  const keyPrefix = testMode ? 'gold:stat:test:' : 'gold:stat:';
  const stored = new Set(['result_view', 'related_click', 'portfolio_cta_view', 'portfolio_cta_click']);
  function refType() {
    let host = '';
    try { host = document.referrer ? new URL(document.referrer).hostname : ''; } catch (_) { return 'other'; }
    if (!host) return 'direct';
    if (host === location.hostname) return 'internal';
    if (/(^|\.)google\.(com|co\.kr)$/.test(host)) return 'google';
    if (/(^|\.)naver\.com$/.test(host)) return 'naver';
    if (/(^|\.)daum\.net$/.test(host)) return 'daum';
    if (/(^|\.)bing\.com$/.test(host)) return 'bing';
    return 'other';
  }
  const type = refType();
  let config;
  function getConfig() {
    return config || (config = fetch('/counter.html', {credentials: 'omit'}).then(r => r.ok ? r.text() : '').then(text => ({
      url: (text.match(/var S='(https:\/\/[a-z0-9.-]+\.supabase\.co)'/) || [])[1],
      token: (text.match(/var K='([\w.-]+)'/) || [])[1]
    })));
  }
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function post(statPath, title) {
    const c = await getConfig();
    if (!c.url || !c.token) return false;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const r = await fetch(c.url + '/rest/v1/mycalc_page_views', {
          method: 'POST',
          headers: {'Content-Type': 'application/json', apikey: c.token, Authorization: 'Bearer ' + c.token, Prefer: 'return=minimal'},
          body: JSON.stringify({page_path: statPath, page_title: title, subdomain: 'gold', referrer: '', ref_type: type, user_agent: ''})
        });
        if (r.ok) return true;
        if (r.status !== 429 && r.status < 500) return false;
      } catch (_) {}
      if (attempt < 2) await wait(600 * (attempt + 1));
    }
    return false;
  }
  const inflight = new Map();
  // 반환: Promise<boolean> — 서버가 저장을 확인했거나 이 세션에서 이미 저장 확인된 경우에만 true.
  function record(statPath, title, dedupKey) {
    try { if (sessionStorage.getItem(dedupKey)) return Promise.resolve(true); } catch (_) { return Promise.resolve(false); }
    if (inflight.has(dedupKey)) return inflight.get(dedupKey);
    const job = post(statPath, title).then(ok => {
      if (ok) { try { sessionStorage.setItem(dedupKey, '1'); } catch (_) {} }
      inflight.delete(dedupKey);
      return ok;
    }, () => { inflight.delete(dedupKey); return false; });
    inflight.set(dedupKey, job);
    return job;
  }
  function track(event) {
    if (event === 'page_view') return record(testMode ? '/gold/_test/page_view' : path, testMode ? 'page_view' : document.title, keyPrefix + (testMode ? 'page_view' : path));
    if (!stored.has(event)) return Promise.resolve(false);
    return record((testMode ? '/gold/_test/' : '/gold/_event/') + event, event, keyPrefix + 'event:' + event);
  }
  track('page_view');
  document.addEventListener('gold:analytics', e => {
    const d = e.detail || {};
    if (d.event === 'result_view' || d.event === 'related_click') track(d.event);
    else if (d.event === 'portfolio_cta_view' && d.component_id === 'interest') track(d.event);
  });
  return {track};
})();

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-market]').forEach(card => {
    const input = card.querySelector('[data-manual-price]');
    let purity = '24k';
    const restore = () => { input.value = GoldPrice.read(purity) ?? ''; const q = GoldPrice.get(purity, 'sell'); input.placeholder = q === null ? '' : String(q); };
    GoldUI.choice(card.querySelector('[data-switch=purity]'), value => { purity = value; restore(); });
    input.addEventListener('input', () => GoldPrice.save(purity, Number(input.value)));
    restore();
    GoldPrice.ready.then(() => {
      const data = GoldPrice.current();
      if (!data) return;
      restore();
      card.querySelector('[data-market-pending]').hidden = true;
      card.querySelector('[data-market-fresh]').hidden = false;
      const quotes = card.querySelector('[data-quotes]');
      [['24k','sell','순금 한 돈 팔 때'],['24k','buy','순금 한 돈 살 때'],['18k','sell','18K 한 돈 팔 때'],['14k','sell','14K 한 돈 팔 때']].forEach(([p,d,label]) => {
        const price = GoldPrice.get(p, d);
        if (price === null) return;
        const quote = document.createElement('div'); quote.className = 'quote';
        const name = document.createElement('span'); name.textContent = label;
        const amount = document.createElement('b'); amount.textContent = price.toLocaleString('ko-KR') + '원';
        quote.append(name, amount); quotes.append(quote);
      });
      const source = card.querySelector('[data-market-source]');
      source.textContent = '출처: ';
      const link = document.createElement('a'); link.href = data.source_url || '#'; link.rel = 'noopener noreferrer'; link.textContent = data.source;
      const date = document.createElement('time'); date.dateTime = data.date; date.textContent = GoldPrice.label(); if (GoldPrice.stale()) date.className = 'stale';
      source.append(link, ' · ', date, data.unit === 'g' ? ' · 1g 고시가 × 3.75g(1돈) 환산' : '', ' · 참고용 가격이에요.');
    });
  });
});

/* 즉시 계산(돌반지·장신구): 칩·스테퍼·선택 컴포넌트로 입력하면 계산 버튼 없이 결과가 바뀐다. 계산은 Gold.calculate 그대로. */
document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('[data-live]');
  if (!form) return;
  const f = form.elements, card = form.closest('.card');
  const result = card.querySelector('[data-result]'), amount = result.querySelector('[data-amount]'), cond = result.querySelector('[data-cond]');
  const note = card.querySelector('[data-price-note]');
  const names = {'24k': '순금 24K', '18k': '18K', '14k': '14K'};
  const donNames = {0.5: '반 돈', 1: '한 돈', 2: '두 돈'};
  const fmt = n => Number(n.toPrecision(12)).toLocaleString('ko-KR', {maximumFractionDigits: 12});
  let priceEdited = false;
  let purity = form.querySelector('[data-group=purity] [aria-checked=true]').dataset.value, previousUnit = f.weightUnit.value, previousPriceUnit = 'don', announced = false;
  const kindGroup = form.querySelector('[data-group=kind]');
  const kindName = () => kindGroup ? kindGroup.querySelector('[aria-checked=true]')?.dataset.label || '장신구' : (form.dataset.kindLabel || '돌반지');
  const perDon = () => f.priceUnit.value === 'g' ? Number(f.price.value) * 3.75 : Number(f.price.value);
  function setNote(text) { note.textContent = text; }
  function applyPrice(changedPurity) {
    const hadValue = f.price.value !== '', saved = GoldPrice.read(purity), quoted = GoldPrice.get(purity, 'sell');
    const useQuote = form.hasAttribute('data-quote-first') && quoted !== null;
    f.price.value = useQuote ? quoted : (saved ?? quoted ?? ''); f.priceUnit.value = 'don'; previousPriceUnit = 'don';
    const prefix = changedPurity && hadValue ? '순도를 바꿔서 이전 순도 기준가는 쓰지 않아요. ' : '';
    setNote(prefix + (!useQuote && saved !== null ? names[purity] + ' 기준가를 이 브라우저 탭에서 입력한 값으로 적용했어요. 바꾸면 다른 화면에도 적용돼요.' : quoted !== null ? '오늘의 금시세(' + GoldPrice.current().source + ', 기준일 ' + GoldPrice.asOf() + ')의 ' + names[purity] + ' 한 돈 팔 때 값을 넣었어요. 다른 가격이면 직접 고쳐 주세요.' : '오늘의 금시세에 ' + names[purity] + ' 값이 없어요. 기준가를 한 번만 입력해 주세요.'));
  }
  function setResult(state, amountText, condText) { result.className = 'result-card' + (state ? ' is-' + state : ''); amount.textContent = amountText; cond.textContent = condText; }
  function update() {
    if (f.price.value === '') return setResult('empty', names[purity] + ' 기준가를 입력하면 바로 계산돼요', '');
    if (f.weight.value === '') return setResult('empty', '금속 무게를 입력하거나 고르면 바로 계산돼요', '');
    try {
      const total = Gold.calculate({price: f.price.value, priceUnit: f.priceUnit.value, weight: f.weight.value, weightUnit: f.weightUnit.value, quantity: f.quantity.value});
      const grams = Gold.toGrams(Number(f.weight.value), f.weightUnit.value), don = grams / 3.75, donKey = Number(don.toPrecision(12));
      const unitText = (donNames[donKey] ?? fmt(don) + '돈') + '(' + fmt(grams) + 'g)';
      setResult('', total.toLocaleString('ko-KR') + '원', kindName() + ' · ' + names[purity] + ' · 개당 ' + unitText + ' × ' + f.quantity.value + '개 · 기준가 ' + fmt(perDon()) + '원/돈(판매 기준)');
      if (!announced) { announced = true; Gold.emit('result_view', 'calculator'); }
    } catch (error) { setResult('error', error.message, ''); }
  }
  function syncChips() {
    const don = f.weightUnit.value === 'don' ? Number(f.weight.value) : NaN;
    const chip = f.weight.value !== '' ? [...chips.items()].find(item => Number(item.dataset.value) === don) : null;
    chips.group.set(chip ? chip.dataset.value : null);
  }
  const purityGroup = GoldUI.choice(form.querySelector('[data-group=purity]'), value => { purity = value; applyPrice(true); update(); });
  if (kindGroup) GoldUI.choice(kindGroup, update);
  const chipsEl = form.querySelector('[data-group=chips]');
  const chips = {items: () => chipsEl.querySelectorAll('[role=radio]'), group: GoldUI.choice(chipsEl, value => { f.weightUnit.value = 'don'; previousUnit = 'don'; f.weight.value = value; update(); })};
  const quantity = f.quantity, minus = form.querySelector('[data-step="-1"]'), plus = form.querySelector('[data-step="1"]');
  function syncStepper() { const n = Number(quantity.value); minus.disabled = Number.isFinite(n) && n <= 1 && quantity.value !== ''; plus.disabled = Number.isFinite(n) && n >= 999; }
  [minus, plus].forEach(button => button.addEventListener('click', () => {
    const n = Number(quantity.value), base = Number.isInteger(n) && n >= 1 ? Math.min(n, 999) : 1;
    quantity.value = quantity.value === '' ? 1 : String(Math.min(999, Math.max(1, base + Number(button.dataset.step))));
    syncStepper(); update();
  }));
  quantity.addEventListener('input', () => { syncStepper(); update(); });
  f.weight.addEventListener('input', () => { syncChips(); update(); });
  f.weightUnit.addEventListener('change', () => {
    const value = Number(f.weight.value);
    if (f.weight.value !== '' && Number.isFinite(value)) f.weight.value = String(Number((Gold.toGrams(value, previousUnit) / (f.weightUnit.value === 'don' ? 3.75 : 1)).toPrecision(14)));
    previousUnit = f.weightUnit.value; syncChips(); update();
  });
  f.price.addEventListener('input', () => { priceEdited = true; GoldPrice.save(purity, perDon()); if (f.price.value !== '') setNote(names[purity] + ' 기준가를 직접 입력했어요. 이 탭의 다른 화면에도 적용돼요.'); update(); });
  f.priceUnit.addEventListener('change', () => {
    const value = Number(f.price.value);
    if (f.price.value !== '' && Number.isFinite(value)) {
      const donValue = previousPriceUnit === 'g' ? value * 3.75 : value;
      f.price.value = String(Number((f.priceUnit.value === 'g' ? donValue / 3.75 : donValue).toPrecision(14)));
    }
    previousPriceUnit = f.priceUnit.value; update();
  });
  form.addEventListener('submit', event => event.preventDefault());
  applyPrice(false); syncChips(); syncStepper(); update();
  GoldPrice.ready.then(() => { if (!priceEdited && (f.price.value === '' || form.hasAttribute('data-quote-first'))) { applyPrice(false); update(); } });
});

/* 금시세 추세 그래프: gold/data/history.json(날짜·종가)만 읽는다. 3·6개월/1년 기간은 마지막 기록일 기준. */
document.addEventListener('DOMContentLoaded', () => {
  const cards = document.querySelectorAll('[data-trend]');
  if (!cards.length) return;
  fetch('/gold/data/history.json', {cache: 'no-cache', credentials: 'omit'}).then(r => r.ok ? r.json() : null).then(data => {
    const rows = data && Array.isArray(data.rows) ? data.rows.filter(r => Array.isArray(r) && /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && Number.isFinite(r[1]) && r[1] > 0) : [];
    if (rows.length < 2) return;
    const fmt = n => Math.round(n).toLocaleString('ko-KR');
    const day = s => { const [y, m, d] = s.split('-').map(Number); return y + '.' + m + '.' + d; };
    const last = rows[rows.length - 1];
    cards.forEach(card => {
      const compact = card.dataset.trend === 'compact';
      const svg = card.querySelector('[data-chart]'), tip = card.querySelector('[data-chart-tip]'), wrap = card.querySelector('[data-chart-wrap]');
      const gain = card.querySelector('[data-trend-gain]');
      const W = 300, H = compact ? 57 : 150, pad = 4;
      let view = [];
      function draw(months) {
        const from = new Date(last[0] + 'T00:00:00Z'); from.setUTCMonth(from.getUTCMonth() - months);
        const start = from.toISOString().slice(0, 10);
        view = rows.filter(r => r[0] >= start);
        if (view.length < 2) view = rows.slice();
        const vals = view.map(r => r[1]), lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
        const t0 = Date.parse(view[0][0]), t1 = Date.parse(view[view.length - 1][0]), tw = t1 - t0 || 1;
        const x = r => (Date.parse(r[0]) - t0) / tw * W;
        const y = r => pad + (1 - (r[1] - lo) / span) * (H - pad * 2);
        const pts = view.map(r => x(r).toFixed(1) + ',' + y(r).toFixed(1));
        view.forEach((r, i) => { r._x = x(r) / W; });
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
        svg.innerHTML = '<polygon class="chart-area" points="0,' + H + ' ' + pts.join(' ') + ' ' + W + ',' + H + '"/><polyline class="chart-line" points="' + pts.join(' ') + '"/>';
        const first = view[0], end = view[view.length - 1], diff = end[1] - first[1], pct = diff / first[1] * 100;
        gain.className = 'trend-gain ' + (diff >= 0 ? 'up' : 'down');
        gain.textContent = fmt(end[1]) + '원/g (1돈 ' + fmt(end[1] * 3.75) + '원) · ' + (diff >= 0 ? '▲ ' : '▼ ') + fmt(Math.abs(diff)) + '원 (' + (diff >= 0 ? '+' : '−') + Math.abs(pct).toFixed(1) + '%)';
        card.querySelector('[data-chart-from]').textContent = day(first[0]);
        card.querySelector('[data-chart-to]').textContent = day(end[0]);
        svg.setAttribute('aria-label', day(first[0]) + '부터 ' + day(end[0]) + '까지 금 1g 종가 추세. 최저 ' + fmt(lo) + '원, 최고 ' + fmt(hi) + '원, 기간 변화 ' + (diff >= 0 ? '+' : '−') + fmt(Math.abs(diff)) + '원');
        tip.hidden = true;
      }
      card.querySelector('[data-trend-source]').textContent = '출처: ' + (data.source || '') + ' · 단위 ' + (data.unit || '원/g') + ' · ' + day(rows[0][0]) + '~' + day(last[0]) + ' 일별 종가 · 은행 고시가와 달라요(참고용).';
      card.querySelectorAll('[data-range]').forEach(button => button.addEventListener('click', () => {
        card.querySelectorAll('[data-range]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
        draw(Number(button.dataset.range));
      }));
      function show(clientX) {
        const box = wrap.getBoundingClientRect(); if (!box.width || !view.length) return;
        const p = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
        let best = view[0]; view.forEach(r => { if (Math.abs(r._x - p) < Math.abs(best._x - p)) best = r; });
        tip.hidden = false; tip.textContent = day(best[0]) + ' · ' + fmt(best[1]) + '원/g';
        tip.style.left = Math.min(Math.max(best._x * 100, 22), 78) + '%';
      }
      if (!compact) {
        wrap.addEventListener('pointermove', e => show(e.clientX));
        wrap.addEventListener('pointerdown', e => show(e.clientX));
        wrap.addEventListener('pointerleave', () => { tip.hidden = true; });
      }
      draw(3); card.hidden = false;
    });
  }).catch(() => {});
});

/* 내 금 보관함: 로그인 없이 localStorage(goldHoldings.v1)에만 저장. 서버·이메일·보유 수치는 전송하지 않는다.
   평가액은 오늘의 금시세(price.json) 팔 때 기준가(원/돈) × 무게 × 수량. 18K·14K는 시세가 없으면 직접 입력하거나 합계에서 제외하며, 24K를 곱해 만들지 않는다. */
/* 과거 시세 비교: 1년 이내는 history.json(KRX 일별 종가), 그 이전은 history-annual.json(연말 기준 1개 값).
   비교 금액 = 지금 평가액 × (그때 시세 ÷ 지금 시세). 지금 시세는 history.json 마지막 종가. 시세 변화율만 반영한다. */
const GoldHistory = (() => {
  const MIN_YEAR = 1990, MAX_YEAR = new Date().getFullYear();
  let daily = [], annual = new Map(), meta = null;
  const get = url => fetch(url, {cache: 'no-cache', credentials: 'omit'}).then(r => r.ok ? r.json() : null).catch(() => null);
  let loading = null; // 내 금 보관함에서만 부른다(다른 페이지는 받지 않음)
  const ready = () => loading || (loading = Promise.all([get('/gold/data/history.json'), get('/gold/data/history-annual.json')]).then(([d, a]) => {
    daily = d && Array.isArray(d.rows) ? d.rows.filter(r => Array.isArray(r) && /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && Number.isFinite(r[1]) && r[1] > 0) : [];
    if (a && Array.isArray(a.rows)) { meta = a; a.rows.forEach(r => { if (Number.isInteger(r.year) && Number.isFinite(r.krw_g) && r.krw_g > 0) annual.set(r.year, r); }); }
  }));
  const now = () => daily.length ? {date: daily[daily.length - 1][0], price: daily[daily.length - 1][1]} : null;
  // n개월 전 같은 날짜(없으면 그 직전 거래일) 종가
  function monthsAgo(n) {
    const last = now(); if (!last) return null;
    const d = new Date(last.date + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - n);
    const target = d.toISOString().slice(0, 10);
    if (daily[0][0] > target) return null;
    let row = daily[0]; for (const r of daily) { if (r[0] <= target) row = r; else break; }
    return {date: row[0], price: row[1]};
  }
  function yearEnd(y) {
    const r = annual.get(y); if (!r) return null;
    return {date: r.date || (y + '-12-31'), price: r.krw_g, est: r.basis !== 'krx'};
  }
  // then: {date, price}. 연수는 그때 날짜부터 지금 기록일까지.
  function compare(nowValue, then) {
    const last = now(); if (!last || !then || !(nowValue > 0)) return null;
    const ratio = then.price / last.price;
    const thenValue = Math.round(nowValue * ratio);
    const years = (Date.parse(last.date) - Date.parse(then.date)) / (365.25 * 864e5);
    const gain = nowValue - thenValue, pct = (nowValue / thenValue - 1) * 100;
    const cagr = years >= 1 ? (Math.pow(nowValue / thenValue, 1 / years) - 1) * 100 : null;
    return {thenValue, nowValue, gain, pct, cagr, years, then};
  }
  // 산 해 말부터 지금까지: 연말마다 1점 + 지금 1점. 값 = 지금 평가액 × (그 해 말 시세 ÷ 지금 시세)
  function series(nowValue, fromYear) {
    const last = now(); if (!last || !(nowValue > 0)) return [];
    const pts = [];
    for (let y = fromYear; y <= MAX_YEAR; y++) { const r = yearEnd(y); if (r && r.date < last.date) pts.push({key: y, label: y + '년 말', date: r.date, value: nowValue * r.price / last.price}); }
    if (pts.length) pts.push({key: 'now', label: '지금(' + last.date.slice(5).replace('-', '.') + ')', date: last.date, value: nowValue});
    return pts;
  }
  return {MIN_YEAR, MAX_YEAR, ready, now, monthsAgo, yearEnd, compare, series, meta: () => meta};
})();

/* 보관함 가격 변화 그래프: 금시세 추세 그래프와 같은 모양(.line-chart/.chart-tip/.chart-labels). points=[{label,date,value}] */
function goldValueChart(points, height, stacked) {
  const money = n => Math.round(n).toLocaleString('ko-KR') + '원';
  const box = document.createElement('div'); box.className = 'value-chart';
  const first = points[0], end = points[points.length - 1], diff = end.value - first.value, pct = diff / first.value * 100;
  const gain = document.createElement('p'); gain.className = 'trend-gain ' + (diff >= 0 ? 'up' : 'down');
  // stacked(합계): 중간에 항목이 더해져 시작→끝 %가 상승률이 아니므로 금액만 보여 준다
  gain.textContent = stacked ? '지금 ' + money(end.value) : money(first.value) + ' → ' + money(end.value) + ' · ' + (diff >= 0 ? '▲ ' : '▼ ') + (diff >= 0 ? '+' : '−') + Math.abs(pct).toFixed(1) + '%';
  if (stacked) gain.className = 'trend-gain up';
  const wrap = document.createElement('div'); wrap.className = 'chart-wrap';
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  const W = 300, H = height || 110, pad = 4;
  svg.setAttribute('class', 'line-chart'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('role', 'img');
  svg.style.height = H + 'px';
  const vals = points.map(p => p.value), lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const t0 = Date.parse(first.date), tw = Date.parse(end.date) - t0 || 1;
  const xs = points.map(p => (Date.parse(p.date) - t0) / tw);
  const pts = points.map((p, i) => (xs[i] * W).toFixed(1) + ',' + (pad + (1 - (p.value - lo) / span) * (H - pad * 2)).toFixed(1));
  svg.innerHTML = '<polygon class="chart-area" points="0,' + H + ' ' + pts.join(' ') + ' ' + W + ',' + H + '"/><polyline class="chart-line" points="' + pts.join(' ') + '"/>';
  svg.setAttribute('aria-label', first.label + ' ' + money(first.value) + '에서 ' + end.label + ' ' + money(end.value) + '까지 가격 변화, 최저 ' + money(lo) + ', 최고 ' + money(hi));
  const tip = document.createElement('div'); tip.className = 'chart-tip'; tip.hidden = true;
  wrap.append(svg, tip);
  function show(clientX) {
    const r = wrap.getBoundingClientRect(); if (!r.width) return;
    const x = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    let best = 0; xs.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(xs[best] - x)) best = i; });
    tip.hidden = false; tip.textContent = points[best].label + ' · ' + money(points[best].value);
    tip.style.left = Math.min(Math.max(xs[best] * 100, 22), 78) + '%';
  }
  wrap.addEventListener('pointermove', e => show(e.clientX));
  wrap.addEventListener('pointerdown', e => show(e.clientX));
  wrap.addEventListener('pointerleave', () => { tip.hidden = true; });
  const labels = document.createElement('div'); labels.className = 'chart-labels';
  const a = document.createElement('span'); a.textContent = first.label; const b = document.createElement('span'); b.textContent = end.label;
  labels.append(a, b);
  box.append(gain, wrap, labels);
  return box;
}

const GoldHoldings = (() => {
  const KEY = 'goldHoldings.v1';
  const MAX = 50;
  const MAX_PURCHASE_PRICE = 1_000_000_000_000;
  const purities = new Set(['24k', '18k', '14k']);
  const units = new Set(['don', 'g']);
  const names = {'24k': '순금 24K', '18k': '18K', '14k': '14K'};
  const fmt = n => Number(n.toPrecision(12)).toLocaleString('ko-KR', {maximumFractionDigits: 12});
  const money = n => Math.round(n).toLocaleString('ko-KR') + '원';
  function uid() { try { return crypto.randomUUID(); } catch (_) { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); } }
  function purchasePriceOf(value) {
    if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+$/.test(value))) return null;
    const amount = Number(value);
    return Number.isSafeInteger(amount) && amount > 0 && amount <= MAX_PURCHASE_PRICE ? amount : null;
  }
  function sanitize(item) {
    if (!item || typeof item !== 'object') return null;
    const purity = purities.has(item.purity) ? item.purity : null;
    const weightUnit = units.has(item.weightUnit) ? item.weightUnit : null;
    const weight = Number(item.weight), quantity = Number(item.quantity);
    if (!purity || !weightUnit || !Number.isFinite(weight) || weight <= 0 || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) return null;
    const grams = Gold.toGrams(weight, weightUnit);
    if (!Number.isFinite(grams) || grams < .001 || grams > 37500) return null;
    const manual = Number(item.manualPriceDon);
    const year = Number(item.acquiredYear);
    return {
      id: typeof item.id === 'string' && item.id ? item.id.slice(0, 64) : uid(),
      name: typeof item.name === 'string' ? item.name.trim().slice(0, 40) : '',
      purity, weight, weightUnit, quantity,
      manualPriceDon: Number.isFinite(manual) && manual > 0 ? manual : null,
      acquiredYear: Number.isInteger(year) && year >= GoldHistory.MIN_YEAR && year <= GoldHistory.MAX_YEAR ? year : null,
      purchasePrice: purchasePriceOf(item.purchasePrice)
    };
  }
  function load() {
    let writable = true, recovered = false, raw;
    try { raw = localStorage.getItem(KEY); } catch (_) { return {items: [], writable: false, recovered: false}; }
    if (!raw) return {items: [], writable, recovered};
    let data;
    try { data = JSON.parse(raw); } catch (_) { return {items: [], writable, recovered: true}; }
    const source = Array.isArray(data?.items) ? data.items : (Array.isArray(data) ? data : null);
    if (!source) return {items: [], writable, recovered: true};
    const items = source.map(sanitize).filter(Boolean);
    return {items, writable, recovered: items.length !== source.length};
  }
  function save(items) {
    try {
      localStorage.setItem(KEY, JSON.stringify({v: 1, items}));
      return true;
    } catch (_) { return false; }
  }
  function officialPrice(purity) { return GoldPrice.get(purity, 'sell'); }
  function priceOf(item) {
    const official = officialPrice(item.purity);
    if (official !== null) return {priceDon: official, source: 'official', official};
    if (item.manualPriceDon) return {priceDon: item.manualPriceDon, source: 'manual', official: null};
    return {priceDon: null, source: 'missing', official: null};
  }
  function valueOf(item) {
    const price = priceOf(item);
    const grams = Gold.toGrams(item.weight, item.weightUnit);
    if (price.priceDon === null) return {grams, total: null, ...price};
    try {
      return {grams, total: Gold.calculate({price: price.priceDon, priceUnit: 'don', weight: item.weight, weightUnit: item.weightUnit, quantity: item.quantity}), ...price};
    } catch (_) { return {grams, total: null, source: 'error', official: price.official, priceDon: price.priceDon}; }
  }
  function summarize(items) {
    let grams = 0, total = 0, priced = 0, missing = 0;
    const returns = {purchasePrice: 0, currentValue: 0, count: 0, excluded: 0};
    items.forEach(item => {
      const row = valueOf(item);
      grams += row.grams * item.quantity;
      if (row.total !== null) { total += row.total; priced++; } else missing++;
      if (item.purchasePrice === null) return;
      if (row.total === null) { returns.excluded++; return; }
      returns.purchasePrice += item.purchasePrice;
      returns.currentValue += row.total;
      returns.count++;
    });
    return {grams, total, priced, missing, count: items.length, returns};
  }
  return {KEY, MAX, MAX_PURCHASE_PRICE, names, fmt, money, uid, sanitize, load, save, officialPrice, priceOf, valueOf, summarize};
})();

/* 보관함 순도별 도넛 + 범례(표시 전용; 저장 형식·계산은 GoldHoldings 그대로 사용) */
const GoldDonut = (() => {
  const FALLBACK = {'24k': '#187a45', '18k': '#1578d9', '14k': '#6c5ce7'};
  const VARS = {'24k': '--accent-green', '18k': '--accent-blue', '14k': '--accent-purple'};
  const COLORS = {};
  Object.keys(FALLBACK).forEach(k => Object.defineProperty(COLORS, k, {enumerable: true, get: () =>
    getComputedStyle(document.documentElement).getPropertyValue(VARS[k]).trim() || FALLBACK[k]}));
  const SVG = 'http://www.w3.org/2000/svg';
  function render(items) {
    const card = document.querySelector('[data-holdings-donut]');
    if (!card) return;
    const sums = {'24k': 0, '18k': 0, '14k': 0};
    if (GoldPrice.current()) items.forEach(item => {
      const row = GoldHoldings.valueOf(item);
      if (row.total !== null && row.total > 0) sums[item.purity] += row.total;
    });
    const kinds = Object.keys(sums).filter(k => sums[k] > 0);
    const total = kinds.reduce((a, k) => a + sums[k], 0);
    if (!kinds.length || !(total > 0)) { card.hidden = true; return; }
    // 비율: 합계 100% 기준 반올림(합이 100이 되도록 나머지 큰 순서로 보정)
    const raw = kinds.map(k => sums[k] / total * 100), pct = raw.map(Math.floor);
    let left = 100 - pct.reduce((a, b) => a + b, 0);
    raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { pct[i]++; left--; } });
    const svg = card.querySelector('[data-donut-svg]'), legend = card.querySelector('[data-donut-legend]'), totalEl = card.querySelector('[data-donut-total]');
    const R = 42, C = 2 * Math.PI * R;
    svg.replaceChildren();
    const track = document.createElementNS(SVG, 'circle');
    ['cx', 'cy'].forEach(a => track.setAttribute(a, '50')); track.setAttribute('r', R);
    track.setAttribute('fill', 'none'); track.setAttribute('stroke', '#f5f4f2'); track.setAttribute('stroke-width', '14');
    svg.append(track);
    let offset = 0;
    kinds.forEach(k => {
      const len = sums[k] / total * C;
      const c = document.createElementNS(SVG, 'circle');
      ['cx', 'cy'].forEach(a => c.setAttribute(a, '50')); c.setAttribute('r', R);
      c.setAttribute('fill', 'none'); c.setAttribute('stroke', COLORS[k]); c.setAttribute('stroke-width', '14');
      c.setAttribute('stroke-dasharray', len.toFixed(3) + ' ' + (C - len).toFixed(3));
      c.setAttribute('stroke-dashoffset', (-offset).toFixed(3));
      svg.append(c); offset += len;
    });
    svg.setAttribute('aria-label', '순도별 평가액 비중: ' + kinds.map((k, i) => GoldHoldings.names[k] + ' ' + pct[i] + '%').join(', '));
    const money = GoldHoldings.money(total);
    totalEl.textContent = money;
    totalEl.style.fontSize = money.length > 12 ? '12px' : money.length > 10 ? '13px' : '';
    legend.replaceChildren();
    kinds.forEach((k, i) => {
      const row = document.createElement('div'); row.className = 'legend-row'; row.style.setProperty('--c', COLORS[k]);
      const name = document.createElement('span'); name.className = 'legend-name';
      const sw = document.createElement('span'); sw.className = 'legend-swatch'; sw.setAttribute('aria-hidden', 'true');
      name.append(sw, GoldHoldings.names[k]);
      const val = document.createElement('span'); val.className = 'legend-value';
      const pe = document.createElement('em'); pe.textContent = pct[i] + '%';
      val.append(GoldHoldings.money(sums[k]), pe);
      const bar = document.createElement('span'); bar.className = 'legend-bar'; bar.setAttribute('aria-hidden', 'true');
      const fill = document.createElement('i'); fill.style.width = pct[i] + '%'; bar.append(fill);
      row.append(name, val, bar); legend.append(row);
    });
    card.hidden = false;
  }
  return {render};
})();

/* 표시 전용: 추세 변동 문구(▲/▼ …)를 알약 배지로 감싸고, 면적 그라데이션 정의를 추가 */
document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('goldAreaGrad')) {
    const NS = 'http://www.w3.org/2000/svg', defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('class', 'gold-defs'); defs.setAttribute('aria-hidden', 'true'); defs.setAttribute('focusable', 'false');
    defs.innerHTML = '<defs><linearGradient id="goldAreaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8b875" stop-opacity=".55"/><stop offset="1" stop-color="#d8b875" stop-opacity="0"/></linearGradient></defs>';
    (document.querySelector('.gold-app') || document.body).prepend(defs);
  }
  document.querySelectorAll('[data-trend-gain]').forEach(el => {
    let busy = false;
    const wrap = () => {
      if (busy) return;
      const text = el.textContent, m = text.match(/^(.*?)\s*·\s*([▲▼].*)$/);
      if (!m || el.querySelector('.change-pill')) return;
      busy = true;
      const main = document.createElement('span'); main.className = 'gain-main'; main.textContent = m[1];
      const pill = document.createElement('span'); pill.className = 'change-pill ' + (m[2].startsWith('▲') ? 'is-up' : 'is-down'); pill.textContent = m[2];
      el.replaceChildren(main, pill);
      busy = false;
    };
    new MutationObserver(wrap).observe(el, {childList: true, characterData: true, subtree: true});
    wrap();
  });
});

document.addEventListener('DOMContentLoaded', () => {
  const root = document.querySelector('[data-holdings]');
  if (!root) return;
  const form = root.querySelector('[data-holdings-form]'), f = form.elements;
  const list = document.querySelector('[data-holdings-list]');
  const empty = document.querySelector('[data-holdings-empty]');
  const countEl = document.querySelector('[data-holdings-count]');
  const clearBtn = document.querySelector('[data-holdings-clear]');
  const statusEl = document.querySelector('[data-holdings-status]');
  const errorEl = form.querySelector('[data-holdings-error]');
  const amountEl = document.querySelector('[data-holdings-amount]');
  const summaryEl = document.querySelector('[data-holdings-summary]');
  const metaEl = document.querySelector('[data-holdings-meta]');
  const totalCard = document.querySelector('[data-holdings-total]');
  const returnSummary = totalCard.querySelector('[data-holdings-return-summary]');
  const returnBasis = totalCard.querySelector('[data-holdings-return-basis]');
  const returnTotals = totalCard.querySelector('[data-holdings-return-totals]');
  const titleEl = root.querySelector('[data-holdings-form-title]');
  const submitBtn = form.querySelector('[data-holdings-submit]');
  const cancelBtn = form.querySelector('[data-holdings-cancel]');
  const manualBox = form.querySelector('[data-holdings-manual]');
  const kindGroup = form.querySelector('[data-group=kind]');
  const pastCard = document.querySelector('[data-past]');
  if (f.acquiredYear && f.acquiredYear.options.length < 2) {
    for (let y = GoldHistory.MAX_YEAR; y >= GoldHistory.MIN_YEAR; y--) f.acquiredYear.add(new Option(y + '년', String(y)));
  }
  let state = GoldHoldings.load();
  let items = state.items;
  let editingId = null;
  let previousUnit = f.weightUnit.value;
  let priceReady = false;
  const openGraphs = new Set(); // 펼친 그래프는 다시 그려도 펼친 채로 둔다
  let remote = null; // 로그인 시 /gold/assets/my-gold-sync.js가 서버 저장소를 연결한다. 없으면 1차(브라우저 저장) 그대로.
  const where = () => remote ? '내 계정' : '이 브라우저';
  const setStatus = text => { statusEl.textContent = text || ''; };
  const setError = text => { errorEl.hidden = !text; errorEl.textContent = text || ''; };
  const percent = new Intl.NumberFormat('ko-KR', {style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1});
  function purity() { return form.querySelector('[data-group=purity] [aria-checked=true]')?.dataset.value || '24k'; }
  function persist() {
    if (remote) {
      remote.save(items).then(ok => { if (!ok) setStatus('내 계정에 저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'); });
      return true;
    }
    if (!state.writable) { setStatus('이 브라우저에는 저장할 수 없어요. 사생활 보호 모드이거나 저장 공간이 가득 찼을 수 있어요.'); return false; }
    if (!GoldHoldings.save(items)) { state.writable = false; setStatus('이 브라우저에는 저장할 수 없어요. 사생활 보호 모드이거나 저장 공간이 가득 찼을 수 있어요.'); return false; }
    return true;
  }
  function syncManual() {
    const official = GoldHoldings.officialPrice(purity());
    manualBox.hidden = !priceReady || official !== null;
    if (official !== null) f.manualPriceDon.value = '';
  }
  function syncStepper() {
    const n = Number(f.quantity.value);
    form.querySelector('[data-step="-1"]').disabled = Number.isFinite(n) && n <= 1 && f.quantity.value !== '';
    form.querySelector('[data-step="1"]').disabled = Number.isFinite(n) && n >= 999;
  }
  function resetForm() {
    editingId = null;
    titleEl.textContent = '항목 추가';
    submitBtn.textContent = '보관함에 저장';
    cancelBtn.hidden = true;
    f.name.value = '';
    f.weight.value = '1';
    f.weightUnit.value = 'don';
    previousUnit = 'don';
    f.quantity.value = '1';
    f.manualPriceDon.value = '';
    if (f.acquiredYear) f.acquiredYear.value = '';
    f.purchasePrice.value = '';
    kind.group.set(null);
    purityGroup.set('24k');
    chips.group.set('1');
    setError('');
    syncManual();
    syncStepper();
  }
  function fillForm(item) {
    editingId = item.id;
    titleEl.textContent = '항목 수정';
    submitBtn.textContent = '수정 저장';
    cancelBtn.hidden = false;
    f.name.value = item.name;
    f.weight.value = String(item.weight);
    f.weightUnit.value = item.weightUnit;
    previousUnit = item.weightUnit;
    f.quantity.value = String(item.quantity);
    f.manualPriceDon.value = item.manualPriceDon ? String(item.manualPriceDon) : '';
    if (f.acquiredYear) f.acquiredYear.value = item.acquiredYear ? String(item.acquiredYear) : '';
    f.purchasePrice.value = item.purchasePrice ?? '';
    const match = [...kindGroup.querySelectorAll('[role=radio]')].find(btn => btn.dataset.label === item.name);
    kind.group.set(match ? match.dataset.value : null);
    purityGroup.set(item.purity);
    const don = item.weightUnit === 'don' ? Number(item.weight) : NaN;
    const chip = [...chips.items()].find(btn => Number(btn.dataset.value) === don);
    chips.group.set(chip ? chip.dataset.value : null);
    setError('');
    syncManual();
    syncStepper();
    form.scrollIntoView({block: 'start', behavior: 'smooth'});
    f.weight.focus();
  }
  const signMoney = n => (n >= 0 ? '+' : '−') + GoldHoldings.money(Math.abs(n));
  const signPct = n => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(1) + '%';
  const dot = d => { const [y, m, dd] = d.split('-').map(Number); return y + '.' + m + '.' + dd; };
  function renderPast(sum) {
    if (!pastCard) return;
    const last = GoldHistory.now();
    if (!items.length || !GoldPrice.current() || sum.priced === 0 || !last) { pastCard.hidden = true; return; }
    pastCard.hidden = false;
    // 1) 산 시기 대비(연도를 넣은 항목만)
    const box = pastCard.querySelector('[data-gain-box]');
    let thenSum = 0, nowSum = 0, n = 0; const years = new Set();
    items.forEach(item => {
      const row = GoldHoldings.valueOf(item);
      if (!item.acquiredYear || row.total === null) return;
      const c = GoldHistory.compare(row.total, GoldHistory.yearEnd(item.acquiredYear));
      if (!c) return;
      thenSum += c.thenValue; nowSum += c.nowValue; n++; years.add(item.acquiredYear);
    });
    if (n) {
      const gain = nowSum - thenSum, pct = (nowSum / thenSum - 1) * 100;
      let cagrText = '';
      if (years.size === 1) {
        const y = [...years][0], c = GoldHistory.compare(nowSum, GoldHistory.yearEnd(y));
        if (c && c.cagr !== null) cagrText = y + '년 말부터 약 ' + Math.round(c.years) + '년 동안 해마다 평균 ' + signPct(c.cagr) + '씩 ' + (c.cagr >= 0 ? '올랐어요.' : '내렸어요.');
      } else cagrText = '산 시기가 서로 달라 연평균 상승률은 항목별로 보여 드려요.';
      box.className = 'gain-box ' + (gain >= 0 ? 'up' : 'down');
      box.querySelector('[data-gain-title]').textContent = '산 시기 대비 (' + n + '개 항목)';
      box.querySelector('[data-gain-amount]').textContent = signMoney(gain) + ' (' + signPct(pct) + ')';
      box.querySelector('[data-gain-detail]').textContent = '그때 시세로 ' + GoldHoldings.money(thenSum) + ' → 지금 ' + GoldHoldings.money(nowSum);
      box.querySelector('[data-gain-cagr]').textContent = cagrText;
      box.hidden = false;
    } else box.hidden = true;
    pastCard.querySelector('[data-gain-hint]').hidden = n > 0;
    // 합계 그래프: 가장 이른 산 시기부터, 각 항목은 자기 산 해부터 더한다
    const totalBox = pastCard.querySelector('[data-total-graph]');
    totalBox.replaceChildren();
    const byKey = new Map(); let earliest = null;
    items.forEach(item => {
      const row = GoldHoldings.valueOf(item);
      if (!item.acquiredYear || row.total === null) return;
      GoldHistory.series(row.total, item.acquiredYear).forEach(pt => {
        const cur = byKey.get(pt.key) || {...pt, value: 0}; cur.value += pt.value; byKey.set(pt.key, cur);
      });
      earliest = earliest === null ? item.acquiredYear : Math.min(earliest, item.acquiredYear);
    });
    const tpts = [...byKey.values()].sort((x, y) => x.date < y.date ? -1 : 1);
    if (tpts.length >= 2) {
      const h = document.createElement('p'); h.className = 'result-label'; h.textContent = '저장한 금 합계 가격 변화 (' + earliest + '년 말~지금)';
      const cap = document.createElement('p'); cap.className = 'micro';
      cap.textContent = '산 시기를 넣은 ' + n + '개 항목 합계예요. 그래프는 가장 이른 산 해부터 시작하고, 각 항목은 자기 산 해 말부터 더해져요. 그래서 금이 더해진 해에는 계단처럼 오를 수 있어요. 상승률은 위 "산 시기 대비"를 보세요.';
      totalBox.append(h, goldValueChart(tpts, 130, true), cap);
      totalBox.hidden = false;
    } else totalBox.hidden = true;
    // 2) 기간별 비교: 총 평가액을 그때 시세로 환산
    const periods = [[3, '3개월 전'], [6, '6개월 전'], [12, '1년 전']].map(([m, label]) => [label, GoldHistory.monthsAgo(m), false]);
    const ly = Number(last.date.slice(0, 4));
    [3, 5, 10].forEach(k => { const y = ly - k, r = GoldHistory.yearEnd(y); periods.push([k + '년 전', r, true, y]); });
    const listEl = pastCard.querySelector('[data-past-list]');
    listEl.replaceChildren();
    periods.forEach(([label, then, annual, y]) => {
      const c = GoldHistory.compare(sum.total, then); if (!c) return;
      const li = document.createElement('li'); li.className = 'past-row';
      const when = document.createElement('span'); when.className = 'past-when';
      when.textContent = label + ' (' + (annual ? y + '년 말' : dot(then.date)) + ')';
      const thenEl = document.createElement('span'); thenEl.className = 'past-then numeric'; thenEl.textContent = '그때 시세로 ' + GoldHoldings.money(c.thenValue);
      const diff = document.createElement('span'); diff.className = 'past-diff numeric ' + (c.gain >= 0 ? 'up' : 'down');
      diff.textContent = '지금 ' + signMoney(c.gain) + ' (' + signPct(c.pct) + ')';
      li.append(when, thenEl, diff); listEl.append(li);
    });
    pastCard.querySelector('[data-past-now]').textContent = '지금 총 평가액 ' + GoldHoldings.money(sum.total) + ' 기준';
    pastCard.querySelector('[data-past-source]').textContent = '비교 시세: 1년 이내는 KRX 금시장 일별 종가(네이버 증권), 그 이전은 연말 기준 — 2014~2025년 KRX 12월 마지막 거래일 종가, 1990~2013년은 KRX 개설 전이라 세계은행 국제 금값(12월 평균, 달러)×원/달러 환율(미국 연준 FRED, 12월 평균)로 환산한 추정치예요. 지금 평가액(KB 팔 때 기준)에 그때와 지금(' + dot(last.date) + ' KRX 종가 ' + Math.round(last.price).toLocaleString('ko-KR') + '원/g)의 시세 변화율만 적용했어요. 은행 고시가·실제 거래가와 다를 수 있는 참고용이에요.';
  }
  function renderReturn(metrics, purchasePrice, currentValue, prefix = '') {
    const values = [['매입가', GoldHoldings.money(purchasePrice)]];
    if (currentValue !== null) {
      const profit = currentValue - purchasePrice;
      const sign = profit > 0 ? '+' : profit < 0 ? '−' : '';
      const direction = profit > 0 ? 'is-up' : profit < 0 ? 'is-down' : '';
      const rate = Math.abs(profit) / purchasePrice;
      const rateSign = Math.round(rate * 1000) === 0 ? '' : sign;
      values.push(['평가손익', sign + GoldHoldings.money(Math.abs(profit)), direction],
        ['수익률', rateSign + percent.format(rate), direction]);
    }
    metrics.replaceChildren(...values.map(([label, text, direction]) => {
      const pair = document.createElement('div');
      const term = document.createElement('dt'); term.textContent = prefix + label;
      const value = document.createElement('dd'); value.textContent = text;
      if (direction) value.classList.add(direction);
      pair.append(term, value);
      return pair;
    }));
  }
  function renderTotal() {
    const sum = GoldHoldings.summarize(items);
    const ready = !!GoldPrice.current();
    totalCard.classList.toggle('is-empty', !items.length);
    if (!items.length) {
      amountEl.textContent = '0원';
      summaryEl.textContent = '아직 저장한 금이 없어요.';
    } else if (!ready) {
      amountEl.textContent = priceReady ? '시세 없음' : '시세를 불러오는 중';
      summaryEl.textContent = priceReady ? '오늘의 금시세를 불러오지 못했어요. 기준가를 직접 입력하면 합계에 포함돼요.' : '오늘의 금시세를 아직 불러오지 못했어요. 불러와지면 평가액이 채워져요.';
    } else if (sum.priced === 0) {
      amountEl.textContent = '시세 없음';
      summaryEl.textContent = '총 중량 ' + GoldHoldings.fmt(sum.grams) + 'g(' + GoldHoldings.fmt(sum.grams / 3.75) + '돈) · 시세가 있는 항목이 없어 합계를 내지 않았어요.';
    } else {
      amountEl.textContent = GoldHoldings.money(sum.total);
      let text = '총 중량 ' + GoldHoldings.fmt(sum.grams) + 'g(' + GoldHoldings.fmt(sum.grams / 3.75) + '돈) · ' + sum.priced + '개 항목 합계';
      if (sum.missing) text += ' · 시세 없음 ' + sum.missing + '개는 합계에서 빼 두었어요';
      summaryEl.textContent = text;
    }
    if (ready) {
      const data = GoldPrice.current();
      const date = document.createElement('time');
      date.dateTime = data.date; date.textContent = GoldPrice.label();
      if (GoldPrice.stale()) date.className = 'stale';
      metaEl.replaceChildren('출처: ' + data.source + ' · ', date, ' · 팔 때 기준 · 참고용.');
    } else metaEl.textContent = priceReady ? '오늘의 금시세를 불러오지 못했어요. 기준가를 직접 입력하면 평가액을 볼 수 있어요.' : '시세 기준일과 출처는 오늘의 금시세를 불러온 뒤에 표시해요.';
    renderPast(sum);
    const {purchasePrice, currentValue, count, excluded} = sum.returns;
    const exclusion = excluded && (ready || priceReady) ? (count ? '' : '매입가 입력 항목 중 ') + '평가액 없음 ' + excluded + '건 제외' : '';
    returnSummary.hidden = !ready || (!count && !exclusion);
    returnBasis.textContent = [count ? '매입가 입력 ' + count + '건 기준' : '', exclusion].filter(Boolean).join(' · ');
    returnTotals.hidden = count === 0;
    if (count) renderReturn(returnTotals, purchasePrice, currentValue, '총 ');
    else returnTotals.replaceChildren();
    countEl.textContent = items.length + '개';
    empty.hidden = items.length > 0;
    clearBtn.hidden = !items.length;
    GoldDonut.render(items);
  }
  function renderList() {
    list.replaceChildren();
    items.forEach(item => {
      const row = GoldHoldings.valueOf(item);
      const article = document.createElement('article');
      article.className = 'holdings-row is-' + item.purity;
      const chip = document.createElement('span'); chip.className = 'holdings-chip'; chip.setAttribute('aria-hidden', 'true');
      article.dataset.id = item.id;
      const info = document.createElement('div');
      const name = document.createElement('p'); name.className = 'asset-name'; name.textContent = item.name || GoldHoldings.names[item.purity];
      const detail = document.createElement('p'); detail.className = 'asset-detail';
      const unitText = item.weightUnit === 'don' ? GoldHoldings.fmt(item.weight) + '돈(' + GoldHoldings.fmt(row.grams) + 'g)' : GoldHoldings.fmt(item.weight) + 'g(' + GoldHoldings.fmt(row.grams / 3.75) + '돈)';
      detail.textContent = GoldHoldings.names[item.purity] + ' · 개당 ' + unitText + ' × ' + item.quantity + '개' + (row.source === 'manual' ? ' · 직접 입력 기준가' : '');
      info.append(name, detail);
      const since = item.acquiredYear && row.total !== null ? GoldHistory.compare(row.total, GoldHistory.yearEnd(item.acquiredYear)) : null;
      if (item.acquiredYear) {
        const g = document.createElement('p'); g.className = 'asset-gain' + (since ? (since.gain >= 0 ? ' up' : ' down') : '');
        g.textContent = since
          ? item.acquiredYear + '년 말 시세로 ' + GoldHoldings.money(since.thenValue) + ' → ' + signMoney(since.gain) + ' (' + signPct(since.pct) + ')' + (since.cagr !== null ? ' · 연평균 ' + signPct(since.cagr) : '')
          : item.acquiredYear + '년에 산 금 · ' + (row.total === null ? '시세가 있어야 비교할 수 있어요' : '비교 시세를 불러오는 중');
        info.append(g);
      }
      const graph = document.createElement('div'); graph.className = 'holdings-graph';
      const pts = item.acquiredYear && row.total !== null ? GoldHistory.series(row.total, item.acquiredYear) : [];
      if (pts.length >= 2) {
        const det = document.createElement('details'); det.className = 'graph-details';
        if (openGraphs.has(item.id)) det.open = true;
        det.addEventListener('toggle', () => { if (det.open) openGraphs.add(item.id); else openGraphs.delete(item.id); });
        const sum = document.createElement('summary'); sum.textContent = item.acquiredYear + '년부터 가격 변화 그래프';
        det.append(sum, goldValueChart(pts, 100)); graph.append(det);
      } else if (!item.acquiredYear) {
        const hint = document.createElement('p'); hint.className = 'micro graph-hint'; hint.textContent = '산 시기를 넣으면 그래프가 나와요.'; graph.append(hint);
      }
      const value = document.createElement('p');
      value.className = 'asset-value numeric' + (row.total === null ? ' is-missing' : '');
      value.textContent = row.total !== null ? GoldHoldings.money(row.total) : (row.source === 'error' ? '계산할 수 없음' : '시세 없음');
      const actions = document.createElement('div'); actions.className = 'holdings-actions';
      const edit = document.createElement('button'); edit.type = 'button'; edit.dataset.edit = item.id; edit.textContent = '수정';
      const del = document.createElement('button'); del.type = 'button'; del.dataset.delete = item.id; del.textContent = '삭제';
      actions.append(edit, del);
      article.append(chip, info, value, graph);
      if (item.purchasePrice !== null) {
        const metrics = document.createElement('dl');
        metrics.className = 'holdings-return';
        renderReturn(metrics, item.purchasePrice, row.total);
        article.append(metrics);
      }
      article.append(actions);
      list.append(article);
    });
    renderTotal();
  }
  function readItem() {
    const weight = Number(f.weight.value), quantity = Number(f.quantity.value);
    const manual = Number(f.manualPriceDon.value);
    const typedPrice = f.purchasePrice.value.trim();
    const purchasePrice = /^\d{1,3}(,\d{3})+$/.test(typedPrice) ? typedPrice.replace(/,/g, '') : typedPrice;
    const draft = GoldHoldings.sanitize({
      id: editingId || GoldHoldings.uid(),
      name: f.name.value,
      purity: purity(),
      weight, weightUnit: f.weightUnit.value,
      quantity,
      manualPriceDon: f.manualPriceDon.value !== '' && Number.isFinite(manual) && manual > 0 ? manual : null,
      acquiredYear: f.acquiredYear && f.acquiredYear.value ? Number(f.acquiredYear.value) : null,
      purchasePrice
    });
    if (!draft) throw new Error('순도와 무게(0.001~37,500g), 수량(1~999개)을 확인해 주세요.');
    if (purchasePrice && draft.purchasePrice === null) {
      throw new Error('매입가는 1원부터 ' + GoldHoldings.money(GoldHoldings.MAX_PURCHASE_PRICE) + '까지 숫자만 입력해 주세요.');
    }
    if (GoldHoldings.officialPrice(draft.purity) !== null) draft.manualPriceDon = null;
    return draft;
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    setError('');
    let draft;
    try { draft = readItem(); } catch (error) { setError(error.message); return; }
    if (!editingId && items.length >= GoldHoldings.MAX) { setError('보관함은 최대 ' + GoldHoldings.MAX + '개까지 저장할 수 있어요.'); return; }
    if (editingId) {
      const index = items.findIndex(item => item.id === editingId);
      if (index < 0) { setError('수정할 항목을 찾지 못했어요. 다시 선택해 주세요.'); return; }
      items[index] = draft;
    } else items = items.concat(draft);
    if (!persist()) return;
    setStatus(editingId ? '수정한 항목을 ' + where() + '에 저장했어요.' : where() + ' 보관함에 저장했어요.');
    resetForm();
    renderList();
  });
  list.addEventListener('click', event => {
    const editId = event.target.closest('[data-edit]')?.dataset.edit;
    const deleteId = event.target.closest('[data-delete]')?.dataset.delete;
    if (editId) {
      const item = items.find(row => row.id === editId);
      if (item) fillForm(item);
      return;
    }
    if (!deleteId) return;
    if (!confirm('이 항목을 삭제할까요? ' + where() + '에서만 지워져요.')) return;
    items = items.filter(item => item.id !== deleteId);
    if (editingId === deleteId) resetForm();
    if (!persist()) return;
    setStatus('항목을 삭제했어요.');
    renderList();
  });
  clearBtn.addEventListener('click', () => {
    if (!items.length || !confirm('보관함에 저장한 모든 항목을 삭제할까요? ' + where() + '에서만 지워져요.')) return;
    items = [];
    if (!persist()) return;
    setStatus('보관함을 모두 비웠어요.');
    resetForm();
    renderList();
  });
  const kind = {group: GoldUI.choice(kindGroup, (_value, button) => { if (button) f.name.value = button.dataset.label || ''; })};
  const purityGroup = GoldUI.choice(form.querySelector('[data-group=purity]'), () => { syncManual(); });
  const chipsEl = form.querySelector('[data-group=chips]');
  const chips = {items: () => chipsEl.querySelectorAll('[role=radio]'), group: GoldUI.choice(chipsEl, value => { f.weightUnit.value = 'don'; previousUnit = 'don'; f.weight.value = value; })};
  [form.querySelector('[data-step="-1"]'), form.querySelector('[data-step="1"]')].forEach(button => button.addEventListener('click', () => {
    const n = Number(f.quantity.value), base = Number.isInteger(n) && n >= 1 ? Math.min(n, 999) : 1;
    f.quantity.value = f.quantity.value === '' ? 1 : String(Math.min(999, Math.max(1, base + Number(button.dataset.step))));
    syncStepper();
  }));
  f.quantity.addEventListener('input', syncStepper);
  f.weight.addEventListener('input', () => {
    const don = f.weightUnit.value === 'don' ? Number(f.weight.value) : NaN;
    const chip = f.weight.value !== '' ? [...chips.items()].find(item => Number(item.dataset.value) === don) : null;
    chips.group.set(chip ? chip.dataset.value : null);
  });
  f.weightUnit.addEventListener('change', () => {
    const value = Number(f.weight.value);
    if (f.weight.value !== '' && Number.isFinite(value)) f.weight.value = String(Number((Gold.toGrams(value, previousUnit) / (f.weightUnit.value === 'don' ? 3.75 : 1)).toPrecision(14)));
    previousUnit = f.weightUnit.value;
    const don = f.weightUnit.value === 'don' ? Number(f.weight.value) : NaN;
    const chip = f.weight.value !== '' ? [...chips.items()].find(item => Number(item.dataset.value) === don) : null;
    chips.group.set(chip ? chip.dataset.value : null);
  });
  f.name.addEventListener('input', () => {
    const match = [...kindGroup.querySelectorAll('[role=radio]')].find(btn => btn.dataset.label === f.name.value.trim());
    kind.group.set(match ? match.dataset.value : null);
  });
  cancelBtn.addEventListener('click', () => { resetForm(); setStatus('수정을 취소했어요.'); });
  window.addEventListener('storage', event => {
    if (remote || event.key !== GoldHoldings.KEY) return;
    state = GoldHoldings.load();
    items = state.items;
    renderList();
  });
  if (!state.writable) setStatus('이 브라우저에는 저장할 수 없어요. 사생활 보호 모드이거나 저장 공간이 가득 찼을 수 있어요.');
  else if (state.recovered) {
    setStatus('저장된 일부 항목을 읽지 못해 복구했어요. 목록을 한 번 확인해 주세요.');
    persist();
  }
  window.GoldHoldingsView = {
    attach(adapter, serverItems) { remote = adapter; items = serverItems.map(GoldHoldings.sanitize).filter(Boolean); resetForm(); setStatus(''); renderList(); },
    detach() { remote = null; state = GoldHoldings.load(); items = state.items; resetForm(); setStatus(''); renderList(); },
    isRemote: () => !!remote
  };
  syncManual();
  syncStepper();
  renderList();
  document.dispatchEvent(new Event('gold-holdings-view-ready'));
  GoldPrice.ready.then(() => { priceReady = true; syncManual(); renderList(); });
  GoldHistory.ready().then(() => { renderList(); });
});
