/* PsychStudy colour schemes. Loaded right after js/skins.js (the shared file, which is NOT edited) on the
   PsychStudy home and on every book page, so one choice in Aa colours the whole app.
   Adds four PsychStudy schemes (light and dark) to Skins and shows them first in the colour picker,
   followed by the shared isaymotion colour themes. Default: Lavender dusk.
   The choice is stored under the PsychStudy key "p:v1:skin" whichever page sets it. */
(function () {
  if (!window.Skins) return;
  var PS = {"ps-lavender":{"name":"Lavender dusk","light":{"night":"#3F3270","night-deep":"#2C2252","night-ink":"#F4F1FC","night-ink-2":"#D6CFF0","leaf-ink":"#A2453C","paper":"#F7F5FC","surface":"#FFFFFF","tint":"#ECE8F7","side":"#F1EEFA","ink":"#221C38","ink-2":"#463F5E","ink-3":"#5F5878","rule":"#DDD7EF","accent":"#B9473D","accent-ink":"#FFFFFF","good":"#2E7D4F","bad":"#C8364B","focus":"#2B6CB0","mark":"#FFE3B8","upd-bg":"#FFF3DE","hero-a":"#ECE8F7","hero-b":"#FBE3DF","hero-c":"#FDF0EC","petal-a":"#FDF0EC","petal-b":"#CFC6EE"},"dark":{"night":"#0E0C16","night-deep":"#09080F","night-ink":"#E6E1F5","night-ink-2":"#BDB4DA","leaf-ink":"#F08A80","paper":"#13111C","surface":"#1E1A2C","tint":"#272043","side":"#110F19","ink":"#E6E1F5","ink-2":"#C4BCDD","ink-3":"#9E96BA","rule":"#2E2843","accent":"#F08A80","accent-ink":"#2A0D09","good":"#6FD39A","bad":"#FF7F8E","focus":"#8EC2FF","mark":"#5A3A14","upd-bg":"#2A1E10","hero-a":"#272043","hero-b":"#3B1F1C","hero-c":"#1E1A2C","petal-a":"#C4B9EA","petal-b":"#7D6FB3"}},"ps-lagoon":{"name":"Lagoon","light":{"night":"#1B5E63","night-deep":"#124347","night-ink":"#F1FAFA","night-ink-2":"#C6E3E3","leaf-ink":"#A0521C","paper":"#F4FAFA","surface":"#FFFFFF","tint":"#E2F1F1","side":"#EDF6F6","ink":"#143033","ink-2":"#36504F","ink-3":"#536B6B","rule":"#CFE3E3","accent":"#B35A1F","accent-ink":"#FFFFFF","good":"#2E7D4F","bad":"#C8364B","focus":"#2B6CB0","mark":"#FFE3B8","upd-bg":"#FFF3DE","hero-a":"#E2F1F1","hero-b":"#FBE7D6","hero-c":"#FDF2E8","petal-a":"#FDF2E8","petal-b":"#B5DCDC"},"dark":{"night":"#0A1415","night-deep":"#070E0F","night-ink":"#DCEEEE","night-ink-2":"#A9D6D6","leaf-ink":"#F09A5E","paper":"#0F1A1B","surface":"#172526","tint":"#16302F","side":"#0C1617","ink":"#DCEEEE","ink-2":"#B3CFCF","ink-3":"#8BAEAE","rule":"#24393A","accent":"#F09A5E","accent-ink":"#2A1305","good":"#6FD39A","bad":"#FF7F8E","focus":"#8EC2FF","mark":"#5A3A14","upd-bg":"#2A1E10","hero-a":"#16302F","hero-b":"#3A2516","hero-c":"#172526","petal-a":"#A9D6D6","petal-b":"#4F8E8E"}},"ps-sage":{"name":"Sage and clay","light":{"night":"#3E5A3A","night-deep":"#2B4128","night-ink":"#F2F6EE","night-ink-2":"#CFDDC7","leaf-ink":"#954A2A","paper":"#F6F8F2","surface":"#FFFFFF","tint":"#E7EEDF","side":"#EFF3EA","ink":"#1E2A1C","ink-2":"#3F4C3C","ink-3":"#5A6656","rule":"#D6E0CC","accent":"#A3522F","accent-ink":"#FFFFFF","good":"#2E7D4F","bad":"#C8364B","focus":"#2B6CB0","mark":"#FFE3B8","upd-bg":"#FFF3DE","hero-a":"#E7EEDF","hero-b":"#F5E1D6","hero-c":"#FAEFE8","petal-a":"#FAEFE8","petal-b":"#C5D6B9"},"dark":{"night":"#0C120B","night-deep":"#080C07","night-ink":"#E1EAD9","night-ink-2":"#B9CDAE","leaf-ink":"#DA8A68","paper":"#111810","surface":"#1B2519","tint":"#22301F","side":"#0E140D","ink":"#E1EAD9","ink-2":"#BFCDB6","ink-3":"#97A88D","rule":"#2A3727","accent":"#DA8A68","accent-ink":"#2A1006","good":"#6FD39A","bad":"#FF7F8E","focus":"#8EC2FF","mark":"#5A3A14","upd-bg":"#2A1E10","hero-a":"#22301F","hero-b":"#3A2116","hero-c":"#1B2519","petal-a":"#B9CDAE","petal-b":"#5E7A52"}},"ps-harbor":{"name":"Harbor","light":{"night":"#234B66","night-deep":"#173448","night-ink":"#EFF5FA","night-ink-2":"#C4D7E6","leaf-ink":"#7E5306","paper":"#F4F8FB","surface":"#FFFFFF","tint":"#E3EDF4","side":"#EDF3F8","ink":"#15283A","ink-2":"#36495B","ink-3":"#536475","rule":"#CFDDE8","accent":"#8A5A06","accent-ink":"#FFFFFF","good":"#2E7D4F","bad":"#C8364B","focus":"#2B6CB0","mark":"#FFE3B8","upd-bg":"#FFF3DE","hero-a":"#E3EDF4","hero-b":"#FAEBCF","hero-c":"#FDF5E6","petal-a":"#FDF5E6","petal-b":"#B6CDE0"},"dark":{"night":"#09111A","night-deep":"#060B11","night-ink":"#DDE8F1","night-ink-2":"#A9C6DE","leaf-ink":"#EBB24E","paper":"#0E1720","surface":"#15222E","tint":"#1A2F42","side":"#0B141C","ink":"#DDE8F1","ink-2":"#B5C8D8","ink-3":"#8CA3B8","rule":"#233547","accent":"#EBB24E","accent-ink":"#2A1A02","good":"#6FD39A","bad":"#FF7F8E","focus":"#8EC2FF","mark":"#5A3A14","upd-bg":"#2A1E10","hero-a":"#1A2F42","hero-b":"#3A2A0C","hero-c":"#15222E","petal-a":"#A9C6DE","petal-b":"#4F7898"}}};
  var ORDER = ['ps-lavender', 'ps-lagoon', 'ps-sage', 'ps-harbor'];
  var KEY = 'p:v1:skin', DEF = 'ps-lavender';
  for (var id in PS) Skins.data[id] = PS[id];
  function read() { try { var v = JSON.parse(localStorage.getItem(KEY)); return v && v !== 'app' && Skins.data[v] ? v : DEF; } catch (e) { return DEF; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v === 'app' ? DEF : v)); } catch (e) {} }
  var baseInit = Skins.init, baseApply = Skins.apply;
  Skins.init = function () { baseInit({ get: read, set: write }); };
  Skins.apply = function (id) { baseApply(id === 'app' ? DEF : id); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function short(n) { return n.replace('Manila Bay sunset', 'Sunset').replace('Indigo handheld', 'Indigo').replace('Sepia paper', 'Sepia').replace('Lavender dusk', 'Lavender').replace('Sage and clay', 'Sage & clay'); }
  function opt(id, cur) {
    var d = Skins.data[id], p = d.light || d.dark;
    return '<label class="skin-opt" title="' + esc(d.name) + '"><input type="radio" name="skin" value="' + id + '"' + (id === cur ? ' checked' : '') + '>' +
      '<span class="skin-dot" aria-hidden="true" style="--sw-a:' + p.night + ';--sw-b:' + p.paper + ';--sw-c:' + p.accent + '"></span>' +
      '<span class="skin-name">' + esc(short(d.name)) + '</span></label>';
  }
  function note(id) { var d = Skins.data[id]; return d ? d.name + ' · ' + (d.fixed ? (d.fixed === 'light' ? 'light only' : 'dark only') : 'light and dark') : ''; }
  Skins.pickerHTML = function (title) {
    var cur = Skins.current(); if (cur === 'app') cur = DEF;
    var shared = Skins.ids.filter(function (id) { return id !== 'app' && !PS[id]; });
    return '<div class="skin-pick"><p class="text-size-panel__title">' + esc(title || 'Colour') + '</p>' +
      '<p class="skin-sub">PsychStudy colours</p><div class="skin-grid" role="radiogroup" aria-label="PsychStudy colours">' + ORDER.map(function (id) { return opt(id, cur); }).join('') + '</div>' +
      '<p class="skin-sub">More colours</p><div class="skin-grid" role="radiogroup" aria-label="More colours">' + shared.map(function (id) { return opt(id, cur); }).join('') + '</div>' +
      '<p class="skin-note" data-skin-note>' + esc(note(cur)) + '</p></div>';
  };
  var st = document.createElement('style');
  st.textContent = '.skin-sub{margin:12px 0 6px;font-size:.78rem;font-weight:700;letter-spacing:.02em;color:var(--ink-2)}';
  document.head.appendChild(st);
  /* Apply right away (before the page script runs) so there is no flash of the book's own colours. */
  baseApply(read());
})();
