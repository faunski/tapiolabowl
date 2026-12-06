/* Bridges the league site to Firebase. Loaded before the site's own script. */
(function () {
  var resolve;
  var ready = new Promise(function (r) { resolve = r; });
  window.__fbResolve = resolve;
  window.claude = { use: function (name) { return ready.then(function (api) { return (api && api[name]) || null; }); } };
  window.__auth = {
    standalone: true, email: '',
    call: function (fn) { var a = [].slice.call(arguments, 1); return ready.then(function (api) { if (!api || !api.auth) throw { code: 'auth/not-configured' }; return api.auth[fn].apply(null, a); }); }
  };
})();
