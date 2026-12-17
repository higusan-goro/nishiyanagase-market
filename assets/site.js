// site-data.js の情報を、各ページに差し込む(ふだんは直さなくてよい)
(function(root){
  // ページの中の data-site="名前" の所に入る文字。tools/check.mjs も同じものを使って点検する
  function texts(s){
    var e=s.event, d=e.date.split('-').map(Number);
    var w='日月火水木金土'.charAt(new Date(Date.UTC(d[0],d[1]-1,d[2])).getUTCDay());
    var md=d[1]+'月'+d[2]+'日', day=d[0]+'年'+md;
    return {
      no:e.no, day:day, week:'('+w+')', year:String(d[0]), month:String(d[1]), date:String(d[2]),
      full:day+'('+w+')'+e.status,
      tag:e.season+(e.status?'・開催'+e.status:''),
      status:e.status, wait:e.status?'日にちが確定したら、このページでお知らせします':'',
      season:e.season, time:e.time, place:e.place, organizer:s.organizer, representative:s.representative
    };
  }
  var CATS={food:'おいしいもの',craft:'手仕事と、買いもの',taiken:'やってみる',uranai:'占ってもらう',stage:'音楽とパフォーマンス'};
  // Googleカレンダーの登録画面のURL
  function calendar(s){
    var e=s.event, d=e.date.replace(/-/g,''), q=encodeURIComponent, t=e.time.match(/\d+:\d+/g).map(function(x){ return ('0'+x.replace(':','')).slice(-4)+'00'; });
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+q('西柳ケ瀬ストリートマーケット '+e.no+(e.status?'('+e.status+')':''))+
      '&dates='+d+'T'+t[0]+'/'+d+'T'+t[1]+'&ctz=Asia/Tokyo&location='+q(e.place)+'&details='+q(SITE_URL);
  }
  var SITE_URL='https://higusan-goro.github.io/nishiyanagase-market/';
  // お知らせを出すかどうか。today は「年-月-日」
  function notice(s,today){ return s.noticeUntil&&today>s.noticeUntil ? '' : s.notice; }

  if(typeof module!=='undefined'){ module.exports={texts:texts,notice:notice,calendar:calendar,cats:CATS}; return; }
  var S=root.SITE, doc=root.document;
  if(!S) return;
  var base=doc.currentScript.getAttribute('src').replace('assets/site.js','');
  var T=texts(S);
  doc.querySelectorAll('[data-site]').forEach(function(el){
    var v=T[el.getAttribute('data-site')];
    if(v!==undefined&&el.textContent!==v) el.textContent=v;
  });

  var g=doc.getElementById('gcal');
  if(g){ g.href=calendar(S); g.target='_blank'; g.rel='noopener'; }

  // お知らせの帯。日付は、見ている人の場所によらず日本の日付で比べる
  var msg=notice(S,new Date(Date.now()+9*3600000).toISOString().slice(0,10));
  if(msg){
    var band=make('p','notice');
    band.setAttribute('role','status');
    band.appendChild(make('b','','お知らせ'));
    band.appendChild(make('span','',msg));
    var main=doc.querySelector('main');
    main.insertBefore(band,main.firstChild);
  }

  // 出店者を、ジャンルごとに並べる。1件でも入ったら欄を出す
  var shops=doc.getElementById('shops');
  if(shops&&S.shops.length){
    Object.keys(CATS).forEach(function(cat){
      var list=S.shops.filter(function(s){ return s.cat===cat; });
      if(!list.length) return;
      shops.appendChild(make('h4','',CATS[cat]));
      var ul=shops.appendChild(make('ul','shops'));
      list.forEach(function(s){ ul.appendChild(make('li')).appendChild(shopRow(s)); });
    });
    shops.hidden=false;
  }
  function shopRow(s){
    var row=make(s.url?'a':'div');
    if(s.url){ row.href=s.url; row.target='_blank'; row.rel='noopener'; }
    if(s.logo){ var lg=picture(s.logo,''); lg.className='lg'; row.className='has-logo'; row.appendChild(lg); }
    var nm=make('span','nm',s.name);
    if(s.kana) nm.appendChild(make('small','',s.kana));
    row.appendChild(nm);
    if(s.url) row.appendChild(make('span','ig',s.url.indexOf('instagram.com')>0?'Instagram':'ホームページ'));
    row.appendChild(make('span','desc',s.desc+(s.text?'。'+s.text:'')));
    return row;
  }

  // 協賛。1件でも入ったら欄を出す
  var thanks=doc.getElementById('thanks');
  if(thanks&&S.sponsors.length){
    var rows={large:thanks.querySelector('.is-l'),logo:thanks.querySelector('.is-m'),name:thanks.querySelector('.sponsor-names')};
    S.sponsors.forEach(function(p){
      // ロゴがまだ届いていない方は、お名前の文字で出す
      var li=(p.logo&&rows[p.size]||rows.name).appendChild(make('li'));
      if(p.logo&&p.size!=='name') li.appendChild(picture(p.logo,p.name)); else li.textContent=p.name;
    });
    Object.keys(rows).forEach(function(k){ rows[k].hidden=!rows[k].children.length; });
    thanks.hidden=false;
  }

  function make(tag,cls,text){ var el=doc.createElement(tag); if(cls) el.className=cls; if(text) el.textContent=text; return el; }
  function picture(src,alt){ var i=make('img'); i.src=base+src; i.alt=alt; i.loading='lazy'; return i; }
})(typeof window!=='undefined'?window:globalThis);
