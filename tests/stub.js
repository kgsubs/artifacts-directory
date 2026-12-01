// Fake window.claude for testing template.html outside Claude.
// Usage: page.addInitScript({ path: 'tests/stub.js' }) before loading template.html.
(function () {
  var O = window.__stubOpts || {};
  var docs = {
    items: {
      a1: { title: 'Launch plan', url: 'https://claude.ai/artifact/a1', heading: 'Operations', description: 'A plan.', last_updated: '2026-11-20', kind: 'Docs', shared: false },
      a2: { title: 'Site audit', url: 'https://claude.ai/artifact/a2', heading: 'Website', description: 'An audit.', last_updated: '2026-11-25', kind: 'Web page', shared: false },
      a3: { title: 'Zebra script', url: 'https://claude.ai/artifact/a3', heading: 'Development', description: 'Code.', last_updated: '2026-10-02', kind: 'Web page', shared: false },
      a4: { title: 'Shared deck', url: 'https://claude.ai/artifact/a4', heading: 'Marketing', description: 'Slides.', last_updated: '', kind: 'Slides', shared: true, by: 'Sam' },
      a5: { title: 'Odd one', url: 'https://claude.ai/artifact/a5', heading: 'Gone', description: 'Unknown heading.', last_updated: '2026-09-01', kind: 'Sheets', shared: false },
      t1: { title: 'Team wiki', url: 'https://wiki.example.com', heading: 'Operations', description: 'A tool.', last_updated: '', kind: 'tool', shared: false }
    },
    settings: { categories: { names: ['Website', 'Marketing', 'Security', 'Development', 'Operations', 'Uncategorized'], uncat: 'Uncategorized' } }
  };
  if (O.empty) docs.items = {};
  if (O.title) docs.items.a1.title = O.title;
  var listeners = [];
  window.__db = docs;
  window.__writes = [];
  function snapDocs(col) { return Object.keys(docs[col]).map(function (id) { return { id: id, data: function () { return JSON.parse(JSON.stringify(docs[col][id])); } }; }); }
  function fire(col) { listeners.forEach(function (l) { if (l.col === col && !l.doc) l.fn({ docs: snapDocs(col), metadata: { fromCache: false } }); if (l.col === col && l.doc) l.fn(docRef(col, l.doc).snap()); }); }
  function docRef(col, id) {
    var ref = {
      snap: function () { var d = docs[col][id]; return { exists: !!d, id: id, data: function () { return d ? JSON.parse(JSON.stringify(d)) : undefined; } }; },
      get: function () { return Promise.resolve(ref.snap()); },
      set: function (v) { window.__writes.push(['set', col, id, v]); docs[col][id] = JSON.parse(JSON.stringify(v)); fire(col); return Promise.resolve(); },
      update: function (v) { window.__writes.push(['update', col, id, v]); if (window.__failUpdate && window.__failUpdate === id) return Promise.reject(new Error('refused')); if (!docs[col][id]) return Promise.reject(new Error('missing')); Object.assign(docs[col][id], JSON.parse(JSON.stringify(v))); fire(col); return Promise.resolve(); },
      onSnapshot: function (fn) { listeners.push({ col: col, doc: id, fn: fn }); setTimeout(function () { fn(ref.snap()); }, 0); }
    };
    return ref;
  }
  var db = {
    collection: function (col) {
      return {
        doc: function (id) { return docRef(col, id); },
        onSnapshot: function (fn, err) {
          if (col === 'items' && O.itemsError) {
            window.__subs = (window.__subs || 0) + 1;
            if (window.__subs <= (O.errorTimes || 1)) { setTimeout(function () { err && err({ code: O.itemsError, message: 'x' }); }, 0); return; }
          }
          listeners.push({ col: col, fn: fn });
          if (col === 'items' && O.cacheFirst) setTimeout(function () { fn({ docs: [], metadata: { fromCache: true } }); }, 0);
          setTimeout(function () { fn({ docs: snapDocs(col), metadata: { fromCache: false } }); }, O.cacheFirst ? 600 : 0);
        }
      };
    }
  };
  window.claude = { use: function (name) { if (name === 'db' && O.noDb) return Promise.resolve(null); return Promise.resolve(name === 'db' ? db : { me: function () { return Promise.resolve({ name: 'Test Person' }); } }); } };
})();
