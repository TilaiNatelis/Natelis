/* ==========================================================================
   Recherche prédictive Navélie
   --------------------------------------------------------------------------
   S'attache à tout formulaire portant data-nat-ps (en-tête, page de
   recherche). À la première frappe, charge l'index du catalogue
   (/collections/all?view=nat-index), puis filtre DANS LE NAVIGATEUR : aucune
   requête réseau par touche, et des résultats précis.

   Précision : un produit n'est proposé que si CHAQUE mot de la requête
   (hors mots vides) se retrouve en début de mot dans son titre, sa gamme, ses
   tags ou son type — ou dans un synonyme (« dormir » -> sommeil). Les accents
   et le pluriel sont ignorés (« vitamines » = « vitamine »). Les descriptions
   ne sont PAS lues : c'est ce qui faisait remonter tout le catalogue.

   Clavier : flèches haut/bas, Entrée pour ouvrir, Échap pour fermer.
   ========================================================================== */
(function () {
  'use strict';

  var COMBINING = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g');
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .normalize('NFD').replace(COMBINING, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function words(s) { var n = norm(s); return n ? n.split(' ') : []; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var STOP = {};
  ('de la le les des du et ou pour a au aux en un une mon ma mes je j l avec sans sur par ' +
   'que qui plus moins me m se s ce cet cette').split(' ').forEach(function (w) { STOP[w] = 1; });
  function stem(w) { return (w.length > 3 && /[sx]$/.test(w)) ? w.slice(0, -1) : w; }

  var SYN = [];
  function parseSyn(str) {
    SYN = String(str || '').split(';').map(function (e) {
      var kv = e.split('='), k = (kv[0] || '').trim();
      return k ? { k: k, alts: (kv[1] || '').trim().split(/\s+/).filter(Boolean) } : null;
    }).filter(Boolean);
  }

  /* Requête -> groupes : un groupe par mot, contenant le mot et ses synonymes.
     Tous les groupes doivent trouver une correspondance. Les mots d'une lettre
     (« vitamine c ») ne filtrent pas : ils servent seulement au classement. */
  function parse(q) {
    var req = [], opt = [];
    words(q).forEach(function (w) {
      if (STOP[w]) return;
      if (w.length < 2) { opt.push(w); return; }
      var st = stem(w), members = [st];
      SYN.forEach(function (e) {
        var k = e.k;
        if (st === k || (k.length >= 4 && st.indexOf(k) === 0) || (st.length >= 4 && k.indexOf(st) === 0)) {
          members = members.concat(e.alts);
        }
      });
      req.push(members);
    });
    return { req: req, opt: opt };
  }

  // 2 : le mot lui-même ; 1 : un synonyme ; 0 : rien
  function hit(ws, members) {
    var best = 0;
    for (var i = 0; i < ws.length; i++) {
      for (var j = 0; j < members.length; j++) {
        if (ws[i].indexOf(members[j]) === 0) { if (j === 0) return 2; best = 1; }
      }
    }
    return best;
  }

  function score(fields, G) {
    if (!G.req.length) return 0;
    var total = 0;
    for (var g = 0; g < G.req.length; g++) {
      var best = 0;
      for (var f = 0; f < fields.length; f++) {
        var h = hit(fields[f].ws, G.req[g]);
        if (h) best = Math.max(best, fields[f].w * (h === 2 ? 1 : 0.6));
      }
      if (!best) return 0;
      total += best;
    }
    // bonus : le titre commence par le premier mot ; lettre isolée (vitamine « c »)
    var t = fields[0].ws;
    if (t.length && t[0].indexOf(G.req[0][0]) === 0) total += 3;
    G.opt.forEach(function (o) {
      if (t.some(function (w) { return w.indexOf(o) === 0 && w.length <= 3; })) total += 6;
    });
    return total;
  }

  function rank(list, fieldsOf, G, max) {
    return list.map(function (it) { return { it: it, s: score(fieldsOf(it), G) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s || a.it.t.localeCompare(b.it.t, 'fr'); })
      .slice(0, max).map(function (x) { return x.it; });
  }

  // mots du titre mis en valeur quand ils correspondent à la requête
  function mark(title, G) {
    var stems = [];
    G.req.forEach(function (g) { stems = stems.concat(g); });
    return String(title).split(/(\s+)/).map(function (part) {
      var n = norm(part);
      if (n && stems.some(function (s) { return n.indexOf(s) === 0; })) return '<mark>' + esc(part) + '</mark>';
      return esc(part);
    }).join('');
  }

  /* ---------------- index ---------------- */
  var INDEX = null, LOADING = null;
  function load(url) {
    if (INDEX) return Promise.resolve(INDEX);
    if (LOADING) return LOADING;
    LOADING = fetch(url, { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('index ' + r.status); return r.text(); })
      .then(function (txt) {
        var d = JSON.parse(txt);
        parseSyn(d.syn);
        (d.products || []).forEach(function (p) {
          p._f = [{ ws: words(p.t), w: 10 }, { ws: words(p.s), w: 6 }, { ws: words(p.g), w: 5 }, { ws: words(p.y), w: 2 }];
        });
        (d.collections || []).forEach(function (c) { c._f = [{ ws: words(c.t), w: 10 }]; });
        (d.articles || []).forEach(function (a) { a._f = [{ ws: words(a.t), w: 8 }, { ws: words(a.g), w: 3 }]; });
        (d.pages || []).forEach(function (p) { p._f = [{ ws: words(p.t), w: 8 }, { ws: words(p.k), w: 5 }]; });
        INDEX = d;
        return d;
      })
      .catch(function (e) { LOADING = null; throw e; });
    return LOADING;
  }

  var SUGGESTIONS = ['Mieux dormir', 'Énergie', 'Peau & cheveux', 'Immunité', 'Collagène', 'Magnésium', 'Vitamine D'];
  var uid = 0;

  function attach(form) {
    var input = form.querySelector('input[name="q"]');
    if (!input || form.__natps) return;
    form.__natps = true;
    var url = form.getAttribute('data-index-url') || '/collections/all?view=nat-index';
    var id = 'NatPs' + (++uid);
    var panel = document.createElement('div');
    panel.className = 'nat-ps';
    panel.id = id;
    panel.setAttribute('role', 'listbox');
    panel.setAttribute('aria-label', 'Suggestions de recherche');
    panel.hidden = true;
    form.appendChild(panel);

    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', id);
    input.setAttribute('autocomplete', 'off');

    var active = -1, timer = null;

    function options() { return panel.querySelectorAll('[role="option"]'); }
    function setActive(i) {
      var opts = options();
      if (!opts.length) { active = -1; input.removeAttribute('aria-activedescendant'); return; }
      active = (i + opts.length) % opts.length;
      opts.forEach(function (o, k) { o.classList.toggle('is-active', k === active); o.setAttribute('aria-selected', k === active ? 'true' : 'false'); });
      input.setAttribute('aria-activedescendant', opts[active].id);
      opts[active].scrollIntoView({ block: 'nearest' });
    }
    function open() { panel.hidden = false; input.setAttribute('aria-expanded', 'true'); }
    function close() {
      panel.hidden = true; active = -1;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }
    function searchUrl(q) {
      return form.getAttribute('action') + '?q=' + encodeURIComponent(q) + '&options%5Bprefix%5D=last';
    }

    function render() {
      var q = input.value.trim();
      var n = 0, html = '';
      function opt(inner, href, cls) {
        n++;
        return '<a class="nat-ps__item' + (cls ? ' ' + cls : '') + '" role="option" aria-selected="false" id="' + id + '-o' + n + '" href="' + esc(href) + '">' + inner + '</a>';
      }

      if (!q) {
        html += '<p class="nat-ps__label" role="presentation">Suggestions</p><div class="nat-ps__chips" role="presentation">';
        SUGGESTIONS.forEach(function (s) { html += '<button type="button" class="nat-ps__chip" data-q="' + esc(s) + '">' + esc(s) + '</button>'; });
        html += '</div>';
        panel.innerHTML = html; active = -1; open();
        return;
      }

      var G = parse(q);
      if (!G.req.length && !G.opt.length) { close(); return; }
      var d = INDEX || {};
      var prods = rank(d.products || [], function (p) { return p._f; }, G, 6);
      var cols = rank(d.collections || [], function (c) { return c._f; }, G, 3);
      var pgs = rank(d.pages || [], function (p) { return p._f; }, G, 2);
      var arts = rank(d.articles || [], function (a) { return a._f; }, G, 3);

      if (prods.length) {
        html += '<p class="nat-ps__label" role="presentation">Produits</p>';
        prods.forEach(function (p) {
          html += opt(
            '<span class="nat-ps__thumb">' + (p.i ? '<img src="' + esc(p.i) + '" alt="" loading="lazy">' : '') + '</span>' +
            '<span class="nat-ps__txt"><span class="nat-ps__name">' + mark(p.t, G) + '</span>' +
            (p.s ? '<span class="nat-ps__sub">' + esc(p.s) + '</span>' : '') + '</span>' +
            '<span class="nat-ps__price">' + (p.d ? 'Dès ' : '') + esc(p.p) + '</span>', p.u, 'nat-ps__item--prod');
        });
      }
      if (cols.length || pgs.length) {
        html += '<p class="nat-ps__label" role="presentation">Univers et pages</p>';
        cols.forEach(function (c) { html += opt('<span class="nat-ps__name">' + mark(c.t, G) + '</span><span class="nat-ps__meta">' + c.n + ' produit' + (c.n > 1 ? 's' : '') + '</span>', c.u); });
        pgs.forEach(function (p) { html += opt('<span class="nat-ps__name">' + mark(p.t, G) + '</span>', p.u); });
      }
      if (arts.length) {
        html += '<p class="nat-ps__label" role="presentation">Conseils</p>';
        arts.forEach(function (a) { html += opt('<span class="nat-ps__name">' + mark(a.t, G) + '</span>', a.u, 'nat-ps__item--art'); });
      }
      if (!prods.length && !cols.length && !pgs.length && !arts.length) {
        html += '<p class="nat-ps__empty">Aucun produit ne correspond exactement à « ' + esc(q) + ' ».</p>';
      }
      html += opt('Voir tous les résultats pour « ' + esc(q) + ' » <span aria-hidden="true">→</span>', searchUrl(q), 'nat-ps__all');
      panel.innerHTML = html;
      active = -1;
      open();
    }

    function refresh() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (INDEX) { render(); return; }
        load(url).then(render, function () { close(); });
      }, 80);
    }

    input.addEventListener('focus', refresh);
    input.addEventListener('input', refresh);
    input.addEventListener('keydown', function (e) {
      if (panel.hidden) { if (e.key === 'ArrowDown') { refresh(); e.preventDefault(); } return; }
      if (e.key === 'ArrowDown') { setActive(active + 1); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { setActive(active - 1); e.preventDefault(); }
      else if (e.key === 'Escape') { close(); e.preventDefault(); }
      else if (e.key === 'Enter' && active >= 0) {
        var o = options()[active];
        if (o) { e.preventDefault(); window.location.href = o.getAttribute('href'); }
      }
    });
    // garder le focus dans le champ quand on clique dans le panneau
    panel.addEventListener('mousedown', function (e) { e.preventDefault(); });
    panel.addEventListener('click', function (e) {
      var chip = e.target.closest && e.target.closest('.nat-ps__chip');
      if (chip) { input.value = chip.getAttribute('data-q'); input.focus(); refresh(); }
    });
    input.addEventListener('blur', function () { setTimeout(close, 120); });
    form.addEventListener('submit', function () { close(); });
  }

  function init() { document.querySelectorAll('form[data-nat-ps]').forEach(attach); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
