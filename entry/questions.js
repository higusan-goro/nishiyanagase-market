// 出店・出演・お手伝いのアンケートの、言葉と質問(イベントごとに変わるものは、ここだけに置く)。動きは entry.js。
// 質問の案:nishiyanagase-market-notes/survey-items-draft.html(第3版、2026-12-19 ゴロ確認)。
// このページはサイトのメニューからはつなげない(声をかけた人にだけリンクを送る)。検索にも出さない(index.html の robots)。
// 受け取る側は、Googleの仕組み(nishiyanagase-market-notes/tools/gas/Code.gs)。id を変えたら、向こうの LEDGER_COLS も直す。
(function (root) {
  // ---- イベントごとに変わるもの ----
  var EVENT = {
    name: '西柳ケ瀬ストリートマーケット 第2回',
    day: '2027年5月23日(日)',
    place: '柳ケ瀬通5丁目 アーケード下(岐阜市)',
    contact: '喫茶 星時(担当:樋口)higusan@gmail.com',
    terms: [
      ['区画', '1区画 2m×2m。超える場合は、下の「その他」に大きさを書くか、主催にご連絡ください'],
      ['出店料', '当日、現金でお支払いください(スタッフが集金に伺います)。領収書はその場でお渡しします'],
      ['テント・机・いす', '各自でご用意ください'],
      ['ごみ', 'お持ち帰りください'],
      ['確定した情報', '出店が決まった方に、専用のページをご案内します。日時や搬入のことは、そのページが最新です']
    ],
    // 出店料(税込み)。千円単位に切りかわる可能性があるので、ここだけを直せば全部に効くようにしている
    fees: { '野菜': 2200, '物販': 3300, '飲食:なし': 4400, '飲食:あり': 6600, 'キッチンカー': 6600, '出演': 0, 'お手伝い': 0 },
    privacy: [
      '西柳ケ瀬ストリートマーケット実行委員会は、このページでお預かりした情報を、次のとおり扱います。',
      '1. 使う目的:出店・出演・お手伝いのご案内とご連絡、開催に必要な届け出(保健所・消防・警察・市役所)のために使います。',
      '2. 見る人:運営の中心の4名だけが見ます。本人確認書類と許可証の写真は、そのうち主催の2名だけが見ます。',
      '3. ほかの人に渡すこと:ご本人の同意なく渡すことはありません。ただし、運営が警察に出す届け出には、出店される方の店名・お名前・住所を載せます。',
      '4. 写真を消す時期:本人確認書類と許可証の写真は、開催の1か月後に消します。',
      '5. サイトやSNSでの紹介:紹介してよいとお答えいただいた項目だけを載せます。',
      '6. 使っている道具:受付と管理には、Googleのサービス(スプレッドシート・ドライブ・Gmail)を使います。許可証の写真は、書いてある内容を確かめるために、AIの道具(Claude)で読み取ることがあります。最後に確かめて決めるのは主催です。'
    ],
    conditions: [
      '出店要項をよく読み、運営に賛同いただけること',
      '反社会的勢力と関わりがないこと',
      '宗教・政治活動を目的としないこと',
      '法令、公序良俗等に違反しないこと',
      '著作権、肖像権を侵害しないこと'
    ]
  };

  // ---- 関わり方 ----
  var VEG = '野菜', GOODS = '物販(ワークショップ・占いも)', FOOD = '飲食(屋台・テント)', CAR = 'キッチンカー',
      PERF = '出演(音楽・ダンスなど)', HELP = 'お手伝い(ボランティアスタッフ)', OTHER = 'その他';
  var isShop = function (a) { return [VEG, GOODS, FOOD, CAR, OTHER].indexOf(a.how) >= 0; };
  var isPerf = function (a) { return a.how === PERF; };
  var isHelp = function (a) { return a.how === HELP; };
  var sellsFood = function (a) { return a.how === FOOD || a.how === CAR || ((a.how === VEG || a.how === GOODS || a.how === OTHER) && a.eat === '出す'); };
  var CAR_OK = '岐阜県か岐阜市の保健所の許可がある';
  var hasPermit = function (a) { return sellsFood(a) && (a.how === CAR ? a.permitCar === CAR_OK : a.permit === '露店営業の許可'); };
  var usesStage = function (a) { return isShop(a) || isPerf(a); };
  // 紹介用の写真のお願い(おてもとソニックの言い回しを、Instagramだけに合わせた)
  var PIC_ASK = 'お店の様子や商品、活動の写真を3枚まで。Instagramに載せるので、縦向きの写真(例:スマホを縦に持って撮った写真)でお願いします。お客さんの顔が写っていないものを選んでください。写真は、送る前に自動で軽くします。';

  // 出店料を返す(0 は無料)。まだ決められないときは null
  function fee(a) {
    var f = EVENT.fees;
    if (a.how === VEG) return f['野菜'];
    if (a.how === GOODS) return f['物販'];
    if (a.how === FOOD) return a.alcohol ? f[a.alcohol === '出す' ? '飲食:あり' : '飲食:なし'] : null;
    if (a.how === CAR) return f['キッチンカー'];
    if (a.how === PERF) return f['出演'];
    if (a.how === HELP) return f['お手伝い'];
    return null; // その他は、主催から金額をご連絡
  }
  function feeText(a) {
    var v = fee(a);
    if (!a.how) return '';
    if (a.how === OTHER) return '出店料は、内容をうかがってから主催からご連絡します。';
    if (v === null) return '';
    return v === 0 ? '出店料はかかりません。' : '出店料は ' + v.toLocaleString('ja-JP') + '円(税込み)です。当日、現金でお支払いください。';
  }

  var GROUPS = [
    { key: 'way', title: '関わり方' },
    { key: 'what', title: '出すもの' },
    { key: 'rule', title: '届け出のこと', lead: '保健所・消防への届け出に使います。分からないものは「わからない」を選んでください。' },
    { key: 'who', title: 'お名前とご連絡先', lead: 'ほかの方が代わりに入力してもかまいません。その場合は、ご本人の了解をもらい、お名前の欄にはご本人のお名前を、連絡先には確実につながる先を書いてください。' },
    { key: 'photo', title: '書類の写真', lead: '届け出のために、本人確認書類の写真をお預かりします。見るのは主催の2名だけで、開催の1か月後に消します。いま手元に無ければ「あとで送る」を選んでください。あとから送るページをメールでご案内します。' },
    { key: 'pics', title: '紹介用の写真(あれば)', lead: 'サイトの出店者一覧と、Instagramでの紹介に使います。無くても申し込めます。あとから、控えのメールにあるページから送ることもできます。' },
    { key: 'last', title: '確認と同意' }
  ];

  // type:radio(1つ)/check(いくつでも)/text/area/date/photo。need:必ず答える。when:この答えの人にだけ出す
  var QUESTIONS = [
    { id: 'how', group: 'way', type: 'radio', need: true, title: 'どんな形で関わりますか',
      help: '食べ物や飲み物を売る方は、「飲食」を選んでください。野菜・物販で試食だけを出す方は、「野菜」か「物販」のままで大丈夫です。',
      options: [VEG, GOODS, FOOD, CAR, PERF, HELP, { v: OTHER, s: '内容を、最後の「その他」に書いてください' }] },
    { id: 'alcohol', group: 'way', type: 'radio', need: true, title: 'お酒を出しますか', options: ['出す', '出さない'],
      when: function (a) { return a.how === FOOD || a.how === CAR; } },
    { id: 'eat', group: 'way', type: 'radio', need: true, title: '食べ物や飲み物を出しますか',
      help: '試食、袋に入ったお菓子、持ち帰り用のものも含みます。', options: ['出す', '出さない'],
      when: function (a) { return a.how === VEG || a.how === GOODS || a.how === OTHER; } },
    { id: 'first', group: 'way', type: 'radio', title: '第1回(2026年10月)にも出ましたか', options: ['出た', '出ていない'] },

    { id: 'content', group: 'what', type: 'text', need: true, title: '出すもの・活動の内容',
      help: '例:季節の焼き菓子、手作りのアクセサリー、タロット占い、弾き語り。紹介してよい方は、サイトやSNSでの紹介にも使います。', when: usesStage },
    { id: 'comment', group: 'what', type: 'area', title: 'お店・活動のひとこと紹介',
      help: '100字くらいまで。紹介してよい方は、サイトやSNSでの紹介に使います。', max: 200, when: usesStage },
    { id: 'size', group: 'what', type: 'radio', need: true, title: 'お店の広さ',
      help: '1区画は 2m×2m です。超える方は、最後の「その他」に大きさを書いてください。', options: ['2m×2mに収まる', '2m×2mを超える'],
      when: function (a) { return isShop(a) && a.how !== CAR; } },
    { id: 'tent', group: 'what', type: 'radio', need: true, title: 'テントを使いますか', options: ['使う(自分で持ってくる)', '使わない'],
      when: function (a) { return isShop(a) && a.how !== CAR; } },
    { id: 'carSize', group: 'what', type: 'text', need: true, title: 'キッチンカーの大きさ', help: 'だいたいで大丈夫です(例:長さ4.7m・幅1.7m)。',
      when: function (a) { return a.how === CAR; } },
    { id: 'perfKind', group: 'what', type: 'text', need: true, title: '出演の内容と人数', help: '例:弾き語り・1人、ベリーダンス・3人', when: isPerf },
    { id: 'perfTime', group: 'what', type: 'radio', need: true, title: '出演時間の希望', options: ['15分以内', '30分以内', 'おまかせ'], when: isPerf },
    { id: 'sound', group: 'what', type: 'radio', need: true, title: '音響機材(アンプ・スピーカー・マイクなど)を使いますか',
      help: '使い方は、出演が決まったあとに主催とご相談ください。', options: ['使う', '使わない'], when: isPerf },
    { id: 'helpAge', group: 'what', type: 'radio', need: true, title: '18歳以上ですか', options: ['はい', 'いいえ'], when: isHelp },
    { id: 'guardian', group: 'what', type: 'check', need: true, title: '保護者の方の同意',
      help: '18歳未満の方は、保護者の方の同意を得てからお申し込みください。', options: ['保護者の同意を得ています'],
      when: function (a) { return isHelp(a) && a.helpAge === 'いいえ'; } },
    { id: 'helpTime', group: 'what', type: 'check', need: true, title: 'お手伝いできる時間', options: ['搬入・設営(朝)', '開催中', '片付け'], when: isHelp },
    { id: 'shirt', group: 'what', type: 'radio', need: true, title: 'スタッフTシャツのサイズ', help: 'お手伝いの方に、当日着るスタッフTシャツをお渡しします。',
      options: ['S', 'M', 'L', 'XL', 'XXL', 'いらない'], when: isHelp },

    { id: 'warm', group: 'rule', type: 'radio', need: true, title: '会場で、温めたり、盛りつけたりしますか', options: ['する', 'しない'], when: sellsFood },
    { id: 'permit', group: 'rule', type: 'radio', need: true, title: 'お持ちの許可', help: '会場で食べ物や飲み物を出すための許可です。',
      options: ['露店営業の許可', 'これから臨時営業の許可を取る', 'まだ持っていない', 'わからない'],
      when: function (a) { return sellsFood(a) && a.how !== CAR; } },
    // キッチンカーは「飲食店営業(自動車)」の許可。岐阜県・岐阜市の許可なら県内全域で有効、県外の許可では営業できない(岐阜市保健所の資料 令和8年4月1日版)
    { id: 'permitCar', group: 'rule', type: 'radio', need: true, title: 'キッチンカーの営業許可',
      help: 'キッチンカーは「飲食店営業(自動車)」の許可が要ります。岐阜県か岐阜市の保健所が出した許可なら、柳ケ瀬でも営業できます。県外の保健所の許可だけでは、岐阜では営業できません。',
      options: [CAR_OK, '県外の保健所の許可だけがある', 'まだ持っていない', 'わからない'], when: function (a) { return a.how === CAR; } },
    // 許可証の有効期限は聞かない(写真で分かる。出店者さんの手間を減らす。2026-12-20 ゴロ決定)。台帳の列は残し、主催が写真を見て書く
    { id: 'place', group: 'rule', type: 'radio', need: true, title: '作る場所の営業許可', help: '許可証に書いてある許可の名前を選んでください。',
      options: ['飲食店営業の許可', '菓子製造業の許可', 'そのほかの営業許可', '取っていない', 'わからない'],
      when: function (a) { return sellsFood(a) && a.how !== CAR; } },
    { id: 'menu', group: 'rule', type: 'text', need: true, title: '出す予定の食べ物・飲み物', help: '例:焼きそば、コーヒー。まだ決まっていなければ「未定」。', when: sellsFood },
    { id: 'hygiene', group: 'rule', type: 'radio', need: true, title: '食品衛生責任者の資格を持っている方はいますか(ご本人でなくてもかまいません)',
      options: ['いる', '講習を受けている途中', 'いない', 'わからない'], when: sellsFood },
    { id: 'fire', group: 'rule', type: 'radio', need: true, title: '会場で火を使いますか',
      help: 'カセットコンロ・ガス・炭・バーナーなど。電気のホットプレートや電気ケトル、発電機を使う方も「使う」を選んでください(消防への届け出に入ります)。',
      options: ['使う', '使わない', 'まだわからない'], when: usesStage },
    { id: 'fireTools', group: 'rule', type: 'check', need: true, title: '使う道具', options: ['カセットコンロ', 'プロパンガス', '炭', '電気の調理道具', '発電機', 'その他'],
      when: function (a) { return usesStage(a) && a.fire === '使う'; } },
    { id: 'extinguisher', group: 'rule', type: 'radio', need: true, title: '消火器',
      help: '火を使う方は、1店につき業務用の消火器(ABC粉末・10型以上)が要ります。住宅用やスプレー式は使えません。',
      options: ['業務用を持ってくる', 'これから用意する', 'わからない'], when: function (a) { return usesStage(a) && a.fire === '使う'; } },
    { id: 'power', group: 'rule', type: 'radio', need: true, title: '会場で電気を使いますか', options: ['使う', '使わない', 'まだわからない'], when: usesStage },
    { id: 'source', group: 'rule', type: 'radio', need: true, title: '電気は、どこからとりますか',
      help: '会場の電源は数に限りがあります。使えるかどうかは、出店が決まったあとにお知らせします。',
      options: ['発電機を持ってくる', '充電式のポータブル電源を持ってくる', '会場の電源を使いたい', 'まだわからない'],
      when: function (a) { return usesStage(a) && a.power === '使う'; } },

    { id: 'shopName', group: 'who', type: 'text', title: '店名・屋号(出演の方は名義)', help: 'サイトやチラシに載せる名前です。', kind: 'shop', when: usesStage },
    { id: 'shopKana', group: 'who', type: 'text', title: '店名・屋号のふりがな', kind: 'kana', when: function (a) { return usesStage(a) && !!String(a.shopName || '').trim(); } },
    { id: 'name', group: 'who', type: 'text', need: true, title: 'お名前(代表の方)', auto: 'name' },
    { id: 'nameKana', group: 'who', type: 'text', need: true, title: 'お名前のふりがな', kind: 'kana' },
    { id: 'zip', group: 'who', type: 'text', need: true, title: '郵便番号', help: 'ハイフン(-)はあってもなくても大丈夫です。', mode: 'numeric', auto: 'postal-code', kind: 'zip', when: usesStage },
    { id: 'addr', group: 'who', type: 'text', need: true, title: 'ご住所(お店の所在地)', help: '運営が警察に出す届け出に載せるため、伺います。都道府県から書いてください。', auto: 'street-address', kind: 'addr', when: usesStage },
    { id: 'tel', group: 'who', type: 'text', need: true, title: '電話番号', mode: 'tel', auto: 'tel', kind: 'tel' },
    { id: 'mail', group: 'who', type: 'text', need: true, title: 'メールアドレス', help: '内容の控えと、主催からのご連絡をお送りします。', mode: 'email', auto: 'email', kind: 'mail' },
    { id: 'mail2', group: 'who', type: 'text', need: true, title: 'メールアドレス(確かめのため、もう一度)', mode: 'email', auto: 'off', kind: 'mail2', noSave: true },
    { id: 'sns', group: 'who', type: 'text', title: 'InstagramなどのSNS(あれば)', help: '例:@marubimarche', when: usesStage },

    { id: 'idPhoto', group: 'photo', type: 'photo', title: '本人確認書類の写真(表だけ)',
      help: '運転免許証、マイナンバーカードの表など。マイナンバーカードの裏(番号の面)は送らないでください。', when: usesStage },
    { id: 'permitPhoto', group: 'photo', type: 'photo', title: '許可証の写真', help: 'お手元にあれば。無い方は、受付から2週間以内にお送りください。', when: hasPermit },
    { id: 'logo', group: 'pics', type: 'photo', title: 'ロゴの画像', help: 'サイトの出店者一覧に載せます。', noLater: true, when: usesStage },
    // 紹介用の写真は1〜3枚。お願いの言葉は、おてもとソニックの決まり(縦向きでと必ず伝える)に合わせた(2026-12-20 ゴロ決定)
    { id: 'pic1', group: 'pics', type: 'photo', title: 'お店・活動の写真 1枚目', help: PIC_ASK, noLater: true, when: usesStage },
    { id: 'pic2', group: 'pics', type: 'photo', title: 'お店・活動の写真 2枚目', noLater: true, when: function (a) { return usesStage(a) && a.pic1Has; } },
    { id: 'pic3', group: 'pics', type: 'photo', title: 'お店・活動の写真 3枚目', noLater: true, when: function (a) { return usesStage(a) && a.pic2Has; } },

    { id: 'agreeCond', group: 'last', type: 'check', need: true, title: '出店・出演の条件への同意', options: ['上の条件に同意します'], before: 'conditions', when: usesStage },
    { id: 'agree', group: 'last', type: 'check', need: true, title: '個人情報の扱いへの同意', options: ['上の「個人情報の扱い」に同意します'], before: 'privacy' },
    { id: 'show', group: 'last', type: 'check', title: 'サイトやSNSで紹介してよいもの', help: 'チェックした項目だけを紹介します。チェックしなくても送れます。',
      options: ['店名・名義', '出すもの・活動の内容', 'ひとこと紹介', 'SNS', 'ロゴ', 'お店・活動の写真'], when: usesStage },
    { id: 'memo', group: 'last', type: 'area', title: 'その他・聞きたいこと', max: 2000 }
  ];

  // ---- ここから下は、どのイベントでも同じ決まり ----
  function half(s) { return String(s == null ? '' : s).normalize('NFKC').replace(/[‐-―−ー─]/g, '-').trim(); }
  function tidy(q, v) {
    if (Array.isArray(v)) return v;
    if (q.type === 'photo') return v;
    v = String(v == null ? '' : v).replace(q.type === 'area' ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, ' ').trim();
    if (['zip', 'tel', 'mail', 'mail2'].indexOf(q.kind) >= 0) return half(v).replace(/\s/g, '');
    if (q.kind === 'kana') return v.normalize('NFKC').replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
    return v;
  }
  function visible(a) { return QUESTIONS.filter(function (q) { return !q.when || q.when(a); }); }
  function problem(q, a) {
    if (q.type === 'photo') return '';
    var v = tidy(q, a[q.id]);
    if (Array.isArray(v) ? !v.length : !v) {
      return q.need ? (q.type === 'radio' ? '1つ選んでください。' : q.type === 'check' ? 'チェックを入れてください。' : '書いてください。') : '';
    }
    var max = q.max || (q.type === 'area' ? 2000 : 200);
    if (typeof v === 'string' && v.length > max) return max + '字までで書いてください(いまは' + v.length + '字)。';
    if (q.kind === 'zip' && !/^\d{3}-?\d{4}$/.test(v)) return '郵便番号は、7けたの数字で書いてください(例:500-0000)。';
    if (q.kind === 'tel' && !/^0\d{9,10}$/.test(v.replace(/-/g, ''))) return '電話番号は、0から始まる10けたか11けたの数字で書いてください。';
    if (q.kind === 'mail' && !/^[^@\s,;:<>()"]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v)) return 'メールアドレスの形を確かめてください(例:name@example.com)。';
    if (q.kind === 'mail2' && v.toLowerCase() !== tidy({ kind: 'mail' }, a.mail).toLowerCase()) return '上のメールアドレスとちがっています。どちらかを直してください。';
    if (q.kind === 'kana' && !/^[ぁ-ゖー・\s]+$/.test(v)) return 'ひらがなで書いてください。';
    if (q.kind === 'addr' && !/^(北海道|東京都|京都府|大阪府|.{2,3}県)/.test(v)) return '都道府県から書いてください(例:岐阜県岐阜市…)。';
    if (q.kind === 'shop' && (/@.+\./.test(half(v)) || /0\d{1,4}-?\d{1,4}-?\d{3,4}/.test(half(v)))) return '店名だけを書いてください(電話番号やメールアドレスは、ほかの欄に書きます)。';
    return '';
  }
  // 送る答え(見えている質問だけ。途中で選び直した人の古い答えを残さない)。写真は別に送る
  function shown(a) {
    var out = {};
    visible(a).forEach(function (q) { if (!q.noSave && q.type !== 'photo') out[q.id] = tidy(q, a[q.id]); });
    if (out.permitCar !== undefined) { out.permit = out.permitCar; delete out.permitCar; } // 台帳では同じ「許可」の列に入れる
    out.fee = fee(a);
    return out;
  }
  var api = { EVENT: EVENT, GROUPS: GROUPS, QUESTIONS: QUESTIONS, visible: visible, problem: problem, tidy: tidy, shown: shown,
              fee: fee, feeText: feeText, usesStage: usesStage, hasPermit: hasPermit, isHelp: isHelp, PIC_ASK: PIC_ASK };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ENTRY = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
