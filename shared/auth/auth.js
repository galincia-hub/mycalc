/* 마이캘크 공통 회원 모듈 (/shared/auth/auth.js)
   서비스별 설정: MyCalcAuth.init({serviceName, redirectTo, table})
   - supabase-js(CDN, 버전 고정 + 무결성 검사)를 필요할 때만 불러온다.
   - 브라우저에는 공개용(anon) 키만 둔다. 실제 보호는 DB 행 단위 보안(RLS)이 맡는다.
   - 가입(이메일+비밀번호, 확인 메일), 로그인, 로그아웃, 비밀번호 재설정 요청/새 비밀번호, 구글 로그인. */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://wblffwhxaqxtqjccmwig.supabase.co';
  var ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndibGZmd2h4YXF4dHFqY2Ntd2lnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc4OTQzMDcsImV4cCI6MjA5MzQ3MDMwN30.9uGXG1zw3bF5ojMcfQnPr8zsirn3WejIjK60XOZfAcg';
  var SDK_SRC = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';
  var SDK_SRI = 'sha384-A97u3Qnt9GZHURO9YJZRe7VQgGUeFzcv6I1oIGnUTxQrCxnpQMwR0/G8F2zt9abZ';
  var RESET_PATH = '/shared/auth/reset/';
  var sdkPromise = null, clientPromise = null, settingsPromise = null;
  // 방금 로그인했는지: 확인 메일·구글 로그인으로 돌아온 주소(access_token) 또는 이 화면에서 로그인 성공.
  // 새로고침으로 이어진 로그인 상태와 구분해 "첫 로그인" 처리를 한 번만 하게 한다.
  var freshLogin = /access_token=/.test(location.hash) && !/type=recovery/.test(location.hash);

  function loadSdk() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve(window.supabase);
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = SDK_SRC; s.integrity = SDK_SRI; s.crossOrigin = 'anonymous'; s.async = true;
      s.onload = function () { window.supabase && window.supabase.createClient ? resolve(window.supabase) : reject(new Error('sdk')); };
      s.onerror = function () { sdkPromise = null; reject(new Error('sdk')); };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }

  function settings() {
    if (!settingsPromise) settingsPromise = fetch(SUPABASE_URL + '/auth/v1/settings', {headers: {apikey: ANON_KEY}})
      .then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
    return settingsPromise;
  }

  var MESSAGES = [
    [/invalid login credentials/i, '이메일 또는 비밀번호가 맞지 않아요.'],
    [/email not confirmed/i, '이메일 확인이 아직 안 됐어요. 받은 메일의 확인 링크를 눌러 주세요.'],
    [/user already registered|already been registered/i, '이미 가입한 이메일이에요. 로그인해 주세요.'],
    [/password should be at least|weak password/i, '비밀번호는 8자 이상으로 정해 주세요.'],
    [/rate limit|too many|security purposes/i, '요청이 많아 잠시 막혔어요. 잠시 뒤에 다시 시도해 주세요.'],
    [/email address .* (is )?invalid|not authorized|unable to validate email/i, '이 이메일로는 지금 메일을 보낼 수 없어요. 주소를 확인하거나 잠시 뒤에 다시 시도해 주세요.'],
    [/same.*password|different from the old/i, '이전과 다른 비밀번호를 넣어 주세요.'],
    [/provider is not enabled|unsupported provider/i, '구글 로그인은 준비 중이에요.']
  ];
  function message(error) {
    var text = (error && (error.message || error.error_description)) || '';
    for (var i = 0; i < MESSAGES.length; i++) if (MESSAGES[i][0].test(text)) return MESSAGES[i][1];
    if (/failed to fetch|network/i.test(text)) return '인터넷 연결을 확인해 주세요.';
    return '잠시 문제가 생겼어요. 다시 시도해 주세요.';
  }

  function init(config) {
    config = config || {};
    var redirectTo = config.redirectTo || (location.origin + location.pathname);
    if (!clientPromise) clientPromise = loadSdk().then(function (sdk) {
      return sdk.createClient(SUPABASE_URL, ANON_KEY, {
        auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'mycalc-auth'}
      });
    });
    return clientPromise.then(function (client) {
      function wrap(p) { return p.then(function (res) { if (res.error) throw Object.assign(new Error(message(res.error)), {raw: res.error}); return res.data; }); }
      return {
        client: client,
        serviceName: config.serviceName || '마이캘크',
        table: config.table || null,
        message: message,
        session: function () { return client.auth.getSession().then(function (r) { return r.data.session; }); },
        onChange: function (cb) { return client.auth.onAuthStateChange(function (event, session) { cb(event, session); }); },
        signUp: function (email, password) {
          return wrap(client.auth.signUp({email: email, password: password, options: {emailRedirectTo: redirectTo}}));
        },
        signIn: function (email, password) { freshLogin = true; return wrap(client.auth.signInWithPassword({email: email, password: password})).catch(function (e) { freshLogin = false; throw e; }); },
        consumeFreshLogin: function () { var f = freshLogin; freshLogin = false; return f; },
        signOut: function () { return wrap(client.auth.signOut({scope: 'local'})); },
        requestReset: function (email) {
          var next = encodeURIComponent(location.pathname);
          return wrap(client.auth.resetPasswordForEmail(email, {redirectTo: location.origin + RESET_PATH + '?next=' + next}));
        },
        updatePassword: function (password) { return wrap(client.auth.updateUser({password: password})); },
        googleEnabled: function () { return settings().then(function (s) { return !!(s.external && s.external.google); }); },
        signInWithGoogle: function () { return wrap(client.auth.signInWithOAuth({provider: 'google', options: {redirectTo: redirectTo}})); }
      };
    });
  }

  /* 로그인·가입·재설정 요청 화면을 el 안에 그린다. 스타일은 서비스 CSS(.auth-*)를 따른다. */
  function mountPanel(el, api) {
    el.innerHTML =
      '<div class="auth-tabs" role="tablist">' +
        '<button type="button" role="tab" data-auth-tab="login" aria-selected="true">로그인</button>' +
        '<button type="button" role="tab" data-auth-tab="signup" aria-selected="false">회원 가입</button>' +
      '</div>' +
      '<form class="auth-form" data-auth-form novalidate>' +
        '<label class="field-label" for="auth-email">이메일</label>' +
        '<input id="auth-email" name="email" type="email" autocomplete="email" inputmode="email" required>' +
        '<label class="field-label" for="auth-password" data-auth-pw-label>비밀번호</label>' +
        '<input id="auth-password" name="password" type="password" autocomplete="current-password" minlength="8" required>' +
        '<button class="primary-button" type="submit" data-auth-submit>로그인</button>' +
        '<p class="auth-msg" data-auth-msg role="status" aria-live="polite"></p>' +
      '</form>' +
      '<button type="button" class="auth-google" data-auth-google>구글로 계속하기</button>' +
      '<button type="button" class="auth-link" data-auth-forgot>비밀번호를 잊으셨나요?</button>';
    var mode = 'login';
    var form = el.querySelector('[data-auth-form]'), msg = el.querySelector('[data-auth-msg]');
    var submit = el.querySelector('[data-auth-submit]'), pw = form.elements.password;
    var google = el.querySelector('[data-auth-google]'), forgot = el.querySelector('[data-auth-forgot]');
    function say(text, ok) { msg.textContent = text || ''; msg.className = 'auth-msg' + (ok ? ' is-ok' : text ? ' is-error' : ''); }
    function setMode(next) {
      mode = next;
      el.querySelectorAll('[data-auth-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.authTab === mode)); });
      var reset = mode === 'reset';
      pw.hidden = reset; el.querySelector('[data-auth-pw-label]').hidden = reset;
      pw.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
      submit.textContent = mode === 'signup' ? '가입하고 확인 메일 받기' : reset ? '재설정 메일 받기' : '로그인';
      forgot.textContent = reset ? '로그인으로 돌아가기' : '비밀번호를 잊으셨나요?';
      say('');
    }
    el.querySelectorAll('[data-auth-tab]').forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.authTab); }); });
    forgot.addEventListener('click', function () { setMode(mode === 'reset' ? 'login' : 'reset'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = form.elements.email.value.trim(), password = pw.value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('이메일 주소를 확인해 주세요.'); return; }
      if (mode !== 'reset' && password.length < 8) { say('비밀번호는 8자 이상이에요.'); return; }
      submit.disabled = true; say('처리 중이에요…', true);
      var job = mode === 'signup' ? api.signUp(email, password) : mode === 'reset' ? api.requestReset(email) : api.signIn(email, password);
      job.then(function (data) {
        if (mode === 'signup') {
          if (data && data.session) say('가입했어요.', true);
          else say(email + '로 확인 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나요.', true);
        } else if (mode === 'reset') say('가입한 이메일이라면 재설정 링크를 보냈어요. 메일을 확인해 주세요.', true);
        else say('');
        pw.value = '';
      }).catch(function (err) { say(err.message); }).then(function () { submit.disabled = false; });
    });
    google.disabled = true; google.textContent = '구글로 계속하기 (확인 중)';
    api.googleEnabled().then(function (on) {
      google.disabled = !on;
      google.textContent = on ? '구글로 계속하기' : '구글 로그인 (준비 중)';
      google.setAttribute('aria-disabled', String(!on));
    });
    google.addEventListener('click', function () { if (!google.disabled) api.signInWithGoogle().catch(function (err) { say(err.message); }); });
    return {setMode: setMode, say: say};
  }

  window.MyCalcAuth = {init: init, mountPanel: mountPanel, message: message};
})();
