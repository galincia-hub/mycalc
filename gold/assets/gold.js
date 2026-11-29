'use strict';
const GOLD_CONFIG = Object.freeze({ priceMode: 'MANUAL', emailEnabled: false });
// 가격은 승인된 출처와 시각이 검증된 경우에만 공개한다.
const GoldPrice = (() => {
  let data = null;
  const purities = ['24k', '18k', '14k'];
  function validate(value, now = Date.now()) {
    if (!value || value.status !== 'fresh' || value.rights_status !== 'approved' ||
        typeof value.provider !== 'string' || !value.provider.trim() ||
        typeof value.conditions !== 'string' || !value.conditions.trim() || value.unit !== 'KRW/don') return false;
    try { if (new URL(value.source_url).protocol !== 'https:') return false; } catch (_) { return false; }
    const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?\+09:00$/;
    if (!timestamp.test(value.as_of_kst) || !timestamp.test(value.collected_at_kst)) return false;
    const asOf = Date.parse(value.as_of_kst), collected = Date.parse(value.collected_at_kst);
    if (!Number.isFinite(asOf) || !Number.isFinite(collected) || asOf > now || collected > now || collected < asOf || now - asOf > 48 * 3600000 || now - collected > 48 * 3600000) return false;
    if (!Array.isArray(value.items)) return false;
    const keys = new Set();
    for (const item of value.items) {
      const key = item.purity + ':' + item.direction;
      if (!purities.includes(item.purity) || !['sell', 'buy'].includes(item.direction) || keys.has(key) || !Number.isSafeInteger(item.price_krw_per_don) || item.price_krw_per_don <= 0) return false;
      keys.add(key);
    }
    return ['24k:sell', '24k:buy', '18k:sell', '14k:sell'].every(key => keys.has(key));
  }
  const ready = fetch('/gold/data/price.json', {credentials: 'omit'}).then(r => r.ok ? r.json() : null).then(value => { if (validate(value)) data = value; }).catch(() => {});
  function get(purity, direction) { return data?.items.find(item => item.purity === purity && item.direction === direction)?.price_krw_per_don ?? null; }
  function read(purity) { try { const n = Number(sessionStorage.getItem('gold:price:' + purity)); return Number.isFinite(n) && n > 0 ? n : null; } catch (_) { return null; } }
  function save(purity, price) { if (!purities.includes(purity)) return; try { if (Number.isFinite(price) && price > 0) sessionStorage.setItem('gold:price:' + purity, String(price)); else sessionStorage.removeItem('gold:price:' + purity); } catch (_) {} }
  return {ready, validate, get, read, save, current: () => data};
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
    function calculate() {
      const buy = Number(comparison.elements.buy.value), sell = Number(comparison.elements.sell.value), difference = Math.round(buy - sell);
      if (!Number.isFinite(buy) || !Number.isFinite(sell) || buy <= 0 || sell <= 0 || !Number.isSafeInteger(difference) || !Number.isSafeInteger(Math.round(buy)) || !Number.isSafeInteger(Math.round(sell))) { result.className = 'error'; result.textContent = '같은 기준의 유효한 두 가격을 입력해 주세요.'; return; }
      const purity = comparison.elements.purity.selectedOptions[0].textContent;
      result.className = 'result'; result.textContent = purity + ' · 1' + comparison.elements.unit.value + ' 기준 살 때 − 팔 때: ' + difference.toLocaleString('ko-KR') + '원 · 차이율 ' + ((buy - sell) / buy * 100).toLocaleString('ko-KR', {maximumFractionDigits: 2}) + '% (살 때 가격 기준). 세금과 공임 등 거래 조건에 따라 달라요.'; Gold.emit('result_view', 'buy-sell');
    }
    function applyQuote() {
      const data = GoldPrice.current();
      if (!data || comparison.elements.purity.value !== '24k') return;
      comparison.elements.buy.value = GoldPrice.get('24k', 'buy'); comparison.elements.sell.value = GoldPrice.get('24k', 'sell'); comparison.elements.unit.value = '돈';
      note.textContent = data.provider + ' · ' + data.as_of_kst.replace('T', ' ') + ' · ' + data.conditions + ' (같은 고시, 1돈)'; calculate();
    }
    comparison.addEventListener('input', () => { edited = true; result.textContent = ''; note.textContent = '같은 순도·중량과 출처·시각 및 거래 조건을 확인해 주세요.'; });
    comparison.elements.purity.addEventListener('change', () => { comparison.elements.buy.value = ''; comparison.elements.sell.value = ''; result.textContent = ''; if (comparison.elements.purity.value === '24k') applyQuote(); });
    comparison.elements.unit.addEventListener('change', () => { comparison.elements.buy.value = ''; comparison.elements.sell.value = ''; result.textContent = ''; });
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
    let purity = '24k', direction = 'sell';
    const names = {'24k': '순금 24K', '18k': '18K', '14k': '14K'};
    const restore = () => { input.value = GoldPrice.read(purity) ?? ''; };
    function highlight() {
      card.querySelectorAll('[data-quote-key]').forEach(quote => quote.classList.toggle('selected', quote.dataset.quoteKey === purity + ':' + direction));
      const line = card.querySelector('[data-market-selected]');
      if (!line || !GoldPrice.current()) return;
      const price = GoldPrice.get(purity, direction);
      line.textContent = price === null ? names[purity] + ' 살 때는 제품과 공임에 따라 견적이 달라요.' : names[purity] + ' ' + (direction === 'sell' ? '팔 때' : '살 때') + ' 1돈 ' + price.toLocaleString('ko-KR') + '원';
    }
    GoldUI.choice(card.querySelector('[data-switch=purity]'), value => { purity = value; restore(); highlight(); });
    const directionGroup = card.querySelector('[data-switch=direction]');
    if (directionGroup) GoldUI.choice(directionGroup, value => { direction = value; highlight(); });
    input.addEventListener('input', () => GoldPrice.save(purity, Number(input.value)));
    restore();
    GoldPrice.ready.then(() => {
      const data = GoldPrice.current();
      if (!data) return;
      card.querySelector('[data-market-pending]').hidden = true;
      card.querySelector('[data-market-fresh]').hidden = false;
      card.querySelector('[data-market-status]').textContent = '고시 확인';
      const quotes = card.querySelector('[data-quotes]');
      [['24k','sell','순금 팔 때'],['24k','buy','순금 살 때'],['18k','sell','18K 팔 때'],['14k','sell','14K 팔 때']].forEach(([p,d,label]) => {
        const quote = document.createElement('div'); quote.className = 'quote'; quote.dataset.quoteKey = p + ':' + d;
        const name = document.createElement('span'); name.textContent = label + ' · 1돈';
        const amount = document.createElement('b'); amount.textContent = GoldPrice.get(p,d).toLocaleString('ko-KR') + '원';
        quote.append(name, amount); quotes.append(quote);
      });
      highlight();
      const source = card.querySelector('[data-market-source]');
      const kstDay = new Date().toLocaleDateString('en-US', {timeZone:'Asia/Seoul', weekday:'short'});
      source.textContent = '고시: ' + data.as_of_kst.replace('T',' ').replace('+09:00',' KST') + ' · ' + data.provider + ' · ' + data.conditions + (['Sat','Sun'].includes(kstDay) ? ' · 주말에는 마지막 고시를 확인해 주세요.' : '');
      const link = document.createElement('a'); link.href = data.source_url; link.rel = 'noopener noreferrer'; link.textContent = '출처 확인 →'; source.append(' ',link);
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
    setNote(prefix + (!useQuote && saved !== null ? names[purity] + ' 기준가를 이 브라우저 탭에서 입력한 값으로 적용했어요. 바꾸면 다른 화면에도 적용돼요.' : quoted !== null ? '승인된 ' + names[purity] + ' 팔 때 시세를 자동으로 넣었어요. 직접 고칠 수 있어요.' : names[purity] + ' 기준가를 한 번만 입력해 주세요. 다른 화면에서도 이 탭에서는 다시 묻지 않아요.'));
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
