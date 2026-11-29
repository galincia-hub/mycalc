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
    cta.addEventListener('click', () => { Gold.once('portfolio_cta_click', 'interest'); cta.textContent = '관심을 표시했어요'; });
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
    const result = document.querySelector('[data-comparison-result]');
    comparison.addEventListener('input', () => { result.textContent = ''; });
    comparison.addEventListener('submit', event => {
      event.preventDefault();
      const buy = Number(comparison.elements.buy.value), sell = Number(comparison.elements.sell.value), difference = Math.round(buy - sell);
      if (!comparison.elements.conditions.value || !Number.isFinite(buy) || !Number.isFinite(sell) || buy <= 0 || sell <= 0 || !Number.isSafeInteger(difference) || !Number.isSafeInteger(Math.round(buy)) || !Number.isSafeInteger(Math.round(sell))) { result.className = 'error'; result.textContent = '같은 조건을 확인하고 유효한 기준가를 입력해 주세요.'; return; }
      result.className = 'result'; result.textContent = '살 때 − 팔 때 차액: ' + difference.toLocaleString('ko-KR') + '원/' + comparison.elements.unit.value; Gold.emit('result_view', 'buy-sell');
    });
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
   - 전송 값: page_path(쿼리·해시 제외), 제목, 'gold', 허용 분류값(ref_type). referrer 전체·user agent·입력값은 전송하지 않는다.
   - 접속 정보(주소·키)는 새 파일에 복제하지 않고 기존 counter.html 에서 실행 시 읽는다.
   - 관심 이벤트는 새 테이블·컬럼 없이 같은 행 형식으로 저장한다: page_path=/gold/_event/<이벤트명>, page_title=<이벤트명>.
     저장 대상은 '이 기능에 관심 있어요'(component_id=interest)의 portfolio_cta_view/click 뿐이며 안내 페이지 이동 링크(navigation)는 저장하지 않는다.
   - 이메일/waitlist 이벤트는 없다. */
(() => {
  if (GOLD_CONFIG.emailEnabled) return;
  const BOT = /bot|crawler|spider|crawling|googlebot|bingbot|yandexbot|baiduspider|slurp|duckduckbot|facebookexternalhit|ia_archiver|msnbot|scrapy|applebot|semrushbot|ahrefsbot|petalbot|bytespider/i;
  if (BOT.test(navigator.userAgent) || navigator.webdriver) return;
  const path = location.pathname.replace(/index\.html$/, '');
  if (!/^\/gold\/(?:[a-z0-9-]+\/)?$/.test(path)) return;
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
  function send(statPath, title, dedupKey) {
    try { if (sessionStorage.getItem(dedupKey)) return; sessionStorage.setItem(dedupKey, '1'); } catch (_) { return; }
    getConfig().then(c => {
      if (!c.url || !c.token) return;
      return fetch(c.url + '/rest/v1/mycalc_page_views', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', apikey: c.token, Authorization: 'Bearer ' + c.token, Prefer: 'return=minimal'},
        body: JSON.stringify({page_path: statPath, page_title: title, subdomain: 'gold', referrer: '', ref_type: type, user_agent: ''})
      });
    }).catch(() => {});
  }
  send(path, document.title, 'gold:stat:' + path);
  document.addEventListener('gold:analytics', e => {
    const d = e.detail || {};
    if ((d.event !== 'portfolio_cta_view' && d.event !== 'portfolio_cta_click') || d.component_id !== 'interest') return;
    send('/gold/_event/' + d.event, d.event, 'gold:stat:event:' + d.event);
  });
})();

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-market]').forEach(card => {
    const purity = card.querySelector('[data-manual-purity]'), input = card.querySelector('[data-manual-price]');
    const restore = () => { input.value = GoldPrice.read(purity.value) ?? ''; };
    purity.addEventListener('change', restore);
    input.addEventListener('input', () => GoldPrice.save(purity.value, Number(input.value)));
    restore();
    GoldPrice.ready.then(() => {
      const data = GoldPrice.current();
      if (!data) return;
      card.querySelector('[data-market-pending]').hidden = true;
      card.querySelector('[data-market-fresh]').hidden = false;
      card.querySelector('[data-market-status]').textContent = '고시 확인';
      const quotes = card.querySelector('[data-quotes]');
      [['24k','sell','순금 팔 때'],['24k','buy','순금 살 때'],['18k','sell','18K 팔 때'],['14k','sell','14K 팔 때']].forEach(([p,d,label]) => {
        const quote = document.createElement('div'); quote.className = 'quote';
        const name = document.createElement('span'); name.textContent = label + ' · 1돈';
        const amount = document.createElement('b'); amount.textContent = GoldPrice.get(p,d).toLocaleString('ko-KR') + '원';
        quote.append(name, amount); quotes.append(quote);
      });
      const source = card.querySelector('[data-market-source]');
      const kstDay = new Date().toLocaleDateString('en-US', {timeZone:'Asia/Seoul', weekday:'short'});
      source.textContent = '고시: ' + data.as_of_kst.replace('T',' ').replace('+09:00',' KST') + ' · ' + data.provider + ' · ' + data.conditions + (['Sat','Sun'].includes(kstDay) ? ' · 주말에는 마지막 고시를 확인해 주세요.' : '');
      const link = document.createElement('a'); link.href = data.source_url; link.rel = 'noopener noreferrer'; link.textContent = '출처 확인 →'; source.append(' ',link);
    });
  });
});
