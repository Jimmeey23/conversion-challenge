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

  // Momence syncs into Supabase about every 3 hours; a reload every 10 minutes
  // keeps a board left up on a studio screen current without being wasteful.
  var minutes = Number(document.documentElement.dataset.reload || 10);
  if (minutes > 0) {
    setTimeout(function () {
      if (!document.hidden) window.location.reload();
    }, minutes * 60000);
  }
})();
