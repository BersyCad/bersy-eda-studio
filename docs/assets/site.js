// The site works without this file; it adds the newest version, the search, the tabs and the large pictures.
(function () {
  'use strict';
  var page = document, tr = page.documentElement.lang === 'tr';
  function say(a, b) { return tr ? a : b; }
  function all(q, e) { return Array.prototype.slice.call((e || page).querySelectorAll(q)); }
  function one(q, e) { return (e || page).querySelector(q); }
  function kept(value) {
    try { if (value) localStorage.setItem('language', value); return localStorage.getItem('language'); } catch (e) { return null; }
  }

  // A page in the other language than the browser's says so, until the visitor chooses. It does not lead there by itself:
  // a search engine would never see the Turkish pages.
  var other = one('[data-language]');
  if (other) {
    other.addEventListener('click', function () { kept(other.dataset.language); });
    if (!kept() && /^tr/i.test(navigator.language || '') !== tr) {
      var offer = page.createElement('p'), to = page.createElement('a'), stay = page.createElement('button');
      offer.className = 'offer'; offer.lang = other.lang;
      to.href = other.href; to.textContent = tr ? 'This page is also in English' : 'Bu sayfanın Türkçesi var';
      to.addEventListener('click', function () { kept(other.dataset.language); });
      stay.type = 'button'; stay.textContent = tr ? 'Türkçe kalsın' : 'Stay in English'; stay.lang = tr ? 'tr' : 'en';
      stay.addEventListener('click', function () { kept(tr ? 'tr' : 'en'); offer.remove(); });
      offer.appendChild(to); offer.appendChild(stay);
      page.body.insertBefore(offer, one('.bar'));
    }
  }

  var burger = one('.burger'), nav = one('#nav');
  burger.addEventListener('click', function () { burger.setAttribute('aria-expanded', String(nav.classList.toggle('open'))); });

  // Tabs of the front page
  all('[data-tabs]').forEach(function (box) {
    var tabs = all('[role=tab]', box);
    function show(n) {
      tabs.forEach(function (t, i) {
        t.setAttribute('aria-selected', String(i === n));
        t.tabIndex = i === n ? 0 : -1;
        t.classList.toggle('past', i < n);
        page.getElementById(t.getAttribute('aria-controls')).hidden = i !== n;
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(i); });
      t.addEventListener('keydown', function (e) {
        var to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
        if (to < 0 || to >= tabs.length) return;
        e.preventDefault(); show(to); tabs[to].focus();
      });
    });
    show(0);
  });

  // The newest version is asked from GitHub when the front page is opened, so nothing changes here with a new one.
  if (one('[data-facts]')) fetch('https://api.github.com/repos/BersyCad/bersy-eda-studio/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
    .then(function (r) { return r.ok ? r.json() : null; }).then(function (r) {
      if (!r) return;
      var version = String(r.tag_name || '').replace(/^v/, ''), facts = [say('Sürüm ', 'Version ') + version];
      var setup = (r.assets || []).filter(function (a) { return /setup\.exe$/i.test(a.name); })[0];
      if (setup) {
        facts.push(Math.round(setup.size / 1048576) + ' MB');
        if (/^https:\/\/github\.com\/BersyCad\//.test(setup.browser_download_url)) all('[data-get]').forEach(function (a) { a.href = setup.browser_download_url; });
        var sum = /^sha256:([0-9a-f]{64})$/.exec(setup.digest || '');
        if (sum) { one('[data-sum] code').textContent = sum[1]; one('[data-sum]').hidden = false; }
      }
      if (r.published_at) facts.push(new Date(r.published_at).toLocaleDateString(tr ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }));
      one('[data-facts]').textContent = facts.join(' · ');
      if (!tr) return; // the notes are written in Turkish
      var list = one('.news');
      String(r.body || '').split(/\r?\n/).forEach(function (line) {
        var item = /^\s*[-*]\s+(.*)$/.exec(line);
        if (!item || list.children.length >= 10) return;
        var li = page.createElement('li');
        li.textContent = item[1].replace(/\*\*|`/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
        list.appendChild(li);
      });
      one('[data-version]').textContent = version;
      one('[data-news]').hidden = !list.children.length;
    }).catch(function () {});

  // Large pictures
  var view = null;
  all('.zoom').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || !window.HTMLDialogElement) return;
      e.preventDefault();
      if (!view) {
        view = page.createElement('dialog'); view.className = 'view';
        view.appendChild(page.createElement('img')); view.appendChild(page.createElement('p'));
        var close = page.createElement('button'); close.type = 'button'; close.textContent = say('Kapat', 'Close'); view.appendChild(close);
        view.addEventListener('click', function () { view.close(); });
        page.body.appendChild(view);
      }
      var img = one('img', a);
      one('img', view).src = a.href; one('img', view).alt = img.alt; one('p', view).textContent = img.alt;
      view.showModal();
    });
  });

  // Documentation: topics folded on a small screen, the present heading in the margin
  var pages = one('.pages');
  if (pages) {
    pages.open = window.matchMedia('(min-width: 981px)').matches;
    var here = one('[aria-current]', pages);
    if (here && pages.scrollHeight > pages.clientHeight) pages.scrollTop = here.offsetTop - pages.offsetTop - pages.clientHeight / 2;
  }
  var marks = all('.toc a');
  if (marks.length && window.IntersectionObserver) {
    var heads = marks.map(function (a) { return page.getElementById(a.getAttribute('href').slice(1)); });
    var at = function () {
      var n = -1;
      heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < 160) n = i; });
      marks.forEach(function (a, i) { a.classList.toggle('at', i === Math.max(n, 0)); });
    };
    var watch = new IntersectionObserver(at, { rootMargin: '-150px 0px -40% 0px' });
    heads.forEach(function (h) { if (h) watch.observe(h); });
    at();
  }

  // Search
  var field = one('#q'), found = one('#found'), index = null, wanted = null;
  if (!field) return;
  function plain(s) {
    return s.replace(/[İI]/g, function (c) { return c === 'İ' ? 'i' : 'i'; }).toLowerCase().replace(/[ıîğüûşöçâ]/g, function (c) { return { 'ı': 'i', 'î': 'i', 'ğ': 'g', 'ü': 'u', 'û': 'u', 'ş': 's', 'ö': 'o', 'ç': 'c', 'â': 'a' }[c]; });
  }
  function load() {
    if (wanted) return wanted;
    wanted = fetch('/assets/search-' + (tr ? 'tr' : 'en') + '.json').then(function (r) { return r.json(); }).then(function (list) {
      index = list.map(function (e) { return { e: e, p: plain(e.p), h: plain(e.h), x: plain(e.x) }; });
    }).catch(function () { wanted = null; });
    return wanted;
  }
  function marked(text, words) {
    var low = plain(text), from = -1;
    words.forEach(function (w) { var n = low.indexOf(w); if (n >= 0 && (from < 0 || n < from)) from = n; });
    from = Math.max(0, from - 40);
    if (from) from = text.indexOf(' ', from) + 1;
    var part = text.slice(from, from + 150), lowPart = low.slice(from, from + 150), out = page.createElement('span'), i = 0;
    while (i < part.length) {
      var next = -1, length = 0;
      words.forEach(function (w) { var n = lowPart.indexOf(w, i); if (n >= 0 && (next < 0 || n < next)) { next = n; length = w.length; } });
      if (next < 0) { out.appendChild(page.createTextNode(part.slice(i))); break; }
      out.appendChild(page.createTextNode(part.slice(i, next)));
      var m = page.createElement('mark'); m.textContent = part.slice(next, next + length); out.appendChild(m);
      i = next + length;
    }
    if (from) out.insertBefore(page.createTextNode('… '), out.firstChild);
    return out;
  }
  function search() {
    var words = plain(field.value).split(/\s+/).filter(function (w) { return w.length > 1; });
    if (!words.length) { found.hidden = true; return; }
    load().then(function () {
      if (!index) return;
      var hits = index.map(function (r) {
        var points = 0;
        for (var i = 0; i < words.length; i++) {
          var w = words[i], p = (r.p.indexOf(w) >= 0 ? 6 : 0) + (r.h.indexOf(w) >= 0 ? 5 : 0) + Math.min(3, r.x.split(w).length - 1);
          if (!p) return null;
          points += p;
        }
        return { r: r, n: points };
      }).filter(Boolean).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
      found.textContent = '';
      hits.forEach(function (hit) {
        var a = page.createElement('a'), b = page.createElement('b');
        a.href = hit.r.e.u; b.textContent = hit.r.e.p + (hit.r.e.h ? ' › ' + hit.r.e.h : '');
        a.appendChild(b); a.appendChild(marked(hit.r.e.x, words)); found.appendChild(a);
      });
      if (!hits.length) { var none = page.createElement('p'); none.textContent = say('Bu sözcüklerle bir şey bulunamadı. Daha kısa ya da İngilizce komut adıyla deneyin.', 'Nothing found with these words. Try fewer words or the name of the command.'); found.appendChild(none); }
      found.hidden = false;
    });
  }
  field.addEventListener('focus', load);
  field.addEventListener('input', search);
  field.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { found.hidden = true; }
    if (e.key === 'ArrowDown' && one('a', found)) { e.preventDefault(); one('a', found).focus(); }
    if (e.key === 'Enter' && one('a', found) && !found.hidden) { e.preventDefault(); location.href = one('a', found).href; }
  });
  found.addEventListener('keydown', function (e) {
    var a = page.activeElement;
    if (e.key === 'ArrowDown' && a.nextElementSibling) { e.preventDefault(); a.nextElementSibling.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (a.previousElementSibling || field).focus(); }
    if (e.key === 'Escape') { found.hidden = true; field.focus(); }
  });
  page.addEventListener('click', function (e) { if (!e.target.closest('.search')) found.hidden = true; });
})();
