// The page is rendered on the server. This adds the three live touches:
// the period picker, the countdown and a quiet reload.

(function () {
  var select = document.getElementById('lb-view');
  if (select) {
    select.addEventListener('change', function () {
      var url = new URL(window.location.href);
      url.searchParams.set('view', select.value);
      window.location.assign(url.toString());
    });
  }

  var pill = document.getElementById('days-left');
  if (pill) {
    var start = Date.parse('2026-12-15T00:00:00+05:30');
    var end = Date.parse('2027-01-01T00:00:00+05:30');
    var tick = function () {
      var now = Date.now();
      if (now < start) {
        pill.textContent = '⏳ Starts Tue 15 Dec';
        return;
      }
      if (now >= end) {
        pill.textContent = '🏁 Challenge closed';
        return;
      }
      var d = Math.ceil((end - now) / 86400000);
      pill.textContent = '⏳ ' + d + (d === 1 ? ' day' : ' days') + ' left';
    };
    tick();
    setInterval(tick, 60000);
  }


  // Drill-down: click any number to see the sales behind it.
  var dlg = document.getElementById('dd');
  var dataEl = document.getElementById('dd-data');
  var rows = [];
  try { rows = JSON.parse(dataEl ? dataEl.textContent : '[]'); } catch (e) {}
  var inr = function (n) { return '\u20b9' + Math.round(n || 0).toLocaleString('en-IN'); };
  var esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var open = function (f) {
    var list = rows.filter(function (r) {
      if (f.by && (r.b || '').toLowerCase() !== f.by) return false;
      if (f.studio && r.s !== f.studio) return false;
      if (f.conv && !r.c) return false;
      if (f.unassigned && !r.u) return false;
      return true;
    });
    var total = list.reduce(function (a, r) { return a + r.v; }, 0);
    var conv = list.reduce(function (a, r) { return a + r.c; }, 0);
    document.getElementById('dd-title').textContent = f.t || 'Sales';
    document.getElementById('dd-sum').textContent =
      list.length + (list.length === 1 ? ' sale' : ' sales') + ' \u00b7 ' + conv + ' conversions \u00b7 ' + inr(total);
    document.getElementById('dd-body').innerHTML = list.length
      ? list.map(function (r) {
          return '<tr><td>' + esc(r.d) + ' <span class="dd-mut">' + esc((r.tm || '').slice(0, 5)) + '</span></td><td>' + (r.n ? esc(r.n) + '<br>' : '') + '<span class="dd-mut">#' + esc(r.m) + '</span>' +
            '</td><td>' + esc(r.i) + ' <span class="dd-mut">' + esc(r.k) + '</span></td><td>' + esc(r.s) +
            '</td><td>' + (r.b ? esc(r.b) : '<span class="dd-blank">Blank</span>') + '</td><td class="num">' + inr(r.v) +
            '</td><td class="dd-mut">' + esc(r.fv || 'No visit') + '</td><td>' + (r.c ? '<span class="dd-yes">Yes</span>' : r.tr ? '<span class="dd-mut">Trial pass</span>' : r.pb ? '<span class="dd-mut">Bought before 15 Dec</span>' : '\u2013') + '</td><td class="dd-mut">' + esc(r.st || '\u2013') + '</td></tr>';
        }).join('')
      : '<tr><td colspan="9" class="dd-mut">No sales yet.</td></tr>';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  };
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-dd]');
    if (t) { e.preventDefault(); open(JSON.parse(t.getAttribute('data-dd'))); return; }
    if (dlg && (e.target === dlg || e.target.closest('.dd-x'))) dlg.close();
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target.closest && e.target.closest('[data-dd]');
    if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(JSON.parse(t.getAttribute('data-dd'))); }
  });

  // Momence syncs into Supabase about every 3 hours; a reload every 10 minutes
  // keeps a board left up on a studio screen current without being wasteful.
  var minutes = Number(document.documentElement.dataset.reload || 10);
  if (minutes > 0) {
    setTimeout(function () {
      if (!document.hidden && !(dlg && dlg.open)) window.location.reload();
    }, minutes * 60000);
  }
})();
