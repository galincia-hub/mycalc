// 방문과 계산기 이용을 공용 카운터 설정으로 기록한다.
(function(){
  var B=/bot|crawler|spider|crawling|googlebot|bingbot|yandexbot|baiduspider|slurp|duckduckbot|facebookexternalhit|ia_archiver|msnbot|scrapy|applebot|semrushbot|ahrefsbot|petalbot|bytespider/i;
  if (B.test(navigator.userAgent) || navigator.webdriver) return;
  var legacyRef = document.currentScript?.dataset.legacyRef === "1";
  var p=location.pathname;
  var s=(p.replace(/^\//,'')||'').split('/')[0]||'main';
  var r=document.referrer,t='direct';
  if(r){try{var h=new URL(r).hostname;
    if(h===location.hostname)t=legacyRef?'other':'internal';
    else if(/google\.(com|co\.kr)$/.test(h))t='google';
    else if(/search\.naver\.com/.test(h))t='naver';
    else if(/search\.daum\.net/.test(h))t='daum';
    else if(/bing\.com/.test(h))t='bing';
    else if(/(^|\.)t\.co$|twitter\.com|x\.com/.test(h))t='twitter';
    else if(/facebook\.com/.test(h))t='facebook';
    else if(/instagram\.com/.test(h))t='instagram';
    else if(/youtube\.com/.test(h))t='youtube';
    else if(/perplexity\.ai/.test(h))t='perplexity';
    else if(/chatgpt\.com|chat\.openai\.com/.test(h))t='chatgpt';
    else t='other';
  }catch(e){t='other';}}

  const query = new URLSearchParams(location.search);
  const testMode = query.get('mctest') === '1';
  const page = (p.replace(/index\.html$/, '').replace(/\/+$/, '') || '') + '/';
  const testPath = '/' + (s === 'main' ? '' : s + '/') + '_test/';
  const context = {hostname: location.hostname, subdomain: s, ref_type: t};
  try {
    context.visit_kind = localStorage.getItem('mc_seen') === '1' ? 'return' : 'new';
    localStorage.setItem('mc_seen', '1');
  } catch (_) {
    delete context.visit_kind;
  }

  const config = fetch('/counter.html', {credentials: 'omit'})
    .then(response => response.ok ? response.text() : '')
    .then(text => ({
      url: (text.match(/var S='(https:\/\/[a-z0-9.-]+\.supabase\.co)'/) || [])[1],
      token: (text.match(/var K='([\w.-]+)'/) || [])[1]
    }))
    .catch(() => ({}));

  async function post(row, attempts) {
    const {url, token} = await config;
    if (!url || !token) return false;
    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        const response = await fetch(url + '/rest/v1/mycalc_page_views', {
          method: 'POST',
          headers: {'Content-Type': 'application/json', apikey: token, Authorization: 'Bearer ' + token, Prefer: 'return=minimal'},
          body: JSON.stringify(row),
          keepalive: true
        });
        if (response.ok) return true;
        if (response.status !== 429 && response.status < 500) return false;
      } catch (_) {}
      if (attempt + 1 < attempts) await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
    }
    return false;
  }

  const view = {
    ...context, page_path: testMode ? testPath + 'page_view' : p,
    page_title: document.title, referrer: r, user_agent: navigator.userAgent
  };
  const utmKey = testMode ? 'mc_test_utm_page' : 'mc_utm_page';
  let attributed = false;
  try {
    attributed = performance.getEntriesByType('navigation')[0]?.type === 'reload'
      && sessionStorage.getItem(utmKey) === p;
  } catch (_) {}
  if (!attributed) {
    for (const field of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
      const value = query.get(field)?.trim().slice(0, 100);
      if (value && /^[A-Za-z0-9가-힣._~:+%/ -]+$/u.test(value)) view[field] = value;
    }
  }
  post(view, 1).then(ok => {
    if (ok && Object.keys(view).some(field => field.startsWith('utm_'))) {
      try { sessionStorage.setItem(utmKey, p); } catch (_) {}
    }
  });

  const pending = new Set();
  const confirmed = new Set();
  function record(name) {
    const key = 'mc_event:' + (testMode ? 'test:' : '') + page + ':' + name;
    if (pending.has(key) || confirmed.has(key)) return;
    try { if (sessionStorage.getItem(key)) return; } catch (_) {}
    pending.add(key);
    post({
      ...context, page_path: (testMode ? testPath : page + '_event/') + name,
      page_title: name, referrer: '', user_agent: ''
    }, 3).then(ok => {
      pending.delete(key);
      if (!ok) return;
      confirmed.add(key);
      try { sessionStorage.setItem(key, '1'); } catch (_) {}
    });
  }

  // 입력 즉시 결과를 갱신하는 페이지에서만 입력 이벤트를 계산으로 센다.
  const livePages = new Set([
    '/life/alcohol/', '/life/bmi/', '/life/customs/', '/life/quit-smoking/',
    '/money/average-down/', '/money/compound/', '/money/dividend/', '/money/loan/',
    '/money/pension/', '/money/retirement-fund/', '/parent/education-support/',
    '/parent/ovulation/', '/parent/parental-leave/', '/parent/vaccine/',
    '/realestate/eviction/', '/realestate/fee/', '/realestate/jeonwolse/', '/realestate/loan-limit/',
    '/realestate/maintenance/', '/realestate/pyeong/', '/realestate/rental-yield/',
    '/student/naesin-hwan/', '/student/suneung/', '/student/suneung-min/', '/student/susi-6/',
    '/tax/capital-gains/', '/tax/capital-gains/stock.html/', '/tax/day-laborer/',
    '/tax/earned-income/', '/tax/earned-income/simple-tax-table.html/', '/tax/freelancer/',
    '/tax/general-income/', '/tax/general-income/tax-rate.html/', '/tax/inheritance/',
    '/tax/inheritance/gift.html/', '/tax/property/', '/tax/property/acquisition.html/',
    '/tax/property/comprehensive.html/', '/tax/property/holding.html/', '/tax/property/transfer.html/',
    '/tax/retirement-income/', '/tax/vat/', '/tax/yearend/', '/tools/qr-code/',
    '/work/annual-leave/', '/work/annual-salary/', '/work/annual-salary-table/', '/work/insurance/',
    '/work/minimum-wage/', '/work/overtime/', '/work/overtime-pay/', '/work/unemployment-benefit/',
    '/work/weekly-holiday-pay/'
  ]);
  const runClicks = {
    '/realestate/eviction/': '[onclick^="setArea("]',
    '/realestate/maintenance/': '[onclick^="setArea("]',
    '/realestate/pyeong/': '[onclick^="setArea("]',
    '/student/gpa/': '#targetBtn',
    '/student/naesin-hwan/': '#btnSample',
    '/student/suneung-min/': '#presetGrid [tabindex], #addCustom',
    '/student/susi-confirm/': '#btnDoConfirm',
    '/tax/day-laborer/': '[onclick^="setWage("]',
    '/tax/earned-income/simple-tax-table.html/': '[onclick^="setRate("]',
    '/tax/freelancer/': '[onclick^="setAmt("], [onclick^="applyMonthSum("]',
    '/tax/vat/': '[onclick^="setT1("], [onclick^="setT2("]',
    '/tax/yearend/': '[onclick^="setSalary("]',
    '/tools/color-picker/': 'canvas',
    '/tools/pdf-merge/': '#mergeBtn',
    '/tools/pdf-split/': '#splitBtn',
    '/tools/watermark/': '#applyBtn'
  };
  const runInputs = {
    '/student/suneung-min/': '#gKorean, #gMath, #gEnglish, #gExp1, #gExp2, #gHistory, #mustMath, #mustExplore, #engCap, #engCapOn, [name="expMode"], [name="avgRound"], #presetGrid select',
    '/student/susi-6/': '#slotList input, #slotList select',
    '/tools/color-picker/': 'input[type="file"]',
    '/tools/image-resize/': 'input[type="file"], #targetWidth, #targetHeight, #percentInput, #percentRange, #presetSelect, #qualityInput, #qualityRange, [name="format"]',
    '/tools/signature/': '#textName, #stampName'
  };
  const calculator = livePages.has(page) || page in runClicks || page in runInputs || [
    '/student/naesin/', '/student/military/', '/tax/general-income/penalty-calc.html/',
    '/work/hourly-wage/', '/work/severance/'
  ].includes(page);
  const excluded = 'header, footer, nav, aside, [role="navigation"], .site-header, .site-footer, .breadcrumb, .adsbygoogle';
  const toggles = '[role="tab"], [data-bs-toggle], .nav-link, .mode-tab, .tab-btn, .accordion-button';
  const buttons = 'button, .btn, [onclick], input[type="submit"]';
  const runWords = /계산|결과|확인|산출|조회|변환|환산|시작|분석|추첨|돌리기|뽑기|calculate|calcRun/i;
  const noRun = /초기화|다시|리셋|복사|공유|탭|다운로드|펼치|접기|저장|예시|reset|copy|share|switch|toggle/i;
  const ctaStyle = '.btn, .cta-btn, .cta-button, .cta-feature, .new-service-btn, .new-service-btn-sub, [data-cta]';
  const related = '.cta-box, .cta-card, .related, .related-links, .related-calcs, .related-tools, .calc-card, .dash-card';
  function runButton(el) {
    if (!el || el.matches(toggles + ', a[href], :disabled')) return false;
    const label = [el.textContent, el.value, el.getAttribute('aria-label'), el.getAttribute('onclick')].join(' ');
    return runWords.test(label) && !noRun.test(label);
  }

  function isCTA(el) {
    if (!el || el.matches(toggles + ', [download], :disabled')) return false;
    const href = el.getAttribute('href');
    if (!href) return el.matches('[data-cta]') || (el.matches(ctaStyle) &&
      /상담|제휴|신청하러/.test(el.textContent) && /location|window\.open/.test(el.getAttribute('onclick') || ''));
    if (href.startsWith('#')) return false;
    let target;
    try { target = new URL(href, location.href); } catch (_) { return false; }
    if (!/^https?:$/.test(target.protocol)) return false;
    if (target.origin === location.origin || /^(?:www\.)?mycalc\.co\.kr$/.test(target.hostname)) {
      const targetPage = target.pathname.replace(/index\.html$/, '').replace(/\/*$/, '/');
      return targetPage !== page && /^\/(?:tax|work|tools|realestate|money|student|parent|life|gold|blog)\//.test(targetPage);
    }
    return el.matches(ctaStyle) || !!el.closest(related);
  }

  document.addEventListener('click', event => {
    const el = event.target;
    if (!event.isTrusted || !(el instanceof Element) || el.closest(excluded)) return;
    const candidate = el.closest(buttons);
    if (calculator && ((runClicks[page] && el.closest(runClicks[page])) || runButton(candidate))) {
      record('calc_run');
    } else if (isCTA(el.closest('a[href], button, [data-cta]'))) {
      record('cta_click');
    }
  }, true);

  document.addEventListener('submit', event => {
    if (!event.isTrusted || !calculator || event.target.closest(excluded)) return;
    if (runButton(event.submitter || event.target.querySelector('[type="submit"]'))) record('calc_run');
  }, true);

  function trackInput(event) {
    const el = event.target;
    if (!event.isTrusted || !el.matches('input, select, textarea') || el.closest(excluded)) return;
    const selectors = runInputs[page];
    if (selectors ? !el.matches(selectors) : !livePages.has(page)) return;
    if (/^(hidden|button|submit|reset|search)$/.test(el.type) || !el.value.trim()) return;
    if (el.type === 'file' && !el.files.length) return;
    record('calc_run');
  }
  document.addEventListener('input', trackInput, true);
  document.addEventListener('change', trackInput, true);

  // 캔버스 그리기와 드롭은 폼 변경 이벤트를 발생시키지 않는다.
  if (page === '/tools/signature/') {
    document.addEventListener('pointerup', event => {
      if (event.isTrusted && event.target.matches('#drawCanvas')) record('calc_run');
    }, true);
  }
  if (page === '/tools/image-resize/' || page === '/tools/color-picker/') {
    document.addEventListener('drop', event => {
      if (event.isTrusted && event.target.closest('#dropZone') && event.dataTransfer.files.length) record('calc_run');
    }, true);
  }
})();
