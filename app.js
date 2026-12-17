(function () {
  var KEY = "mcu-watch-order:seen";
  var data = window.MCU;
  var seen = {};
  try { seen = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { seen = {}; }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* private mode: keep in memory */ }
  }

  var SAGA = { infinity: "인피니티 사가", multiverse: "멀티버스 사가" };
  var CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function card(it, numbered) {
    var upcoming = !it.released;
    var goal = it.id === data.goal;
    var c = el(upcoming ? "div" : "label", "card" + (goal ? " goal" : "") + (upcoming ? " upcoming" : ""));
    c.id = "t-" + it.id;
    var input = null;
    if (!upcoming) {
      input = el("input");
      input.type = "checkbox";
      input.checked = !!seen[it.id];
      input.setAttribute("aria-label", it.title + " 봤어요");
      input.addEventListener("change", function () {
        if (input.checked) seen[it.id] = true; else delete seen[it.id];
        save();
        update();
      });
      c.appendChild(input);
    }
    var p = el("div", "poster");
    if (it.poster) {
      var img = el("img");
      img.src = it.poster;
      img.alt = "";
      img.loading = "lazy";
      img.onerror = function () { img.remove(); p.insertBefore(el("span", "alt", it.title), p.firstChild); };
      p.appendChild(img);
    } else {
      p.appendChild(el("span", "alt", it.title));
    }
    if (numbered) p.appendChild(el("span", "num", String(it.n)));
    if (!upcoming) {
      var box = el("span", "box");
      var i = el("i");
      i.innerHTML = CHECK;
      box.appendChild(i);
      p.appendChild(box);
    }
    c.appendChild(p);
    c.appendChild(el("p", "t", it.title));
    var m = el("p", "m", upcoming ? it.date + " 공개 " + it.kind : it.year + " " + it.kind);
    if (it.note) m.appendChild(el("span", "tag", it.note));
    if (it.optional) m.appendChild(el("span", "tag", "선택"));
    if (goal) m.appendChild(el("span", "tag goal-tag", "목표"));
    if (upcoming) m.appendChild(el("span", "tag", "공개 예정"));
    c.appendChild(m);
    c.appendChild(el("p", "s", it.synopsis));
    return c;
  }

  function sections(items) {
    var out = [];
    items.forEach(function (it) {
      var cur = out[out.length - 1];
      var follows = it.note || it.phase == null;
      if (!cur || (!follows && it.phase !== cur.phase)) {
        cur = { phase: it.phase, saga: it.saga, items: [] };
        out.push(cur);
      }
      cur.items.push(it);
    });
    return out;
  }

  var main = data.main.filter(function (x) { return !x.optional; });
  var extra = data.main.filter(function (x) { return x.optional; });
  main.forEach(function (x, i) { x.n = i + 1; });

  var list = document.getElementById("list");
  sections(main).forEach(function (s) {
    var sec = el("section", "phase");
    var ph = el("div", "ph");
    ph.appendChild(el("h2", null, "페이즈 " + s.phase));
    var years = s.items.map(function (x) { return x.year; });
    ph.appendChild(el("small", null, (SAGA[s.saga] || "") + ", " + years[0] + "~" + years[years.length - 1]));
    sec.appendChild(ph);
    var g = el("div", "grid");
    s.items.forEach(function (it) { g.appendChild(card(it, true)); });
    sec.appendChild(g);
    list.appendChild(sec);
  });

  var extraGrid = document.getElementById("extra");
  extra.forEach(function (it) { extraGrid.appendChild(card(it, false)); });
  document.getElementById("extra-count").textContent = extra.length + "편";

  var legacy = document.getElementById("legacy");
  data.legacy.forEach(function (it) { legacy.appendChild(card(it, false)); });
  document.getElementById("legacy-count").textContent = data.legacy.length + "편";

  var goalIndex = main.findIndex(function (x) { return x.id === data.goal; });
  var counted = main.slice(0, goalIndex + 1);

  function update() {
    var done = counted.filter(function (x) { return seen[x.id]; }).length;
    document.getElementById("left").textContent = counted.length - done;
    document.getElementById("count").textContent = done;
    document.getElementById("total").textContent = counted.length;
    document.getElementById("bar-fill").style.width = (done / counted.length * 100) + "%";
    var bar = document.getElementById("bar");
    bar.setAttribute("aria-valuemax", counted.length);
    bar.setAttribute("aria-valuenow", done);
  }

  function markRowEnds() {
    document.querySelectorAll(".grid").forEach(function (g) {
      var cards = g.children;
      for (var i = 0; i < cards.length; i++) {
        var next = cards[i + 1];
        cards[i].classList.toggle("row-end", !next || next.offsetTop !== cards[i].offsetTop);
      }
    });
  }

  document.getElementById("next").addEventListener("click", function () {
    var target = counted.find(function (x) { return !seen[x.id]; }) || main[goalIndex];
    var node = document.getElementById("t-" + target.id);
    var top = node.getBoundingClientRect().top + window.scrollY - document.querySelector(".top").offsetHeight - 24;
    window.scrollTo({ top: top });
    var input = node.querySelector("input");
    if (input) input.focus({ preventScroll: true });
  });

  fetch("https://api.github.com/repos/lcalmsky/mcu-watch-order")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (repo) {
      if (!repo || typeof repo.stargazers_count !== "number") return;
      var n = document.getElementById("star-count");
      n.textContent = repo.stargazers_count.toLocaleString("ko-KR");
      n.hidden = false;
    })
    .catch(function () {});

  update();
  markRowEnds();
  window.addEventListener("resize", markRowEnds);
})();
