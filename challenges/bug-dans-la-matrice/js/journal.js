/* MUSEUM 2046 — investigation journal: floating button + drawer. */
(function () {
  'use strict';
  var M = window.M46;
  var drawer, fab, body, release = null, isOpen = false;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  function updateFab() {
    var st = M.state.get(), req = M.config.REQUIRED_ANOMALIES, n = Math.min(st.found.length, req);
    fab.hidden = !st.investigationUnlocked;
    fab.querySelector('[data-j="count"]').textContent = n + '/' + req;
    fab.style.setProperty('--p', (n / req * 100).toFixed(1) + '%');
    fab.setAttribute('aria-label', 'Ouvrir le carnet d’enquête, ' + n + ' anomalies confirmées sur ' + req);
  }

  function render() {
    var st = M.state.get(), req = M.config.REQUIRED_ANOMALIES;
    var found = st.found.map(M.data.anomaly).filter(Boolean);
    var n = Math.min(found.length, req);
    var pct = Math.round(n / req * 100);

    var foundHTML = found.map(function (a) {
      var ex = M.data.exhibit(a.exhibitId);
      return '<li><button type="button" class="jitem jitem--found" data-open="' + a.exhibitId + '">' +
        '<span class="jitem__code mono">' + esc(a.codename) + '</span>' +
        '<span class="jitem__note">' + esc(a.note) + '</span>' +
        '<span class="jitem__src mono">' + esc(ex.title) + '</span></button></li>';
    }).join('');
    var slots = '';
    for (var i = found.length; i < M.data.anomalies.length; i++) slots += '<li><div class="jitem jitem--slot mono" aria-label="Anomalie à découvrir">???</div></li>';

    var evidenceHTML = st.evidence.map(function (e) {
      var ex = M.data.exhibit(e.exhibitId);
      var f = M.data.facts(ex, st).filter(function (x) { return x.id === e.factId; })[0];
      if (!f) return '';
      return '<li class="jrow"><button type="button" class="jitem" data-open="' + ex.id + '" data-fact="' + f.id + '">' +
        '<span class="jitem__src mono">' + esc(ex.title) + '</span>' +
        '<span class="jitem__note">' + esc(f.label) + ': ' + esc(f.value) + '</span></button>' +
        '<button type="button" class="jx" data-unpin="' + ex.id + '|' + f.id + '" aria-label="Retirer la preuve : ' + esc(f.label) + ', ' + esc(ex.title) + '">×</button></li>';
    }).join('');

    var suspicious = M.data.exhibits.filter(function (ex) { return M.state.hasEvidence(ex.id) || M.state.exhibitFound(ex.id); });
    var suspHTML = suspicious.map(function (ex) {
      var r = M.data.room(ex.room);
      return '<li><button type="button" class="jitem jitem--compact" data-open="' + ex.id + '">' +
        (M.state.exhibitFound(ex.id) ? '<span class="dot-alert" aria-label="anomalie confirmée"></span>' : '<span class="dot-pin" aria-label="preuve épinglée"></span>') +
        '<span>' + esc(ex.title) + '</span><span class="jitem__src mono">Salle ' + r.numeral + '</span></button></li>';
    }).join('');

    body.innerHTML =
      '<section class="jsec">' +
      '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + req + '" aria-valuenow="' + n + '" aria-label="Anomalies confirmées">' +
      '<div class="progress__bar" style="width:' + pct + '%"></div></div>' +
      '<p class="mono jstat">' + n + '/' + req + ' anomalies confirmées · pièces examinées : ' + st.examined.length + ' · signalements sans preuve : ' + st.falseReports + ' · indices : ' +
      st.hintsUsed.length + '</p>' +
      '<ul class="jrooms">' + M.data.rooms.filter(function (r) { return r.id !== 'archive'; }).map(function (r) {
        var p = M.state.roomProgress(r.id), open = M.state.isRoomOpen(r.id), done = p.found === p.total;
        return '<li class="jroom' + (done ? ' is-done' : '') + (open ? '' : ' is-sealed') + '">' +
          '<span class="jroom__num">' + r.numeral + '</span><span class="mono">' + (open ? p.found + '/' + p.total : 'scellée') + '</span></li>';
      }).join('') + '</ul>' +
      '</section>' +
      '<section class="jsec"><h3 class="jsec__h mono">Anomalies découvertes</h3><ul class="jlist">' + foundHTML + slots + '</ul></section>' +
      '<section class="jsec"><h3 class="jsec__h mono">Preuves épinglées</h3>' +
      (evidenceHTML ? '<ul class="jlist">' + evidenceHTML + '</ul>' : '<p class="jempty">Aucune preuve pour l’instant. Dans une pièce, choisissez une ligne de l’archive et épinglez-la.</p>') + '</section>' +
      '<section class="jsec"><h3 class="jsec__h mono">Pièces suspectes</h3>' +
      (suspHTML ? '<ul class="jlist">' + suspHTML + '</ul>' : '<p class="jempty">Rien de signalé pour l’instant.</p>') + '</section>' +
      '<section class="jsec jsec--foot"><p class="mono jstat">Badge #' + M.config.BADGE + ' · première visite' +
      (M.state.storageAvailable() ? '' : ' · progression non enregistrée (stockage indisponible)') + '</p>' +
      '<button type="button" class="btn btn--ghost btn--small" data-action="reset">Effacer l’enquête</button></section>';
  }

  function open() {
    if (isOpen) { render(); return; }
    isOpen = true;
    render();
    drawer.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('is-open'); });
    release = M.ui.holdFocus(drawer, function () { M.journal.requestClose(); });
    drawer.querySelector('.drawer__close').focus();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    drawer.classList.remove('is-open');
    if (release) { release(); release = null; }
    setTimeout(function () { if (!isOpen) drawer.hidden = true; }, 300);
  }

  M.journal = {
    init: function () {
      drawer = document.getElementById('journal');
      fab = document.getElementById('journalFab');
      body = drawer.querySelector('.drawer__body');
      fab.addEventListener('click', function () { location.hash = '#journal'; });
      drawer.addEventListener('click', function (e) {
        if (e.target === drawer || e.target.closest('.drawer__close')) { M.journal.requestClose(); return; }
        var un = e.target.closest('[data-unpin]');
        if (un) {
          var parts = un.getAttribute('data-unpin').split('|');
          M.state.update(function (s) {
            s.evidence = s.evidence.filter(function (x) { return !(x.exhibitId === parts[0] && x.factId === parts[1]); });
          }, { type: 'evidence' });
          drawer.querySelector('.drawer__close').focus();
          return;
        }
        var o = e.target.closest('[data-open]');
        if (o) { M.rooms.goTo(o.getAttribute('data-open'), o.getAttribute('data-fact')); return; }
        if (e.target.closest('[data-action="reset"]')) {
          M.ui.confirm({
            title: 'Effacer l’enquête ?',
            body: 'Les anomalies confirmées, les preuves épinglées et les années visitées seront effacées pour toujours.',
            confirmLabel: 'Effacer'
          }).then(function (ok) {
            if (!ok) return;
            M.state.reset({ loopCount: 0 });
            close();
            location.replace('#intro');
            M.ui.toast('Enquête effacée.', { tone: 'info' });
          });
        }
      });
      M.state.on(function () { updateFab(); if (isOpen) render(); });
      updateFab();
    },
    open: open,
    close: close,
    isOpen: function () { return isOpen; },
    requestClose: function () { M.app.closeJournalRoute(); }
  };
})();
