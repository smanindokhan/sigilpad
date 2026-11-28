// Lets the real Sigilpad page run in a browser tab: a stand-in for the Tauri calls it makes.
// Notes live in sessionStorage, so every new visit starts from the same sample notes and nothing is kept.
(function () {
  var KEY = 'sigilpad-demo:';
  var VERSION = window.__DEMO_VERSION__ || '';
  var read = function (n, k) { try { var v = sessionStorage.getItem(KEY + n + ':' + k); return v == null ? undefined : JSON.parse(v); } catch (e) { return undefined; } };
  var write = function (n, k, v) { try { sessionStorage.setItem(KEY + n + ':' + k, JSON.stringify(v)); } catch (e) {} };

  // sample notes, with dates relative to now
  var now = Date.now(), H = 36e5;
  var mk = function (title, html, extra) {
    return Object.assign({ id: 'demo-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-'), title: title, html: html, pinned: false, open: false, updated: now, dueAt: null, notified: false, lock: null, tags: [], folder: null, pos: null }, extra);
  };
  var SEED = [
    mk('Sunday dump', '<div>This note works. Type here.</div><div data-cb="0">Tick this one</div><div data-cb="1">Add a tag above</div><div data-cb="0">Call mum back</div>', { open: true, tags: ['ideas'], updated: now - 0.2 * H }),
    mk('Groceries', '<div data-cb="0">oat milk</div><div data-cb="1">eggs</div><div data-cb="0">basil</div>', { open: true, tags: ['home'], folder: 'f-home', updated: now - 3 * H }),
    mk('Launch plan', '<h2>This week</h2><div data-cb="1">Ship v0.2</div><div data-cb="1">Fix the folder bug</div><div data-cb="0">Tell a friend</div><pre>cargo tauri build</pre>', { pinned: true, tags: ['work', 'urgent'], folder: 'f-work', updated: now - 2 * H }),
    mk('Acme kickoff', '<div>Agenda, budget, who owns what.</div>', { tags: ['work'], folder: 'f-clients', updated: now - 5 * H }),
    mk('Gift ideas', '<div>Mum: the good tea. Sam: a plant.</div>', { tags: ['home', 'ideas'], folder: 'f-home', updated: now - 9 * H }),
    mk('Trip to Lisbon', '<div>Tram 28, pastel de nata, sunset at the miradouro.</div>', { tags: ['ideas'], updated: now - 26 * H }),
    mk('Book list', '<div>Piranesi. The Overstory. Braiding Sweetgrass.</div>', { updated: now - 50 * H }),
    mk('Random 3am idea', '<div>A notes app that lives on the desktop.</div>', { tags: ['ideas'], updated: now - 90 * H })
  ];
  var SETTINGS = { folders: [{ id: 'f-work', name: 'Work' }, { id: 'f-clients', name: 'Clients', parent: 'f-work' }, { id: 'f-home', name: 'Home' }], folderFilter: 'all', activeId: SEED[0].id };

  function Store(name) { this.n = name; }
  Store.load = function (name) {
    var s = new Store(name);
    if (name === 'notes.json' && read(name, 'notes') === undefined) { write(name, 'notes', SEED); write(name, 'settings', SETTINGS); }
    return Promise.resolve(s);
  };
  Store.prototype.get = function (k) { return Promise.resolve(read(this.n, k)); };
  Store.prototype.set = function (k, v) { write(this.n, k, v); return Promise.resolve(); };
  Store.prototype['delete'] = function (k) { try { sessionStorage.removeItem(KEY + this.n + ':' + k); } catch (e) {} return Promise.resolve(); };
  Store.prototype.save = function () { return Promise.resolve(); };
  Store.prototype.close = function () { return Promise.resolve(); };

  var download = function (path, contents) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([contents], { type: 'text/markdown' }));
    a.download = String(path).split(/[\\/]/).pop() || 'note.md';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  };
  var tell = function (full) { try { parent.postMessage({ sigilpad: 'mode', full: !!full }, location.origin); } catch (e) {} };

  var commands = {
    hotkey_ok: function () { return true; },
    get_geometry: function () { return { x: 120, y: 120, w: 340, h: 452 }; },
    set_mode: function (a) { tell(a.full); },
    save_text: function (a) { download(a.path, a.contents); },
    win_minimize: function () {}, win_toggle_max: function () {}, win_hide: function () {},
    show_in_folder: function () {}
  };

  window.__TAURI__ = {
    store: { Store: Store },
    core: { invoke: function (cmd, args) { var f = commands[cmd]; return Promise.resolve(f ? f(args || {}) : undefined); } },
    event: { listen: function () { return Promise.resolve(function () {}); } },
    window: { getCurrentWindow: function () { return { setAlwaysOnTop: function () {}, setAlwaysOnBottom: function () {} }; } },
    app: { getVersion: function () { return Promise.resolve(VERSION); } },
    path: {
      join: function () { return Promise.resolve([].slice.call(arguments).join('\\')); },
      appDataDir: function () { return Promise.resolve('C:\\Users\\you\\AppData\\Roaming\\com.sigilpad.app'); }
    },
    notification: { isPermissionGranted: function () { return Promise.resolve(false); }, requestPermission: function () { return Promise.resolve('denied'); }, sendNotification: function () {} },
    dialog: {
      save: function (o) { return Promise.resolve((o && o.defaultPath) || 'note.md'); },
      open: function (o) {
        // Moving the notes file is a desktop thing; exporting everything works by downloading each note.
        if (o && /where Sigilpad saves/i.test(o.title || '')) { alert('Choosing a notes folder needs the desktop app. This page keeps its sample notes in the browser only.'); return Promise.resolve(null); }
        return Promise.resolve('sigilpad-notes');
      }
    }
  };
})();
