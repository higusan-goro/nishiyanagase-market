// アンケートのページの動き。質問と言葉は questions.js(ENTRY)にある。
// 2つの形がある:ふつうの申し込み/「?photo」を付けたときの「写真だけをあとから送る」形。
(function () {
  'use strict';
  // 受け取る側(Googleの仕組み)をウェブアプリとして出したときのURL(…/exec)。空のうちは送れない(試しの画面だけ動く)
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbyWgKqHaonvdApO4KGdbFP__xmI-HUgJrYpHFTfP4tKM3_NACPNdx7NCmz5Bt6ewvjDZw/exec';
  var E = window.ENTRY, EV = E.EVENT;
  var PHOTO_ONLY = /[?&]photo\b/.test(location.search);
  var MAX_SIDE = 1600, QUALITY = 0.85, MAX_BYTES = 4 * 1024 * 1024; // 写真は長い辺1600pxに縮めて送る(重いと送れないため)
  var a = {}, photos = {}, sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var optV = function (o) { return typeof o === 'string' ? o : o.v; };

  // ---- 写真だけを送る形の質問 ----
  var PHOTO_QS = [
    { id: 'mail', type: 'text', need: true, title: 'お申し込みのときのメールアドレス', mode: 'email', auto: 'email', kind: 'mail' },
    { id: 'mail2', type: 'text', need: true, title: 'メールアドレス(確かめのため、もう一度)', mode: 'email', auto: 'off', kind: 'mail2' },
    { id: 'idPhoto', type: 'photo', title: '本人確認書類の写真(表だけ)', help: 'マイナンバーカードの裏(番号の面)は送らないでください。' },
    { id: 'permitPhoto', type: 'photo', title: '許可証の写真(飲食・キッチンカーの方)' },
    { id: 'logo', type: 'photo', title: 'ロゴの画像(紹介用)', help: 'サイトの出店者一覧に載せます。' },
    { id: 'pic1', type: 'photo', title: 'お店・活動の写真 1枚目(紹介用)', help: E.PIC_ASK },
    { id: 'pic2', type: 'photo', title: 'お店・活動の写真 2枚目(紹介用)', when: function (a) { return a.pic1Has; } },
    { id: 'pic3', type: 'photo', title: 'お店・活動の写真 3枚目(紹介用)', when: function (a) { return a.pic2Has; } },
    // 写真を変えたい人が自分で直せるように(2026-12-20 ゴロ決定)。前の写真は消さずに「差しかえ前」のフォルダへ移す
    { id: 'replacePics', type: 'check', title: '前に送った紹介用の写真と入れかえる', options: ['入れかえる'],
      help: 'チェックすると、ロゴを送ればロゴを、お店・活動の写真を送れば写真を、前に送ったものと入れかえます。チェックしないときは、前の写真に足します。',
      when: function (a) { return a.logoHas || a.pic1Has; } }
  ];

  function head() {
    $('event').textContent = EV.name + ' / ' + EV.day + ' / ' + EV.place;
    if (PHOTO_ONLY) {
      $('title').textContent = '写真を送るページ';
      $('intro').textContent = 'お申し込みのあとに、書類の写真や紹介用の写真を送るページです。送りたいものだけを選んでください。お申し込みと同じメールアドレスで、どなたの写真かを見分けます。書類の写真(本人確認書類・許可証)を見るのは主催の2名だけで、開催の1か月後に消します。紹介用の写真は、紹介してよいとお答えいただいた方だけ、サイトとInstagramに載せます。';
      $('terms').hidden = true;
      return;
    }
    $('terms').innerHTML = '<h2>はじめにご確認ください</h2><dl>' + EV.terms.map(function (t) { return '<dt>' + esc(t[0]) + '</dt><dd>' + esc(t[1]) + '</dd>'; }).join('') + '</dl>';
  }

  // ---- 質問の画面を作る ----
  function field(q) {
    var id = 'q-' + q.id, h = '<div class="q" id="box-' + q.id + '"><div class="q-t" id="t-' + q.id + '">' + esc(q.title) + (q.need ? '<span class="need">必須</span>' : '') + '</div>';
    if (q.before === 'privacy') h += '<ol class="note">' + EV.privacy.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol>';
    if (q.before === 'conditions') h += '<ul class="note">' + EV.conditions.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>';
    if (q.help) h += '<p class="q-h" id="h-' + q.id + '">' + esc(q.help) + '</p>';
    var desc = 'aria-describedby="' + (q.help ? 'h-' + q.id + ' ' : '') + 'e-' + q.id + '"';
    if (q.type === 'radio' || q.type === 'check') {
      h += '<div class="opts" role="' + (q.type === 'radio' ? 'radiogroup' : 'group') + '" aria-labelledby="t-' + q.id + '" ' + desc + '>';
      (q.options || []).forEach(function (o, i) {
        var v = optV(o);
        h += '<label class="opt"><input type="' + (q.type === 'radio' ? 'radio' : 'checkbox') + '" name="' + q.id + '" value="' + esc(v) + '" id="' + id + '-' + i + '"><span>' + esc(v) +
          (o.s ? '<small>' + esc(o.s) + '</small>' : '') + '</span></label>';
      });
      h += '</div>';
    } else if (q.type === 'area') {
      h += '<textarea id="' + id + '" name="' + q.id + '" rows="4" aria-labelledby="t-' + q.id + '" ' + desc + '></textarea>';
    } else if (q.type === 'date') {
      h += '<input type="date" id="' + id + '" name="' + q.id + '" aria-labelledby="t-' + q.id + '" ' + desc + '>';
    } else if (q.type === 'photo') {
      h += '<div class="photo"><label class="pick">写真を選ぶ<input type="file" accept="image/*" id="' + id + '" data-photo="' + q.id + '"></label>' +
        '<button type="button" class="clear" data-clear="' + q.id + '" hidden>取り消す</button><img alt="" id="pv-' + q.id + '" hidden></div>' +
        (PHOTO_ONLY || q.noLater ? '' : '<label class="opt later"><input type="checkbox" name="' + q.id + 'Later" value="あとで送る"><span>あとで送る</span></label>');
    } else {
      h += '<input type="' + (q.mode === 'email' ? 'email' : q.mode === 'tel' ? 'tel' : 'text') + '" id="' + id + '" name="' + q.id + '"' +
        (q.mode === 'numeric' ? ' inputmode="numeric"' : '') + (q.auto ? ' autocomplete="' + q.auto + '"' : '') + ' aria-labelledby="t-' + q.id + '" ' + desc + '>';
    }
    if (q.id === 'how') h += '<p class="fee" id="fee" aria-live="polite"></p>';
    return h + '<p class="err" id="e-' + q.id + '" role="alert"></p></div>';
  }
  function build() {
    var html = '';
    if (PHOTO_ONLY) {
      html = '<section class="grp"><h2>写真を送る</h2>' + PHOTO_QS.map(field).join('') + '</section>';
    } else {
      E.GROUPS.forEach(function (g) {
        var qs = E.QUESTIONS.filter(function (q) { return q.group === g.key; });
        html += '<section class="grp" id="g-' + g.key + '"><h2>' + esc(g.title) + '</h2>' + (g.lead ? '<p class="g-lead">' + esc(g.lead) + '</p>' : '') + qs.map(field).join('') + '</section>';
      });
    }
    $('form').insertAdjacentHTML('afterbegin', html);
  }
  function questions() { return PHOTO_ONLY ? PHOTO_QS : E.QUESTIONS; }
  function shownQs() { return PHOTO_ONLY ? PHOTO_QS.filter(function (q) { return !q.when || q.when(a); }) : E.visible(a); }
  // 送る写真(見えている欄の分だけ。1枚目を取り消して隠れた2枚目などは送らない)
  function sendPhotos() { var o = {}; shownQs().forEach(function (q) { if (q.type === 'photo' && photos[q.id]) o[q.id] = photos[q.id]; }); return o; }

  // ---- 答えを読む・見せる質問を切りかえる ----
  function read() {
    questions().forEach(function (q) {
      if (q.type === 'radio') { var c = document.querySelector('input[name="' + q.id + '"]:checked'); a[q.id] = c ? c.value : ''; }
      else if (q.type === 'check') { a[q.id] = [].map.call(document.querySelectorAll('input[name="' + q.id + '"]:checked'), function (c) { return c.value; }); }
      else if (q.type === 'photo') { var l = document.querySelector('input[name="' + q.id + 'Later"]'); a[q.id + 'Later'] = !!(l && l.checked); a[q.id + 'Has'] = !!photos[q.id]; }
      else { var el = $('q-' + q.id); a[q.id] = el ? el.value : ''; }
    });
  }
  function refresh() {
    read();
    var on = {}; shownQs().forEach(function (q) { on[q.id] = 1; });
    questions().forEach(function (q) { var b = $('box-' + q.id); if (b) b.hidden = !on[q.id]; });
    if (!PHOTO_ONLY) {
      E.GROUPS.forEach(function (g) {
        var any = E.QUESTIONS.some(function (q) { return q.group === g.key && on[q.id]; });
        $('g-' + g.key).hidden = !any;
      });
      $('fee').textContent = E.feeText(a);
    }
  }

  // ---- 写真:縮めてから覚えておく ----
  function shrink(file) {
    return new Promise(function (ok, ng) {
      var url = window.URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var s = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        window.URL.revokeObjectURL(url);
        var data = c.toDataURL('image/jpeg', QUALITY);
        if (data.length * 0.75 > MAX_BYTES) ng(new Error('big')); else ok(data);
      };
      img.onerror = function () { window.URL.revokeObjectURL(url); ng(new Error('read')); };
      img.src = url;
    });
  }
  function onPhoto(input) {
    var id = input.getAttribute('data-photo'), f = input.files && input.files[0], err = $('e-' + id);
    err.textContent = '';
    if (!f) return;
    shrink(f).then(function (data) {
      photos[id] = data;
      var pv = $('pv-' + id); pv.src = data; pv.hidden = false; pv.alt = '選んだ写真';
      document.querySelector('[data-clear="' + id + '"]').hidden = false;
      var l = document.querySelector('input[name="' + id + 'Later"]'); if (l) { l.checked = false; }
      refresh(); // 1枚目を選んだら2枚目の欄を出す
    }, function (e) {
      input.value = '';
      err.textContent = e.message === 'big' ? '写真が大きすぎます。別の写真を選んでください。' : 'この写真は読みこめませんでした。カメラで撮り直すか、スクリーンショットにしてから選んでください。';
    });
  }
  function clearPhoto(id) {
    delete photos[id];
    $('q-' + id).value = ''; var pv = $('pv-' + id); pv.hidden = true; pv.removeAttribute('src');
    document.querySelector('[data-clear="' + id + '"]').hidden = true;
  }

  // ---- 確かめる ----
  function check() {
    refresh();
    var first = null;
    shownQs().forEach(function (q) {
      var p = E.problem(q, a);
      if (!p && PHOTO_ONLY && q.id === 'idPhoto' && !Object.keys(sendPhotos()).length) p = '写真を1枚以上選んでください。';
      $('e-' + q.id).textContent = p;
      $('box-' + q.id).classList.toggle('bad', !!p);
      if (p && !first) first = q.id;
    });
    if (first) { $('box-' + first).scrollIntoView({ behavior: 'smooth', block: 'center' }); var f = $('box-' + first).querySelector('input,textarea'); if (f) f.focus({ preventScroll: true }); }
    return !first;
  }
  function answerText(q) {
    if (q.type === 'photo') return photos[q.id] ? '写真を送る' : a[q.id + 'Later'] ? 'あとで送る' : '送らない';
    var v = E.tidy(q, a[q.id]);
    return Array.isArray(v) ? v.join('、') : v;
  }
  function review() {
    var rows = shownQs().filter(function (q) { return !q.before && q.kind !== 'mail2'; }).map(function (q) {
      return '<tr><th>' + esc(q.title) + '</th><td>' + esc(answerText(q) || '(空欄)') + '</td></tr>';
    }).join('');
    $('review-table').innerHTML = rows + (PHOTO_ONLY ? '' : '<tr><th>出店料</th><td>' + esc(E.feeText(a) || '主催からご連絡') + '</td></tr>');
    $('form').hidden = true; $('review').hidden = false; window.scrollTo(0, 0); $('review-h').focus();
  }

  // ---- 送る ----
  function send() {
    var btn = $('send'), msg = $('send-msg');
    if (!ENDPOINT) { msg.textContent = 'まだ受付を始めていません(試しの画面です)。'; return; }
    btn.disabled = true; msg.textContent = '送っています。画面を閉じずにお待ちください(写真があると1分ほどかかることがあります)。';
    var body = PHOTO_ONLY ? { do: 'photo', sid: sid, mail: E.tidy({ kind: 'mail' }, a.mail), photos: sendPhotos(), replace: !!(a.replacePics && a.replacePics.length && shownQs().some(function (q) { return q.id === 'replacePics'; })) }
                          : { do: 'send', sid: sid, a: E.shown(a), later: { idPhoto: !!a.idPhotoLater, permitPhoto: !!a.permitPhotoLater }, photos: sendPhotos() };
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 120000);
    fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(body), credentials: 'omit', signal: c.signal })
      .then(function (r) { return r.json(); })
      .then(function (v) {
        clearTimeout(t);
        if (v && v.ok) { $('review').hidden = true; $('done').hidden = false; $('done-text').textContent = v.text || ''; window.scrollTo(0, 0); $('done-h').focus(); return; }
        throw new Error(v && v.reason || 'ng');
      })
      .catch(function (e) {
        clearTimeout(t); btn.disabled = false;
        msg.textContent = e.message === 'busy' ? '混みあっています。少し待ってから、もう一度「送る」を押してください。'
          : e.message === 'closed' ? 'いまは受付をしていません。お手数ですが、主催にご連絡ください(' + EV.contact + ')。'
          : '送れませんでした。通信の良い所で、もう一度「送る」を押してください。続くときは、主催にご連絡ください(' + EV.contact + ')。';
      });
  }

  // ---- はじめ ----
  head(); build(); refresh();
  $('form').addEventListener('change', function (e) {
    if (e.target.matches('input[type=file]')) onPhoto(e.target);
    if (e.target.name && /Later$/.test(e.target.name) && e.target.checked) clearPhoto(e.target.name.replace(/Later$/, ''));
    refresh();
  });
  $('form').addEventListener('input', refresh);
  $('form').addEventListener('click', function (e) { var c = e.target.getAttribute && e.target.getAttribute('data-clear'); if (c) { clearPhoto(c); refresh(); } });
  $('form').addEventListener('submit', function (e) { e.preventDefault(); if (check()) review(); });
  $('back').addEventListener('click', function () { $('review').hidden = true; $('form').hidden = false; $('send-msg').textContent = ''; });
  $('send').addEventListener('click', send);
})();
