// Runs in <head> before first paint, on the world's pages (a classic script, not a module, so it
// blocks rendering for the moment it takes; the CSP allows no inline scripts, so it's a file).
//   html.js        JavaScript runs
//   html.world     the world will try to start (WebGL 2 exists, ?nogl isn't set): world.css shows
//                  its shell and hides the plain page. If the world can't start after all, the
//                  entry takes the class off again and the plain page shows.
//   html.boot-dev  a dev-mode visit (?mode=dev, or this tab's last choice): paint the void, not
//                  paper, so a dev reload never flashes (mirrors site/world/mode.js)
//   html.from-gazette  back from the Gazette (its "← benratkey.com" left br:from): plain paper
//                  covers the world until it has drawn, then slides away (site/world/handoff.js);
//                  data-from names the island to start on
(function () {
  var d = document.documentElement;
  d.classList.add('js');
  try {
    var q = location.search;
    if (window.WebGL2RenderingContext && !/[?&]nogl\b/.test(q)) d.classList.add('world');
    var from = sessionStorage.getItem('br:from');
    if (from) {
      sessionStorage.removeItem('br:from');
      if (d.classList.contains('world') && location.pathname === '/' && /^[a-z]+$/.test(from)) {
        d.classList.add('from-gazette');
        d.setAttribute('data-from', from);
      }
    }
    var m = (q.match(/[?&]mode=(dev|paper)\b/) || [])[1] || sessionStorage.getItem('brc:mode');
    if (m === 'dev' && !/[?&]bench\b/.test(q) && d.classList.contains('world')) d.classList.add('boot-dev');
  } catch (e) {}
})();
