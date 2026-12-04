/* MUSEUM 2046 — room views, exhibit cards and art, the exhibit modal,
 * fact inspection, evidence pinning, anomaly reporting, and the Forbidden Archive. */
(function () {
  'use strict';
  var M = window.M46;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /* ─────────────── illustrations (inline SVG, viewBox 320×200) ─────────────── */
  var TYPE_LABEL = { photo: 'Photographie', portrait: 'Portrait', document: 'Document', object: 'Objet', terminal: 'Terminal', book: 'Livre', blueprint: 'Plan', file: 'Dossier' };

  function frame(inner, extra) {
    return '<svg class="art" viewBox="0 0 320 200" role="img" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">' +
      '<rect class="art-bg" x="0" y="0" width="320" height="200"/>' +
      '<rect class="s faint" x="6" y="6" width="308" height="188" rx="4"/>' + inner + (extra || '') + '</svg>';
  }

  var ART = {
    cafe: function () {
      return frame(
        // back wall, window, people
        '<path class="s faint" d="M6 112 H314"/>' +
        '<rect class="s faint" x="120" y="26" width="80" height="54" rx="2"/><path class="s faint" d="M160 26 V80 M120 53 H200"/>' +
        '<circle class="s" cx="60" cy="48" r="9"/><path class="s" d="M44 82 q16 -22 32 0"/>' +
        '<circle class="s" cx="262" cy="92" r="8"/><path class="s" d="M248 118 q14 -20 28 0"/>' +
        // calendar
        '<rect class="s" x="232" y="20" width="60" height="52" rx="2"/><path class="s" d="M232 32 H292"/>' +
        '<text class="t" x="262" y="29" text-anchor="middle">MARS</text><text class="t big" x="262" y="58" text-anchor="middle">2006</text>' +
        // table
        '<path class="s fill" d="M14 120 H306 L318 170 H2 Z"/>' +
        // laptop left
        '<path class="s" d="M36 74 H100 L104 116 H34 Z"/><path class="s" d="M26 120 H112 L116 126 H22 Z"/><path class="s faint" d="M44 84 H92 M44 92 H82 M44 100 H88"/>' +
        // laptop right
        '<path class="s" d="M226 92 H272 L274 118 H224 Z"/><path class="s" d="M218 120 H280 L283 125 H215 Z"/>' +
        // flip phone
        '<rect class="s" x="122" y="130" width="14" height="10" rx="2"/><rect class="s" x="122" y="141" width="14" height="10" rx="2"/><path class="s faint" d="M125 135 H133"/>' +
        // unidentified device (glowing slate + projection)
        '<path class="glow-cone" d="M168 118 L160 52 H208 L196 118 Z"/>' +
        '<ellipse class="s glow" cx="184" cy="64" rx="15" ry="7"/><path class="s glow" d="M172 64 Q184 44 196 64 M184 50 V78"/>' +
        '<rect class="s glow" x="164" y="117" width="36" height="4" rx="1.5"/>' +
        // cups
        '<path class="s faint" d="M62 136 h12 l-2 10 h-8 z M242 132 h12 l-2 10 h-8 z"/>'
      );
    },
    artwall: function () {
      return frame(
        '<path class="s" d="M14 150 H306"/>' +
        '<path class="s" d="M24 140 C60 40 110 40 140 110 S220 160 250 60"/>' +
        '<circle class="s" cx="88" cy="70" r="22"/><circle class="s faint" cx="88" cy="70" r="34"/>' +
        '<path class="s" d="M170 40 l20 30 l-40 0 z"/><rect class="s faint" x="196" y="96" width="60" height="34"/>' +
        '<path class="s faint" d="M30 30 h40 M30 38 h28 M262 34 h32 M270 42 h24"/>' +
        '<text class="t" x="270" y="166" text-anchor="middle">C·3112</text>' +
        '<rect class="s" x="22" y="150" width="70" height="30" rx="2"/><path class="s faint" d="M30 158 h54 M30 165 h54 M30 172 h40"/>'
      );
    },
    portrait: function (st) {
      var shifted = st.portraitViews >= 2;
      var dx = shifted ? 3.2 : -3.2;
      var hour = shifted ? 2 : 10, minute = shifted ? 50 : 10;
      var ha = (hour % 12 + minute / 60) / 12 * Math.PI * 2, ma = minute / 60 * Math.PI * 2;
      var ccx = 70, ccy = 52;
      var hx = ccx + Math.sin(ha) * 9, hy = ccy - Math.cos(ha) * 9, mx = ccx + Math.sin(ma) * 13, my = ccy - Math.cos(ma) * 13;
      var ringX = shifted ? 182 : 138;
      return frame(
        '<rect class="s faint" x="96" y="12" width="128" height="176" rx="60"/>' +
        '<circle class="s" cx="' + ccx + '" cy="' + ccy + '" r="18"/><path class="s" d="M' + ccx + ' ' + ccy + ' L' + hx.toFixed(1) + ' ' + hy.toFixed(1) + ' M' + ccx + ' ' + ccy + ' L' + mx.toFixed(1) + ' ' + my.toFixed(1) + '"/>' +
        '<ellipse class="s fill" cx="160" cy="76" rx="24" ry="30"/>' +
        '<path class="s faint" d="M142 64 q8 -6 14 0 M164 64 q8 -6 14 0"/>' +
        '<ellipse class="s" cx="150" cy="72" rx="6" ry="4"/><ellipse class="s" cx="170" cy="72" rx="6" ry="4"/>' +
        '<circle class="pupil" cx="' + (150 + dx) + '" cy="72" r="2.2"/><circle class="pupil" cx="' + (170 + dx) + '" cy="72" r="2.2"/>' +
        '<path class="s" d="M154 90 q6 4 12 0"/>' +
        '<path class="s fill" d="M112 186 C112 130 132 112 160 112 C188 112 208 130 208 186"/>' +
        '<path class="s" d="M160 112 L150 140 M160 112 L170 140"/>' +
        '<ellipse class="s fill" cx="140" cy="164" rx="14" ry="9"/><ellipse class="s fill" cx="180" cy="164" rx="14" ry="9"/>' +
        '<circle class="ring" cx="' + ringX + '" cy="160" r="3.2"/>'
      );
    },
    echo: function () {
      var rings = '';
      for (var i = 1; i <= 4; i++) rings += '<circle class="s pulse' + (i % 2 ? '' : ' faint') + '" style="animation-delay:' + (i * 0.6) + 's" cx="160" cy="100" r="' + (i * 18) + '"/>';
      var dots = '';
      for (var j = 0; j < 14; j++) {
        var a = j / 14 * Math.PI * 2;
        dots += '<rect class="s" x="' + (160 + Math.cos(a) * 88 - 4).toFixed(1) + '" y="' + (100 + Math.sin(a) * 80 - 4).toFixed(1) + '" width="8" height="8" rx="1"/>';
      }
      return frame(rings + dots + '<circle class="s glow" cx="160" cy="100" r="6"/>');
    },
    stream: function () {
      var tiles = '';
      for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) {
        var x = 26 + c * 70, y = 22 + r * 54;
        tiles += '<rect class="s' + ((r + c) % 3 ? ' faint' : '') + '" x="' + x + '" y="' + y + '" width="62" height="46" rx="3"/>' +
          '<circle class="s faint" cx="' + (x + 31) + '" cy="' + (y + 18) + '" r="7"/><path class="s faint" d="M' + (x + 19) + ' ' + (y + 40) + ' q12 -12 24 0"/>';
      }
      return frame(tiles);
    },
    sketchpad: function () {
      return frame(
        '<path class="s" d="M70 90 C70 40 170 40 170 90"/><path class="s faint" d="M80 88 C80 52 160 52 160 88"/>' +
        '<path class="s faint" d="M90 60 l10 10 l10 -10 l10 10 l10 -10 l10 10 l10 -10"/>' +
        '<rect class="s" x="196" y="40" width="100" height="130" rx="4"/><path class="s glow" d="M212 140 C226 90 246 150 262 96 S282 70 286 82"/>' +
        '<path class="s" d="M120 92 C140 140 170 150 214 150"/><path class="s" d="M232 166 L276 122 l6 6 L238 172 Z"/>'
      );
    },
    choir: function () {
      var heads = '';
      for (var r = 0; r < 4; r++) for (var c = 0; c < 9 - r; c++) {
        var x = 40 + c * 30 + r * 15, y = 160 - r * 28;
        heads += '<circle class="s' + (r % 2 ? ' faint' : '') + '" cx="' + x + '" cy="' + y + '" r="8"/>';
      }
      return frame(heads + '<path class="s faint" d="M40 40 q30 -16 60 0 t60 0 t60 0 t60 0"/><text class="t" x="160" y="30" text-anchor="middle">40 VILLES · 1 PARTITION</text>');
    },
    bio: function () {
      return frame(
        '<rect class="s" x="40" y="22" width="240" height="156" rx="3"/>' +
        '<circle class="s" cx="88" cy="74" r="24"/><path class="s" d="M66 118 q22 -26 44 0"/>' +
        '<path class="s" d="M130 52 H254"/><path class="s faint" d="M130 66 H246 M130 78 H238 M130 90 H250 M130 102 H226 M60 134 H260 M60 146 H244 M60 158 H252"/>'
      );
    },
    garden: function () {
      return frame(
        '<circle class="s faint" cx="160" cy="100" r="80"/><circle class="s" cx="160" cy="100" r="72"/>' +
        '<path class="s faint" d="M100 150 C130 120 190 120 220 150"/>' +
        '<path class="s" d="M160 150 V96"/><path class="s" d="M160 120 q-16 -4 -20 -16 q16 2 20 16 M160 112 q16 -4 20 -16 q-16 2 -20 16"/>' +
        '<g class="glow"><circle class="s" cx="160" cy="84" r="6"/>' +
        '<ellipse class="s" cx="160" cy="72" rx="4" ry="8"/><ellipse class="s" cx="160" cy="96" rx="4" ry="8"/><ellipse class="s" cx="148" cy="84" rx="8" ry="4"/><ellipse class="s" cx="172" cy="84" rx="8" ry="4"/></g>' +
        '<circle class="dot" cx="40" cy="30" r="1.5"/><circle class="dot" cx="280" cy="50" r="1.2"/><circle class="dot" cx="250" cy="170" r="1.5"/><circle class="dot" cx="60" cy="160" r="1"/>'
      );
    },
    holoslate: function () {
      return frame(
        '<path class="s faint" d="M20 160 H300"/>' +
        '<path class="glow-cone" d="M120 150 L104 40 H216 L200 150 Z"/>' +
        '<ellipse class="s glow" cx="160" cy="62" rx="34" ry="14"/><path class="s glow" d="M130 62 Q160 20 190 62 M160 34 V90"/>' +
        '<rect class="s glow" x="108" y="148" width="104" height="8" rx="3"/>'
      );
    },
    floorplan: function () {
      return frame(
        '<path class="grid" d="M0 20H320M0 40H320M0 60H320M0 80H320M0 100H320M0 120H320M0 140H320M0 160H320M0 180H320M20 0V200M40 0V200M60 0V200M80 0V200M100 0V200M120 0V200M140 0V200M160 0V200M180 0V200M200 0V200M220 0V200M240 0V200M260 0V200M280 0V200M300 0V200"/>' +
        '<rect class="s" x="24" y="24" width="272" height="152"/>' +
        '<path class="s" d="M24 100 H210 M92 24 V100 M160 24 V100 M210 24 V176 M92 100 V176 M160 100 V176"/>' +
        '<text class="t" x="58" y="66" text-anchor="middle">I</text><text class="t" x="126" y="66" text-anchor="middle">II</text><text class="t" x="185" y="66" text-anchor="middle">III</text>' +
        '<text class="t" x="58" y="142" text-anchor="middle">IV</text><text class="t" x="126" y="142" text-anchor="middle">ARCHIVE</text>' +
        '<rect class="hatch" x="161" y="101" width="48" height="74"/><text class="t" x="185" y="142" text-anchor="middle">VI</text>' +
        '<text class="t" x="253" y="104" text-anchor="middle">HALL</text>'
      );
    },
    guestbook: function () {
      return frame(
        '<path class="s fill" d="M30 40 Q95 28 158 44 V176 Q95 160 30 172 Z"/><path class="s fill" d="M290 40 Q225 28 162 44 V176 Q225 160 290 172 Z"/>' +
        '<path class="s faint" d="M44 64 q50 -8 100 0 M44 84 q50 -8 100 0 M44 104 q50 -8 100 0 M44 124 q50 -8 100 0 M176 64 q50 -8 100 0 M176 84 q50 -8 100 0 M176 104 q50 -8 100 0"/>' +
        '<path class="s" d="M60 70 q10 -10 20 0 t20 0 M190 110 q10 -10 20 0 t22 -4"/>'
      );
    },
    file: function () {
      return frame(
        '<path class="s fill" d="M60 42 H136 L150 56 H262 V170 H60 Z"/><path class="s" d="M60 70 H262"/>' +
        '<g class="stamp"><rect x="148" y="100" width="96" height="40" rx="3" transform="rotate(-8 196 120)"/>' +
        '<text x="196" y="125" text-anchor="middle" transform="rotate(-8 196 120)">K-31</text></g>' +
        '<text class="t" x="96" y="96">MNEMOS</text><path class="s faint" d="M80 150 H140"/>'
      );
    },
    /* generic fall-backs by type */
    photo: function () { return frame('<path class="s" d="M20 170 L110 80 L170 140 L220 100 L300 170 Z"/><circle class="s" cx="244" cy="54" r="16"/>'); },
    document: function () { return frame('<rect class="s" x="80" y="20" width="160" height="160" rx="3"/><path class="s faint" d="M100 50 H220 M100 66 H210 M100 82 H220 M100 98 H190 M100 114 H220 M100 130 H200"/><path class="s" d="M100 152 q14 -14 28 0 t26 0"/>'); },
    object: function () { return frame('<rect class="s" x="124" y="26" width="72" height="140" rx="12"/><rect class="s glow" x="132" y="42" width="56" height="104" rx="3"/><circle class="s" cx="160" cy="156" r="4"/><path class="s faint" d="M60 176 H260"/>'); },
    terminal: function () { return frame('<rect class="s" x="40" y="26" width="240" height="140" rx="6"/><path class="s" d="M40 44 H280"/><text class="t" x="56" y="68">$ fugue --compose</text><text class="t" x="56" y="86">voix 1 ... ok</text><text class="t" x="56" y="104">voix 2 ... ok</text><text class="t" x="56" y="122">album en cours</text><rect class="caret" x="56" y="132" width="8" height="12"/>'); },
    book: function () { return frame('<path class="s fill" d="M40 50 Q100 36 158 52 V170 Q100 156 40 168 Z"/><path class="s fill" d="M280 50 Q220 36 162 52 V170 Q220 156 280 168 Z"/><path class="s faint" d="M58 76 q46 -8 88 0 M58 96 q46 -8 88 0 M58 116 q46 -8 88 0 M174 76 q46 -8 88 0 M174 96 q46 -8 88 0"/><path class="s" d="M160 40 V178" stroke-dasharray="3 4"/>'); },
    blueprint: function () { return frame('<rect class="s" x="40" y="30" width="240" height="140"/><path class="s" d="M40 100 H280 M140 30 V170"/>'); },
    portraitGeneric: function () { return frame('<circle class="s" cx="160" cy="80" r="30"/><path class="s" d="M110 180 q50 -80 100 0"/>'); }
  };

  function artFor(ex, st) {
    var fn = ART[ex.art] || ART[ex.type] || ART.photo;
    return fn(st);
  }

  /* ─────────────── room view ─────────────── */
  var roomScreen, modal, modalOpenFor = null, selectedFact = null, releaseModal = null, pendingOpen = null, lastTrigger = null, xrefYear = null;

  /* Years 2006–2046 inside a text become cross-reference buttons (never inside another button). */
  var YEAR_RE = /\b(20[0-4]\d)\b/g;
  function linkYears(text) {
    return esc(text).replace(YEAR_RE, function (m) {
      var y = Number(m);
      if (y < 2006 || y > 2046) return m;
      return '<button type="button" class="yref mono" data-year="' + y + '" aria-pressed="' + (xrefYear === y) + '" aria-label="Vérifier ' + y + ' dans la chronologie officielle">' + y + '</button>';
    });
  }
  function xrefHTML() {
    if (!xrefYear) return '';
    var y = M.data.year(xrefYear);
    if (!y) return '';
    return '<div class="xref" role="status"><p class="xref__head mono">CHRONOLOGIE OFFICIELLE · ' + y.year + '</p>' +
      '<p class="xref__text' + (y.restoring ? ' is-restoring' : '') + '">' + esc(y.event) + '</p></div>';
  }

  function cardHTML(ex, st) {
    var found = M.state.exhibitFound(ex.id);
    var pinned = M.state.hasEvidence(ex.id);
    var seen = st.examined.indexOf(ex.id) !== -1;
    var tags = '';
    if (found) tags += '<span class="tag tag--alert">Anomalie notée</span>';
    if (pinned) tags += '<span class="tag tag--pin">Preuve</span>';
    if (seen && !found && !pinned) tags += '<span class="tag">Examinée</span>';
    return '<li><button type="button" class="card' + (found ? ' is-flagged' : '') + '" data-exhibit="' + ex.id + '">' +
      '<span class="card__art">' + artFor(ex, st) + '</span>' +
      '<span class="card__meta"><span class="card__kicker">' + ex.year + ' · ' + TYPE_LABEL[ex.type] + '</span>' +
      '<span class="card__title">' + esc(ex.title) + '</span>' +
      '<span class="card__tags">' + tags + '</span></span>' +
      (found ? '<span class="card__marker" aria-hidden="true"></span>' : '') +
      '</button></li>';
  }

  function counterText(roomId) {
    var p = M.state.roomProgress(roomId);
    return 'Anomalies trouvées dans cette salle : ' + p.found + '/' + p.total;
  }

  function renderSealed(room) {
    var blocker = M.data.room(M.state.blockingRoom(room.id));
    var p = M.state.roomProgress(blocker.id), left = p.total - p.found;
    roomScreen.innerHTML =
      '<div class="sealed">' +
      '<p class="eyebrow mono">Salle ' + room.numeral + ' · ' + room.from + '–' + room.to + '</p>' +
      '<h1 class="room__title" tabindex="-1">' + esc(room.title) + '</h1>' +
      '<p class="sealed__stamp mono">SALLE ' + room.numeral + ' · SCELLÉE</p>' +
      '<p class="room__intro">Cette aile est fermée pendant la restauration de ses archives. Pour l’ouvrir, trouvez encore ' + left + ' ' + (left === 1 ? 'anomalie' : 'anomalies') +
      ' dans la salle ' + blocker.numeral + ' (' + esc(blocker.title) + ').</p>' +
      '<div class="archive__actions"><a class="btn btn--primary" href="#' + blocker.id + '">Aller à la salle ' + blocker.numeral + '</a>' +
      '<a class="btn btn--ghost" href="#timeline">Retour aux années</a></div></div>';
    roomScreen.setAttribute('data-room', room.id);
  }

  function renderRoom(roomId) {
    var room = M.data.room(roomId), st = M.state.get();
    if (!M.state.isRoomOpen(roomId)) { pendingOpen = null; renderSealed(room); return; }
    var list = M.data.exhibits.filter(function (e) { return e.room === roomId; });
    var ready = st.visitedYears.length >= M.config.REQUIRED_YEARS;
    var back = st.investigationUnlocked ? '<p class="room__count mono" aria-live="polite">' + counterText(roomId) + '</p>' :
      ready
        ? '<p class="room__notice">Mode découverte. <a class="link" href="#timeline">Retournez aux années</a> : l’archive a quelque chose à vous dire.</p>'
        : '<p class="room__notice">Mode découverte. Les outils d’enquête sont éteints. <a class="link" href="#timeline">Retour aux années</a></p>';
    roomScreen.innerHTML =
      '<header class="room__head">' +
      '<p class="eyebrow mono">Salle ' + room.numeral + ' · ' + room.from + '–' + room.to + '</p>' +
      '<h1 class="room__title" tabindex="-1">' + esc(room.title) + '</h1>' +
      '<p class="room__intro">' + esc(room.intro) + '</p>' + back +
      '</header>' +
      '<ul class="grid" aria-label="Pièces exposées : ' + esc(room.title) + '">' + list.map(function (e) { return cardHTML(e, st); }).join('') + '</ul>';
    roomScreen.setAttribute('data-room', roomId);
    if (pendingOpen && M.data.exhibit(pendingOpen.id) && M.data.exhibit(pendingOpen.id).room === roomId) {
      var p = pendingOpen; pendingOpen = null;
      setTimeout(function () { openExhibit(p.id, { factId: p.factId }); }, 380);
    }
  }

  function refreshRoomCards() {
    var id = roomScreen && roomScreen.getAttribute('data-room');
    if (!id || roomScreen.hidden) return;
    var st = M.state.get();
    var ul = roomScreen.querySelector('.grid');
    if (!ul) return;
    var count = roomScreen.querySelector('.room__count');
    if (count) count.textContent = counterText(id);
    var focusedId = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-exhibit');
    ul.innerHTML = M.data.exhibits.filter(function (e) { return e.room === id; }).map(function (e) { return cardHTML(e, st); }).join('');
    if (focusedId) { var b = ul.querySelector('[data-exhibit="' + focusedId + '"]'); if (b) b.focus(); }
  }

  /* ─────────────── exhibit modal ─────────────── */
  function openExhibit(id, opts) {
    var ex = M.data.exhibit(id);
    if (!ex) return;
    lastTrigger = document.activeElement;
    var firstEcho = false;
    M.state.update(function (s) {
      if (s.examined.indexOf(id) === -1) s.examined.push(id);
      if (id === 'portrait') s.portraitViews++;
      // the "already discovered" toast is part of the investigation: never spend it in orientation mode
      if (ex.onFirstOpen && !s.echoSeen && s.investigationUnlocked) { s.echoSeen = true; firstEcho = true; }
    }, { type: 'examine', exhibitId: id });
    modalOpenFor = id;
    xrefYear = null;
    selectedFact = opts && opts.factId ? opts.factId : null;
    renderModal({ initial: true });
    modal.hidden = false;
    requestAnimationFrame(function () { modal.classList.add('is-open'); });
    releaseModal = M.ui.holdFocus(modal, closeExhibit);
    var focusTarget = selectedFact ? modal.querySelector('[data-fact="' + selectedFact + '"]') : null;
    (focusTarget || modal.querySelector('.modal__close')).focus();
    if (firstEcho) setTimeout(function () { M.ui.toast(ex.onFirstOpen, { tone: 'alert', duration: 4200 }); }, 700);
  }

  function closeExhibit() {
    if (!modalOpenFor) return;
    modalOpenFor = null; selectedFact = null;
    modal.classList.remove('is-open');
    if (releaseModal) { releaseModal(); releaseModal = null; }
    setTimeout(function () { if (!modal.classList.contains('is-open')) { modal.hidden = true; modal.querySelector('.modal__body').innerHTML = ''; } }, 260);
    refreshRoomCards();
    if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus();
    else {
      var card = roomScreen.querySelector('.card');
      if (card && !roomScreen.hidden) card.focus();
    }
  }

  function renderModal(opts) {
    var ex = M.data.exhibit(modalOpenFor), st = M.state.get();
    var facts = M.data.facts(ex, st);
    var active = st.investigationUnlocked;
    var listFacts = facts.filter(function (f) { return !f.hotspot; });
    var spots = facts.filter(function (f) { return f.hotspot; });
    var sel = selectedFact ? facts.filter(function (f) { return f.id === selectedFact; })[0] : null;
    var room = M.data.room(ex.room);

    var hotspots = active ? spots.map(function (f, i) {
      var h = f.hotspot;
      return '<button type="button" class="hotspot' + (selectedFact === f.id ? ' is-selected' : '') + '" data-fact="' + f.id + '" aria-pressed="' + (selectedFact === f.id) + '"' +
        ' style="left:' + h.x + '%;top:' + h.y + '%;width:' + h.w + '%;height:' + h.h + '%"' +
        ' aria-label="Détail de l’image ' + (i + 1) + ': ' + esc(f.value) + '"><span class="hotspot__mark" aria-hidden="true"></span></button>';
    }).join('') : '';

    var factRows = listFacts.map(function (f) {
      var pinned = M.state.hasEvidence(ex.id, f.id);
      var inner = '<span class="fact__label">' + esc(f.label) + '</span><span class="fact__value">' + esc(f.value) + '</span>' +
        (pinned ? '<span class="fact__pin" aria-label="épinglé comme preuve">◆</span>' : '');
      return active
        ? '<li><button type="button" class="fact' + (selectedFact === f.id ? ' is-selected' : '') + '" data-fact="' + f.id + '" aria-pressed="' + (selectedFact === f.id) + '">' + inner + '</button></li>'
        : '<li><div class="fact fact--static">' + inner + '</div></li>';
    }).join('');

    var pinnedSel = sel && M.state.hasEvidence(ex.id, sel.id);
    var hinted = st.hintsUsed.indexOf(ex.id) !== -1;
    var selYears = sel ? (String(sel.value).match(YEAR_RE) || []).filter(function (y, i, a) { return a.indexOf(y) === i && +y >= 2006 && +y <= 2046; }) : [];
    var actions = active
      ? '<div class="inspect">' +
        '<p class="inspect__sel mono" aria-live="polite">' + (sel ? 'Choisi : <strong>' + esc(sel.label) + '</strong> — ' + esc(sel.value) : (spots.length ? 'Choisissez une ligne de l’archive ou un détail de l’image.' : 'Choisissez une ligne de l’archive pour l’examiner.')) + '</p>' +
        (selYears.length ? '<p class="inspect__xcheck mono">Vérifier : ' + linkYears(selYears.join(' ')) + '</p>' : '') +
        xrefHTML() +
        '<div class="inspect__actions">' +
        '<button type="button" class="btn btn--ghost" data-action="pin"' + (sel ? '' : ' disabled') + '>' + (pinnedSel ? 'Retirer la preuve' : 'Épingler') + '</button>' +
        '<button type="button" class="btn btn--alert" data-action="report"' + (sel ? '' : ' disabled') + '>Signaler l’incohérence</button>' +
        '<button type="button" class="btn btn--ghost btn--hint" data-action="hint"' + (hinted ? ' aria-expanded="true"' : ' aria-expanded="false"') + '>' + (hinted ? 'Indice' : 'Demander un indice') + '</button>' +
        '</div>' +
        (hinted ? '<p class="hint mono"><span class="hint__label">INDICE</span> ' + linkYears(ex.hint) + '</p>' : '') +
        '<p class="inspect__result mono" role="status" aria-live="polite"></p></div>'
      : '<p class="inspect__offline mono">Outils d’enquête éteints. Explorez d’abord les années.</p>';

    var body = modal.querySelector('.modal__body');
    var prevResult = opts && !opts.initial ? (body.querySelector('.inspect__result') || {}).innerHTML : '';
    var prevResultClass = opts && !opts.initial ? (body.querySelector('.inspect__result') || {}).className : '';
    body.innerHTML =
      '<div class="modal__art">' + artFor(ex, st) + hotspots + '</div>' +
      '<div class="modal__info">' +
      '<p class="eyebrow mono">' + ex.year + ' · ' + TYPE_LABEL[ex.type] + ' · Salle ' + room.numeral + '</p>' +
      '<h2 class="modal__title" id="modalTitle">' + esc(ex.title) + '</h2>' +
      '<p class="modal__desc">' + (active ? linkYears(ex.description) : esc(ex.description)) + '</p>' +
      '<h3 class="record__head mono">FICHE D’ARCHIVE</h3>' +
      '<ul class="record">' + factRows + '</ul>' +
      (spots.length && active ? '<p class="record__hint mono">+ ' + spots.length + ' détails à examiner dans l’image</p>' : '') +
      actions + '</div>';
    if (prevResult) { var r = body.querySelector('.inspect__result'); if (r) { r.innerHTML = prevResult; r.className = prevResultClass; } }
  }

  function setResult(text, tone) {
    var r = modal.querySelector('.inspect__result');
    if (!r) return;
    r.className = 'inspect__result mono' + (tone ? ' is-' + tone : '');
    r.textContent = '';
    // re-set on next frame so screen readers announce repeated messages
    requestAnimationFrame(function () { r.textContent = text; });
  }

  function selectFact(factId) {
    selectedFact = selectedFact === factId ? null : factId;
    renderModal({});
    var b = modal.querySelector('[data-fact="' + factId + '"]');
    if (b) b.focus();
  }

  /* Show / hide the official timeline entry for a year quoted in the exhibit. */
  function toggleXref(year, zone) {
    xrefYear = xrefYear === year ? null : year;
    var zoneClass = zone ? zone.className.split(' ')[0] : null;
    renderModal({});
    var scope = zoneClass ? modal.querySelector('.' + zoneClass) : modal;
    var b = (scope || modal).querySelector('.yref[data-year="' + year + '"]');
    if (b) b.focus();
  }

  function requestHint() {
    var id = modalOpenFor;
    if (M.state.get().hintsUsed.indexOf(id) === -1) {
      M.state.update(function (s) { s.hintsUsed.push(id); }, { type: 'hint', exhibitId: id });
    }
    renderModal({});
    var b = modal.querySelector('[data-action="hint"]'); if (b) b.focus();
  }

  function togglePin() {
    if (!selectedFact) return;
    var id = modalOpenFor, fid = selectedFact;
    var had = M.state.hasEvidence(id, fid);
    M.state.update(function (s) {
      if (had) s.evidence = s.evidence.filter(function (e) { return !(e.exhibitId === id && e.factId === fid); });
      else s.evidence.push({ exhibitId: id, factId: fid });
    }, { type: 'evidence' });
    renderModal({});
    setResult(had ? 'Preuve retirée de votre carnet.' : 'Preuve épinglée dans votre carnet.', 'info');
    var btn = modal.querySelector('[data-action="pin"]'); if (btn) btn.focus();
  }

  function report() {
    if (!selectedFact) return;
    var exId = modalOpenFor, fid = selectedFact, st = M.state.get();
    var an = M.data.anomalyFor(exId);
    var hit = an && an.correctFacts.indexOf(fid) !== -1;

    if (hit && M.state.isFound(an.id)) {
      setResult('Déjà dans votre carnet : ' + an.codename + '.', 'info');
      return;
    }
    if (hit && an.minPortraitViews && st.portraitViews < an.minPortraitViews) {
      setResult(an.notYet, 'info');
      return;
    }
    if (!hit) {
      M.state.update(function (s) { s.falseReports++; }, { type: 'false-report' });
      setResult('VÉRIFICATION : cette ligne concorde avec la chronologie officielle.', 'neutral');
      var b = modal.querySelector('[data-action="report"]'); if (b) b.focus();
      return;
    }

    var eraBefore = M.state.openEra();
    M.state.update(function (s) { s.found.push(an.id); }, { type: 'found', anomalyId: an.id });
    var n = M.state.get().found.length, req = M.config.REQUIRED_ANOMALIES;
    var eraAfter = M.state.openEra();
    M.fx.redFlash();
    M.ui.toast('ANOMALIE CONFIRMÉE — ' + n + '/' + req, { tone: 'alert', duration: 3600 });
    if (eraAfter > eraBefore) {
      var nr = M.data.room('room-' + eraAfter);
      setTimeout(function () {
        M.ui.toast('SALLE ' + nr.numeral + ' OUVERTE · ' + nr.from + '–' + nr.to + ' de retour', { tone: 'info', duration: 4200 });
      }, 900);
    }
    renderModal({});
    setResult('ANOMALIE CONFIRMÉE · ' + an.codename + ' · notée dans votre carnet.', 'alert');
    var rb = modal.querySelector('[data-action="report"]'); if (rb) rb.focus();

    if (n >= req && !M.state.get().archiveUnlocked) {
      M.state.update(function (s) { s.archiveUnlocked = true; }, { type: 'archive-unlocked' });
      setTimeout(function () {
        M.ui.toast('L’ARCHIVE INTERDITE EST OUVERTE', { tone: 'alert', duration: 3000 });
        setTimeout(function () {
          if (modalOpenFor) closeExhibit();
          location.hash = '#archive';
        }, 1400);
      }, 1200);
    }
  }

  /* ─────────────── Forbidden Archive ─────────────── */
  var archiveScreen, seqToken = 0;

  function renderArchive() {
    var st = M.state.get(), req = M.config.REQUIRED_ANOMALIES, n = Math.min(st.found.length, req);
    seqToken++;
    if (!st.archiveUnlocked) {
      archiveScreen.innerHTML =
        '<div class="archive archive--locked">' +
        '<p class="eyebrow mono">Salle V · Accès restreint</p>' +
        '<h1 class="archive__title" tabindex="-1">L’Archive interdite</h1>' +
        '<p class="denied mono" aria-label="Accès refusé, ' + n + ' anomalies confirmées sur ' + req + '">ACCÈS REFUSÉ — ' + n + '/' + req + ' anomalies</p>' +
        '<p class="archive__text">Cette collection ne s’ouvre qu’aux visiteurs capables de prouver que les archives ont été modifiées. Trouvez encore ' + (req - n) + ' ' + (req - n === 1 ? 'anomalie' : 'anomalies') + ' dans les salles publiques.</p>' +
        '<div class="archive__actions">' +
        (st.investigationUnlocked ? '<a class="btn btn--ghost" href="#journal">Ouvrir le carnet</a><a class="btn" href="#room-1">Retour à la salle I</a>' : '<a class="btn" href="#timeline">Retour aux années</a>') +
        '</div></div>';
      return;
    }
    var d = M.data.archive;
    archiveScreen.innerHTML =
      '<div class="archive archive--open">' +
      '<p class="eyebrow mono">Salle V · Accès autorisé · Boucle ' + (st.loopCount + 1) + '</p>' +
      '<h1 class="archive__title" tabindex="-1">L’Archive interdite</h1>' +
      '<div class="archive__seq mono" aria-live="polite"></div>' +
      '<div class="archive__reveal"></div>' +
      '<div class="archive__end" hidden><p class="archive__bye">' + esc(d.end) + '</p>' +
      '<button type="button" class="btn btn--primary" data-action="begin-again">Recommencer</button> <a class="btn" href="/">Sortir du Nuage</a> <a class="btn btn--ghost" href="/multivers">Tomber plus loin</a></div>' +
      '<button type="button" class="btn btn--ghost archive__skip" data-action="skip">Passer la scène</button>' +
      '</div>';
    var instant = st.archiveSeen || M.reducedMotion();
    if (!st.archiveSeen) M.state.update(function (s) { s.archiveSeen = true; }, { type: 'archive-seen' });
    playArchive(instant);
  }

  function playArchive(instant) {
    var token = seqToken, d = M.data.archive;
    var seq = archiveScreen.querySelector('.archive__seq');
    var rev = archiveScreen.querySelector('.archive__reveal');
    var end = archiveScreen.querySelector('.archive__end');
    var skip = archiveScreen.querySelector('.archive__skip');
    function alive() { return token === seqToken && document.contains(seq); }
    function finish() {
      if (!alive()) return;
      seqToken++;
      seq.innerHTML = d.sequence.map(function (l, i) { return '<p class="seq-line' + (i < 2 ? ' is-red' : '') + '">' + esc(l) + '</p>'; }).join('');
      rev.innerHTML = d.reveal.map(function (p) { return '<p class="is-in">' + esc(p) + '</p>'; }).join('');
      end.hidden = false;
      if (skip) skip.remove();
      var b = end.querySelector('button'); if (b) b.focus();
    }
    if (skip) skip.addEventListener('click', finish);
    if (instant) { finish(); return; }

    M.fx.corrupt(1500).then(function () {
      if (!alive()) return null;
      return M.fx.typeLines(seq, d.sequence, { redLines: [0, 1], alive: alive });
    }).then(function () {
      if (!alive()) return null;
      var i = 0;
      return new Promise(function (resolve) {
        (function next() {
          if (!alive()) return resolve();
          if (i >= d.reveal.length) return resolve();
          var p = document.createElement('p');
          p.textContent = d.reveal[i++];
          rev.appendChild(p);
          requestAnimationFrame(function () { p.classList.add('is-in'); });
          setTimeout(next, 1700);
        })();
      });
    }).then(function () {
      if (!alive()) return;
      setTimeout(finish, 600);
    });
  }

  function beginAgain() {
    var loop = M.state.get().loopCount + 1;
    M.fx.glitch(700);
    M.state.reset({ loopCount: loop });
    setTimeout(function () { location.hash = '#intro'; }, 350);
  }

  M.rooms = {
    init: function () {
      roomScreen = document.querySelector('[data-screen="room"]');
      archiveScreen = document.querySelector('[data-screen="archive"]');
      modal = document.getElementById('exhibitModal');

      roomScreen.addEventListener('click', function (e) {
        var c = e.target.closest('[data-exhibit]');
        if (c) openExhibit(c.getAttribute('data-exhibit'));
      });
      modal.addEventListener('click', function (e) {
        if (e.target === modal || e.target.closest('.modal__close')) { closeExhibit(); return; }
        var yr = e.target.closest('.yref');
        if (yr) { toggleXref(Number(yr.getAttribute('data-year')), yr.closest('.modal__desc, .inspect__xcheck, .hint')); return; }
        var f = e.target.closest('[data-fact]');
        if (f) { selectFact(f.getAttribute('data-fact')); return; }
        var a = e.target.closest('[data-action]');
        if (!a) return;
        if (a.getAttribute('data-action') === 'pin') togglePin();
        if (a.getAttribute('data-action') === 'report') report();
        if (a.getAttribute('data-action') === 'hint') requestHint();
      });
      archiveScreen.addEventListener('click', function (e) {
        var a = e.target.closest('[data-action="begin-again"]');
        if (a) beginAgain();
      });
      M.state.on(function (s, c) {
        if (c.type === 'found' || c.type === 'evidence' || c.type === 'reset') {
          if (!modalOpenFor) refreshRoomCards();
        }
      });
    },
    render: renderRoom,
    renderArchive: renderArchive,
    stopArchive: function () { seqToken++; },
    openExhibit: openExhibit,
    closeExhibit: closeExhibit,
    isModalOpen: function () { return !!modalOpenFor; },
    /* Navigate to an exhibit's room and open it (used by the journal). */
    goTo: function (id, factId) {
      var ex = M.data.exhibit(id);
      if (!ex) return;
      pendingOpen = { id: id, factId: factId || null };
      var target = '#' + ex.room;
      if (location.hash === target && !roomScreen.hidden) { pendingOpen = null; openExhibit(id, { factId: factId }); }
      else location.replace(target);
    },
    artFor: artFor
  };
})();
