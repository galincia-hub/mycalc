/* 내 금 보관함 2차: 회원 연동. 로그인하지 않으면 1차(goldHoldings.v1, 이 브라우저 저장) 동작을 바꾸지 않는다.
   - 로그인 상태: Supabase gold_holdings(본인 행만, RLS)를 읽고 쓴다.
   - 첫 로그인 때 이 브라우저에만 있는 항목이 있으면 옮기기 / 나중에 / 옮기지 않기 중 고르게 한다.
   - 옮기기: import_gold_holdings RPC로 한 번에 등록(한 트랜잭션). 같은 고유 번호가 이미 있으면 서버 쪽 유지.
   - 옮긴 브라우저 사본은 30일 뒤 방문할 때 지운다. 옮기지 않은 항목은 그대로 둔다. */
(function () {
  'use strict';
  var META_KEY = 'goldHoldings.sync.v1';
  var KEEP_DAYS = 30, DAY = 86400000;
  var TABLE = 'gold_holdings';
  var KIND = {'반지': 'ring', '목걸이': 'necklace', '팔찌': 'bracelet', '돌반지': 'dol-ring', '기타': 'etc'};

  function readMeta() { try { var m = JSON.parse(localStorage.getItem(META_KEY) || '{}'); return m && typeof m === 'object' ? m : {}; } catch (_) { return {}; } }
  function writeMeta(m) { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (_) {} }
  function decision(uid) { var m = readMeta(); return (m.decisions || {})[uid] || null; }
  function setDecision(uid, value) { var m = readMeta(); m.decisions = m.decisions || {}; if (value) m.decisions[uid] = value; else delete m.decisions[uid]; writeMeta(m); }

  /* 30일 지난 이전 사본 정리: 옮긴 항목만 지우고, 그 뒤에 새로 넣은 항목은 남긴다. */
  function cleanupExpired() {
    var m = readMeta();
    if (!m.migratedAt) return;
    var age = Date.now() - Date.parse(m.migratedAt);
    if (!(age > KEEP_DAYS * DAY)) return;
    var ids = new Set(m.migratedIds || []);
    var rest = GoldHoldings.load().items.filter(function (it) { return !ids.has(it.id); });
    if (rest.length) GoldHoldings.save(rest); else { try { localStorage.removeItem(GoldHoldings.KEY); } catch (_) {} }
    delete m.migratedAt; delete m.migratedIds; writeMeta(m);
  }

  function toRow(item, uid) {
    return {
      user_id: uid, client_id: item.id, purity: item.purity,
      product_type: KIND[item.name] || null, label: item.name || null,
      weight: item.weight, weight_unit: item.weightUnit,
      weight_g: Math.max(0.001, Math.round(Gold.toGrams(item.weight, item.weightUnit) * 1000) / 1000),
      quantity: item.quantity, manual_price: item.manualPriceDon || null,
      purchase_price_krw: item.purchasePrice ?? null,
      purchase_date: item.acquiredYear ? item.acquiredYear + '-01-01' : null // 산 시기는 연도만 쓴다(1월 1일로 저장)
    };
  }
  function fromRow(r) {
    return GoldHoldings.sanitize({
      id: r.client_id, name: r.label || '', purity: r.purity,
      weight: Number(r.weight), weightUnit: r.weight_unit, quantity: r.quantity,
      manualPriceDon: r.manual_price == null ? null : Number(r.manual_price),
      acquiredYear: r.purchase_date ? Number(String(r.purchase_date).slice(0, 4)) : null,
      purchasePrice: r.purchase_price_krw
    });
  }

  function adapter(client, uid) {
    var chain = Promise.resolve(true);
    return {
      fetch: function () {
        return client.from(TABLE).select('client_id,purity,label,weight,weight_unit,quantity,manual_price,purchase_date,purchase_price_krw,created_at').order('created_at', {ascending: true})
          .then(function (r) { if (r.error) throw r.error; return r.data.map(fromRow).filter(Boolean); });
      },
      save: function (items) {
        var snapshot = items.slice();
        chain = chain.then(function () {
          var rows = snapshot.map(function (it) { return toRow(it, uid); });
          var up = rows.length ? client.from(TABLE).upsert(rows, {onConflict: 'user_id,client_id'}) : Promise.resolve({error: null});
          return up.then(function (r) {
            if (r.error) throw r.error;
            var del = client.from(TABLE).delete().eq('user_id', uid);
            if (snapshot.length) del = del.not('client_id', 'in', '(' + snapshot.map(function (it) { return '"' + it.id.replace(/"/g, '') + '"'; }).join(',') + ')');
            return del;
          }).then(function (r) { if (r.error) throw r.error; return true; });
        }).catch(function () { return false; });
        return chain;
      },
      importLocal: function (items) {
        var rows = items.map(function (it) { var r = toRow(it, uid); delete r.user_id; return r; });
        return client.rpc('import_gold_holdings', {items: rows}).then(function (r) {
          if (r.error) throw r.error;
          var row = Array.isArray(r.data) ? r.data[0] : r.data;
          return {inserted: row ? row.inserted : 0, skipped: row ? row.skipped : 0};
        });
      }
    };
  }

  function modal(count) {
    return new Promise(function (resolve) {
      var back = document.createElement('div');
      back.className = 'sync-backdrop';
      back.innerHTML =
        '<div class="sync-dialog card" role="dialog" aria-modal="true" aria-labelledby="sync-title" aria-describedby="sync-desc">' +
          '<h2 id="sync-title">이 브라우저에 저장된 ' + count + '개를 내 계정으로 옮길까요?</h2>' +
          '<p id="sync-desc" class="muted">옮기면 다른 기기에서도 볼 수 있어요. 내 계정에 이미 있는 항목은 그대로 두고 겹치지 않는 것만 더해요. 이 브라우저 사본은 30일 뒤에 지워져요.</p>' +
          '<div class="sync-actions">' +
            '<button type="button" class="primary-button" data-choice="move">옮기기</button>' +
            '<button type="button" class="outline-button" data-choice="later">나중에</button>' +
            '<button type="button" class="auth-link" data-choice="never">옮기지 않기</button>' +
          '</div>' +
        '</div>';
      (document.querySelector('.gold-app') || document.body).appendChild(back);
      var first = back.querySelector('[data-choice=move]'); first.focus();
      function done(choice) { back.remove(); document.removeEventListener('keydown', key); resolve(choice); }
      function key(e) {
        if (e.key === 'Escape') done('later');
        if (e.key === 'Tab') {
          var b = back.querySelectorAll('button'), f = b[0], l = b[b.length - 1];
          if (e.shiftKey && document.activeElement === f) { e.preventDefault(); l.focus(); }
          else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); }
        }
      }
      document.addEventListener('keydown', key);
      back.addEventListener('click', function (e) { var c = e.target.closest('[data-choice]'); if (c) done(c.dataset.choice); });
    });
  }

  function start() {
    var view = window.GoldHoldingsView;
    var card = document.querySelector('[data-account]');
    if (!view || !card || !window.MyCalcAuth) return;
    cleanupExpired();
    var notice = document.querySelector('.holdings-notice');
    var localNotice = notice ? notice.textContent : '';
    var statusEl = document.querySelector('[data-holdings-status]');
    var out = card.querySelector('[data-account-out]'), inn = card.querySelector('[data-account-in]');
    var panelEl = card.querySelector('[data-account-panel]'), openBtn = card.querySelector('[data-account-open]');
    var whoEl = card.querySelector('[data-account-email]'), copyEl = card.querySelector('[data-account-copy]');
    var currentUid = null, busy = false, mounted = false;

    function showCopyNote() {
      var m = readMeta();
      if (m.migratedAt && copyEl) {
        var d = new Date(Date.parse(m.migratedAt) + KEEP_DAYS * DAY);
        copyEl.hidden = false;
        copyEl.textContent = '계정으로 옮긴 이 브라우저 사본은 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 이후 방문 때 지워져요.';
      } else if (copyEl) copyEl.hidden = true;
    }
    showCopyNote();

    MyCalcAuth.init({serviceName: '금값 도우미', redirectTo: location.origin + '/gold/my-gold/', table: TABLE}).then(function (api) {
      openBtn.addEventListener('click', function () {
        if (!mounted) { MyCalcAuth.mountPanel(panelEl, api); mounted = true; }
        panelEl.hidden = !panelEl.hidden;
        openBtn.setAttribute('aria-expanded', String(!panelEl.hidden));
      });
      card.querySelector('[data-account-logout]').addEventListener('click', function () { api.signOut().catch(function () {}); });

      function loggedOut() {
        currentUid = null;
        out.hidden = false; inn.hidden = true;
        if (notice) notice.textContent = localNotice;
        if (view.isRemote()) view.detach();
        showCopyNote();
      }
      function loggedIn(session, fresh) {
        var uid = session.user.id;
        if (busy || (currentUid === uid && !fresh)) return;
        busy = true; currentUid = uid;
        out.hidden = true; inn.hidden = false; panelEl.hidden = true;
        whoEl.textContent = session.user.email || '내 계정';
        if (copyEl) copyEl.hidden = true;
        if (notice) notice.textContent = '내 계정에 저장돼요. 같은 계정으로 로그인하면 다른 기기에서도 볼 수 있어요.';
        if (fresh && decision(uid) === 'later') setDecision(uid, null); // 나중에: 다음 로그인 때 다시 묻는다
        var store = adapter(api.client, uid);
        store.fetch().then(function (serverItems) {
          view.attach(store, serverItems);
          var have = new Set(serverItems.map(function (it) { return it.id; }));
          var pending = GoldHoldings.load().items.filter(function (it) { return !have.has(it.id); });
          if (!pending.length || decision(uid)) return;
          return modal(pending.length).then(function (choice) {
            if (choice !== 'move') { setDecision(uid, choice); return; }
            var all = GoldHoldings.load().items;
            return store.importLocal(all).then(function (res) {
              var m = readMeta();
              m.migratedAt = new Date().toISOString();
              m.migratedIds = Array.from(new Set((m.migratedIds || []).concat(all.map(function (it) { return it.id; }))));
              writeMeta(m);
              return store.fetch().then(function (items) {
                view.attach(store, items);
                if (statusEl) statusEl.textContent = res.inserted + '개 옮김, ' + res.skipped + '개 이미 있음';
              });
            }).catch(function () { if (statusEl) statusEl.textContent = '옮기지 못했어요. 이 브라우저 항목은 그대로 있어요. 다음에 다시 시도해 주세요.'; });
          });
        }).catch(function () {
          if (statusEl) statusEl.textContent = '내 계정 보관함을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.';
        }).then(function () { busy = false; });
      }
      api.onChange(function (event, session) {
        if (!session) { loggedOut(); return; }
        if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') setTimeout(function () { loggedIn(session, api.consumeFreshLogin()); }, 0);
      });
    }).catch(function () {
      if (openBtn) { openBtn.disabled = true; openBtn.textContent = '회원 기능을 불러오지 못했어요'; }
    });
  }

  if (window.GoldHoldingsView) start();
  else document.addEventListener('gold-holdings-view-ready', start, {once: true});
})();
