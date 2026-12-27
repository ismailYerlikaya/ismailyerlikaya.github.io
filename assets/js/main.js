(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
  };

  // Lowercase + strip Turkish diacritics so "İ", "ı", "ş"… match their ASCII forms.
  function norm(s) {
    return String(s || '').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function rafThrottle(fn) {
    var queued = false;
    return function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fn(); });
    };
  }

  /* Theme ----------------------------------------------------------------- */
  function setTheme(next) {
    root.setAttribute('data-theme', next);
    store.set('iy-theme', next);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#08090b' : '#f6f6f2');
  }
  function toggleTheme() { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }
  $$('[data-theme-toggle]').forEach(function (b) { b.addEventListener('click', toggleTheme); });

  if (isMac) $$('[data-mod]').forEach(function (k) { k.textContent = '⌘'; });

  /* Header ---------------------------------------------------------------- */
  var header = $('.site-header');
  var navToggle = $('.nav-toggle');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', rafThrottle(onScroll), { passive: true });
  }
  function setNav(open) {
    if (!navToggle || !header) return;
    navToggle.setAttribute('aria-expanded', String(open));
    header.classList.toggle('nav-open', open);
    document.body.classList.toggle('no-scroll', open);
  }
  if (navToggle) {
    navToggle.addEventListener('click', function () { setNav(navToggle.getAttribute('aria-expanded') !== 'true'); });
    $$('.primary-nav a').forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
    window.matchMedia('(min-width: 881px)').addEventListener('change', function (e) { if (e.matches) setNav(false); });
  }

  /* Toast + clipboard ----------------------------------------------------- */
  var toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 1900);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); } catch (e) { reject(e); }
      ta.remove();
    });
  }
  function copyFailed() { toast('Kopyalanamadı'); }
  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      copyText(btn.getAttribute('data-copy')).then(function () {
        toast(btn.getAttribute('data-copy-msg') || 'Panoya kopyalandı');
      }, copyFailed);
    });
  });
  $$('[data-copy-url]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      copyText(location.href.split('#')[0]).then(function () { toast('Bağlantı kopyalandı'); }, copyFailed);
    });
  });
  $$('[data-top]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* Scramble text --------------------------------------------------------- */
  var GLYPHS = '!<>-_\\/[]{}=+*^?#$%&01';
  function scramble(el) {
    var final = el.getAttribute('data-text') || el.textContent;
    el.setAttribute('data-text', final);
    if (reduceMotion) { el.textContent = final; return; }
    var frames = Math.min(42, 16 + final.length);
    var frame = 0;
    (function step() {
      var revealed = Math.floor((frame / frames) * final.length);
      var out = '';
      for (var i = 0; i < final.length; i++) {
        var ch = final.charAt(i);
        out += (i < revealed || ch === ' ' || ch === '/') ? ch : GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
      }
      el.textContent = out;
      if (frame++ < frames) requestAnimationFrame(step); else el.textContent = final;
    }());
  }

  /* Reveal on scroll ------------------------------------------------------ */
  var revealEls = $$('[data-reveal], [data-scramble]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('is-in');
        if (el.hasAttribute('data-scramble')) scramble(el);
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }
  root.classList.add('reveal-ready');

  /* Pointer spotlight ----------------------------------------------------- */
  if (window.matchMedia('(hover: hover)').matches) {
    $$('.spot, [data-spot-area]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
      if (el.hasAttribute('data-spot-area')) {
        el.addEventListener('pointerleave', function () {
          el.style.setProperty('--mx', '-999px');
          el.style.setProperty('--my', '-999px');
        });
      }
    });
  }

  /* Hero terminal --------------------------------------------------------- */
  var term = $('[data-term]');
  if (term) {
    var lines = $$('.term-line', term);
    if (reduceMotion) {
      lines.forEach(function (l) { l.classList.add('is-shown'); });
    } else {
      var idx = 0;
      var next = function () {
        if (idx >= lines.length) return;
        var line = lines[idx++];
        var cmd = $('[data-type]', line);
        line.classList.add('is-shown');
        if (!cmd) { setTimeout(next, 90); return; }
        var text = cmd.textContent;
        var c = 0;
        cmd.textContent = '';
        line.classList.add('is-active');
        var type = function () {
          cmd.textContent = text.slice(0, ++c);
          if (c < text.length) setTimeout(type, 32 + Math.random() * 48);
          else setTimeout(function () { line.classList.remove('is-active'); next(); }, 300);
        };
        setTimeout(type, 420);
      };
      setTimeout(next, 650);
    }
  }

  /* Article: progress, TOC, anchors, code blocks, tables, images ---------- */
  var article = $('[data-progress]');
  var bar = $('.progress span');
  if (article && bar) {
    var updateBar = function () {
      var r = article.getBoundingClientRect();
      var total = r.height - window.innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
      bar.style.transform = 'scaleX(' + p + ')';
    };
    updateBar();
    window.addEventListener('scroll', rafThrottle(updateBar), { passive: true });
    window.addEventListener('resize', rafThrottle(updateBar));
  }

  function slugify(s) {
    return norm(s).replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 64) || 'bolum';
  }

  var source = $('[data-toc-source]');
  var toc = $('[data-toc]');
  if (source) {
    var heads = $$('h2, h3', source).filter(function (h) { return h.textContent.trim(); });
    // kramdown keeps Turkish characters in ids (#i̇stismar); rewrite them to ASCII for clean links.
    var used = {};
    heads.forEach(function (h) {
      if (!h.id || /[^\x00-\x7F]/.test(h.id)) h.id = slugify(h.textContent);
      var base = h.id;
      for (var n = 2; used[h.id]; n++) h.id = base + '-' + n;
      used[h.id] = true;
    });
    if (location.hash) {
      // A malformed hash (#%) makes decodeURIComponent throw; it must not stop the rest of the script.
      var hashId = location.hash.slice(1);
      try { hashId = decodeURIComponent(hashId); } catch (e) { /* use the raw value */ }
      var target = document.getElementById(hashId) || document.getElementById(slugify(hashId));
      if (target) target.scrollIntoView({ behavior: 'instant' });
    }

    if (toc) {
      if (heads.filter(function (h) { return h.tagName === 'H2'; }).length < 2) {
        toc.hidden = true;
      } else {
        var list = $('ol', toc);
        var links = heads.map(function (h) {
          var li = document.createElement('li');
          li.className = 'toc-' + h.tagName.toLowerCase();
          var a = document.createElement('a');
          a.href = '#' + h.id;
          a.textContent = h.textContent.trim();
          li.appendChild(a);
          list.appendChild(li);
          return a;
        });
        var spy = function () {
          var current = 0;
          for (var i = 0; i < heads.length; i++) {
            if (heads[i].getBoundingClientRect().top - 140 <= 0) current = i; else break;
          }
          links.forEach(function (a, i) { a.classList.toggle('is-active', i === current); });
        };
        spy();
        window.addEventListener('scroll', rafThrottle(spy), { passive: true });
        var mq = window.matchMedia('(max-width: 1080px)');
        var syncOpen = function () { toc.open = !mq.matches; };
        syncOpen();
        mq.addEventListener('change', syncOpen);
        list.addEventListener('click', function () { if (mq.matches) toc.open = false; });
      }
    }

    heads.forEach(function (h) {
      var a = document.createElement('a');
      a.className = 'h-anchor';
      a.href = '#' + h.id;
      a.setAttribute('aria-label', 'Bu başlığın bağlantısı');
      a.textContent = '#';
      a.addEventListener('click', function () {
        copyText(location.href.split('#')[0] + '#' + h.id).then(function () { toast('Başlık bağlantısı kopyalandı'); }, copyFailed);
      });
      h.appendChild(a);
    });
  }

  var LANGS = { js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', py: 'Python', python: 'Python', sh: 'Shell', bash: 'Bash', shell: 'Shell', console: 'Terminal', php: 'PHP', sql: 'SQL', http: 'HTTP', html: 'HTML', xml: 'XML', json: 'JSON', yaml: 'YAML', yml: 'YAML', text: 'Text', plaintext: 'Text', powershell: 'PowerShell', ps1: 'PowerShell', go: 'Go', java: 'Java', c: 'C', cpp: 'C++', ruby: 'Ruby', diff: 'Diff', css: 'CSS', nginx: 'Nginx', apache: 'Apache' };
  $$('.prose pre').forEach(function (pre) {
    var box = pre.closest('.highlighter-rouge');
    if (!box) {
      box = document.createElement('div');
      box.className = 'codeblock';
      pre.parentNode.insertBefore(box, pre);
      box.appendChild(pre);
    }
    if ($('.code-head', box)) return;
    pre.tabIndex = 0; // lets keyboard users scroll long lines
    var m = (box.className + ' ' + (($('code', pre) || pre).className || '')).match(/language-([\w+-]+)/);
    var key = m ? m[1].toLowerCase() : 'text';
    var head = document.createElement('div');
    head.className = 'code-head';
    head.innerHTML = '<span class="lang">' + esc((LANGS[key] || key).toUpperCase()) + '</span>' +
      '<button class="copy-btn" type="button" aria-label="Kodu kopyala"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg><span>Kopyala</span></button>';
    box.insertBefore(head, box.firstChild);
    var btn = $('.copy-btn', head);
    var label = $('span', btn);
    btn.addEventListener('click', function () {
      var code = $('code', pre) || pre;
      copyText(code.innerText.replace(/\n$/, '')).then(function () {
        btn.classList.add('is-copied');
        label.textContent = 'Kopyalandı';
        setTimeout(function () { btn.classList.remove('is-copied'); label.textContent = 'Kopyala'; }, 1600);
      }, copyFailed);
    });
  });

  $$('.prose table').forEach(function (t) {
    if (t.parentNode.classList.contains('table-wrap')) return;
    var w = document.createElement('div');
    w.className = 'table-wrap';
    t.parentNode.insertBefore(w, t);
    w.appendChild(t);
  });

  var zoomables = $$('.prose img').filter(function (img) { return !img.closest('a'); });
  if (zoomables.length && typeof HTMLDialogElement === 'function') {
    var lb = document.createElement('dialog');
    lb.className = 'lightbox';
    lb.innerHTML = '<img alt="">';
    document.body.appendChild(lb);
    var big = $('img', lb);
    zoomables.forEach(function (img) {
      img.addEventListener('click', function () {
        big.src = img.currentSrc || img.src;
        big.alt = img.alt;
        lb.showModal();
      });
    });
    lb.addEventListener('click', function () { lb.close(); });
  }

  /* Archive filters ------------------------------------------------------- */
  $$('[data-filter-scope]').forEach(function (scope) {
    var chips = $$('[data-filter]', scope);
    var input = $('[data-filter-input]', scope);
    var items = $$('[data-item]', scope);
    var empty = $('[data-empty]', scope);
    var cat = 'all';
    var tokens = [];
    items.forEach(function (it) { it._hay = norm(it.getAttribute('data-search')); });
    var apply = function () {
      var shown = 0;
      items.forEach(function (it) {
        var ok = (cat === 'all' || it.getAttribute('data-category') === cat) &&
          tokens.every(function (t) { return it._hay.indexOf(t) !== -1; });
        it.hidden = !ok;
        if (ok) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    };
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        cat = chip.getAttribute('data-filter');
        chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        apply();
      });
    });
    if (input) {
      input.addEventListener('input', function () {
        tokens = norm(input.value).split(/\s+/).filter(Boolean);
        apply();
      });
    }
  });

  /* Clock + 404 path ------------------------------------------------------ */
  var clocks = $$('[data-clock]');
  if (clocks.length && window.Intl) {
    var fmt = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
    var tick = function () {
      var t = fmt.format(new Date());
      clocks.forEach(function (c) { c.textContent = t; });
    };
    tick();
    setInterval(tick, 15000);
  }
  $$('[data-path]').forEach(function (el) { el.textContent = location.pathname; });

  /* Command palette ------------------------------------------------------- */
  var dlg = $('#cmdk');
  if (!dlg || typeof dlg.showModal !== 'function') return;

  var input = $('input', dlg);
  var listEl = $('.cmdk-list', dlg);
  var icons = {};
  var tpl = $('#cmdk-icons');
  if (tpl) $$('[data-kind]', tpl.content).forEach(function (n) { icons[n.getAttribute('data-kind')] = n.innerHTML; });

  var email = dlg.getAttribute('data-email');
  var actions = [
    { kind: 'action', group: 'Eylemler', title: 'Temayı değiştir', meta: 'karanlık / aydınlık', run: toggleTheme },
    { kind: 'action', group: 'Eylemler', title: 'Sayfa bağlantısını kopyala', meta: 'url', run: function () { copyText(location.href.split('#')[0]).then(function () { toast('Bağlantı kopyalandı'); }, copyFailed); } }
  ];
  if (email) actions.push({ kind: 'action', group: 'Eylemler', title: 'E-posta adresini kopyala', meta: email, run: function () { copyText(email).then(function () { toast('E-posta adresi kopyalandı'); }, copyFailed); } });

  var GROUP_ORDER = ['Son içerik', 'Write-ups', 'Research', 'Blog', 'Sayfalar', 'Eylemler'];
  var GROUP_LABELS = { 'Son içerik': 'SON İÇERİK', 'Write-ups': 'WRITE-UPS', 'Research': 'RESEARCH', 'Blog': 'BLOG', 'Sayfalar': 'SAYFALAR', 'Eylemler': 'EYLEMLER' };
  var data = null;
  var results = [];
  var active = 0;
  var tokensNow = [];

  function prep(item) {
    item.hay = norm([item.title, item.meta, item.text].join(' '));
    item.ntitle = norm(item.title);
    return item;
  }
  function load() {
    if (data) return Promise.resolve(data);
    return fetch(dlg.getAttribute('data-index'), { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (json) {
        var map = function (arr, kind, group) {
          return (arr || []).map(function (d) { d.kind = kind; d.group = group; return prep(d); });
        };
        data = {
          content: map(json.labs, 'lab', 'Write-ups').concat(map(json.research, 'research', 'Research'), map(json.posts, 'post', 'Blog')),
          pages: map(json.pages, 'page', 'Sayfalar'),
          actions: actions.map(prep)
        };
        return data;
      })
      .catch(function () {
        data = { content: [], pages: [], actions: actions.map(prep) };
        return data;
      });
  }

  function search(q) {
    tokensNow = norm(q).split(/\s+/).filter(Boolean);
    if (!tokensNow.length) {
      var recent = data.content.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); })
        .slice(0, 5).map(function (d) { return Object.assign({}, d, { group: 'Son içerik' }); });
      return recent.concat(data.pages, data.actions);
    }
    var all = data.content.concat(data.pages, data.actions);
    return all.map(function (item) {
      if (!tokensNow.every(function (t) { return item.hay.indexOf(t) !== -1; })) return null;
      var score = 0;
      tokensNow.forEach(function (t) {
        var at = item.ntitle.indexOf(t);
        score += at === 0 ? 4 : at > 0 ? 2 : 1;
      });
      return { item: item, score: score };
    }).filter(Boolean).sort(function (a, b) {
      var g = GROUP_ORDER.indexOf(a.item.group) - GROUP_ORDER.indexOf(b.item.group);
      return g || b.score - a.score;
    }).map(function (x) { return x.item; });
  }

  function highlight(title) {
    var n = norm(title);
    if (n.length !== title.length || !tokensNow.length) return esc(title);
    var marks = new Array(title.length).fill(false);
    tokensNow.forEach(function (t) {
      var at = n.indexOf(t);
      while (at !== -1) {
        for (var i = at; i < at + t.length; i++) marks[i] = true;
        at = n.indexOf(t, at + t.length);
      }
    });
    var out = '';
    var open = false;
    for (var i = 0; i < title.length; i++) {
      if (marks[i] && !open) { out += '<mark>'; open = true; }
      if (!marks[i] && open) { out += '</mark>'; open = false; }
      out += esc(title.charAt(i));
    }
    return out + (open ? '</mark>' : '');
  }

  function setActive(i) {
    var opts = $$('.cmdk-item', listEl);
    if (!opts.length) return;
    active = (i + opts.length) % opts.length;
    opts.forEach(function (o, k) { o.setAttribute('aria-selected', String(k === active)); });
    opts[active].scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', opts[active].id);
  }

  function choose(item, newTab) {
    if (item.run) { dlg.close(); item.run(); return; }
    if (newTab) window.open(item.url, '_blank', 'noopener');
    else window.location.href = item.url;
  }

  function render(q) {
    results = search(q).slice(0, 40);
    listEl.innerHTML = '';
    if (!results.length) {
      listEl.innerHTML = '<p class="cmdk-empty">“' + esc(q) + '” için sonuç bulunamadı.</p>';
      input.removeAttribute('aria-activedescendant');
      return;
    }
    var frag = document.createDocumentFragment();
    var lastGroup = null;
    results.forEach(function (item, i) {
      if (item.group !== lastGroup) {
        var g = document.createElement('div');
        g.className = 'cmdk-group';
        g.textContent = GROUP_LABELS[item.group] || item.group;
        frag.appendChild(g);
        lastGroup = item.group;
      }
      var el = document.createElement(item.url ? 'a' : 'button');
      el.className = 'cmdk-item';
      el.id = 'cmdk-opt-' + i;
      el.setAttribute('role', 'option');
      if (item.url) el.href = item.url; else el.type = 'button';
      el.innerHTML = '<span class="ci-icon">' + (icons[item.kind] || '') + '</span>' +
        '<span class="ci-body"><span class="ci-title">' + highlight(item.title) + '</span>' +
        (item.meta ? '<span class="ci-meta">' + esc(item.meta) + '</span>' : '') + '</span>' +
        '<span class="ci-go" aria-hidden="true">↵</span>';
      el.addEventListener('mousemove', function () { if (active !== i) setActive(i); });
      el.addEventListener('click', function (e) {
        if (item.url && (e.metaKey || e.ctrlKey || e.shiftKey)) return;
        e.preventDefault();
        choose(item, false);
      });
      frag.appendChild(el);
    });
    listEl.appendChild(frag);
    setActive(0);
  }

  function openPalette() {
    if (dlg.open) return;
    setNav(false);
    input.value = '';
    dlg.showModal();
    input.focus();
    load().then(function () { render(input.value); });
  }

  $$('[data-cmdk-open]').forEach(function (b) { b.addEventListener('click', openPalette); });
  input.addEventListener('input', function () { if (data) render(input.value); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter' && results[active]) { e.preventDefault(); choose(results[active], e.metaKey || e.ctrlKey); }
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    if ((e.metaKey || e.ctrlKey) && k === 'k') {
      e.preventDefault();
      if (dlg.open) dlg.close(); else openPalette();
      return;
    }
    if (e.key === 'Escape' && header && header.classList.contains('nav-open')) { setNav(false); return; }
    var t = e.target;
    var typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (e.key === '/' && !typing && !dlg.open) { e.preventDefault(); openPalette(); }
  });
}());
