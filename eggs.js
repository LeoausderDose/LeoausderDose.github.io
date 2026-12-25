// Small easter eggs. Delete this file and eggs.css to remove them.
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  // Console note
  console.log("F = k_B T L / \u27e8\u03b4x\u00b2\u27e9\nYou found the calibration.");

  var footer = document.querySelector("footer p");
  if (footer) {
    // Brownian full stop: jiggles on hover, a click applies force
    var dot = el("button", "egg-dot");
    dot.type = "button";
    dot.setAttribute("aria-label", "A tethered bead");
    var bead = el("span");
    dot.appendChild(bead);
    footer.appendChild(dot);
    var amp = 4, timer = null;
    var jiggle = function (on) {
      clearInterval(timer);
      bead.style.transform = "";
      if (!on) return;
      timer = setInterval(function () {
        var x = (Math.random() - 0.5) * 2 * amp, y = (Math.random() - 0.5) * 2 * amp;
        bead.style.transform = "translate(" + x + "px," + y + "px)";
      }, 60);
    };
    dot.addEventListener("pointerenter", function () { jiggle(true); });
    dot.addEventListener("pointerleave", function () { amp = 4; jiggle(false); });
    dot.addEventListener("blur", function () { amp = 4; jiggle(false); });
    dot.addEventListener("click", function () { amp = Math.max(0.4, amp / 2); jiggle(true); });

    // Magnetic tweezer: only the magnets move. Closer magnets, more force on the bead.
    // Force: Marko-Siggia worm-like chain, P = 50 nm, kT = 4.11 pN nm
    var tether = el("span", "egg-tether");
    var scene = document.createElementNS(NS, "svg");
    scene.setAttribute("viewBox", "0 0 80 150");
    var shape = function (tag, cls, attrs) {
      var s = document.createElementNS(NS, tag);
      s.setAttribute("class", cls);
      for (var k in attrs) s.setAttribute(k, attrs[k]);
      scene.appendChild(s);
      return s;
    };
    var magnets = shape("g", "egg-magnets", { tabindex: 0, role: "slider",
      "aria-label": "Magnet height (drag, or use the arrow keys)", "aria-orientation": "vertical",
      "aria-valuemin": 0, "aria-valuemax": 100 });
    var grab = document.createElementNS(NS, "rect");
    grab.setAttribute("class", "egg-grab");
    grab.setAttribute("x", 14); grab.setAttribute("y", -4);
    grab.setAttribute("width", 52); grab.setAttribute("height", 23);
    magnets.appendChild(grab);
    [[22, "N"], [42, "S"]].forEach(function (m) {
      var r = document.createElementNS(NS, "rect");
      r.setAttribute("x", m[0]); r.setAttribute("y", 1);
      r.setAttribute("width", 16); r.setAttribute("height", 13);
      var t = document.createElementNS(NS, "text");
      t.setAttribute("x", m[0] + 8); t.setAttribute("y", 11);
      t.textContent = m[1];
      magnets.append(r, t);
    });
    var dna = shape("path", "egg-strand", {});
    shape("line", "egg-surface", { x1: 8, x2: 72, y1: 141, y2: 141 });
    var ball = shape("circle", "egg-bead", { cx: 40, r: 9 });
    var readout = el("span", "egg-readout");
    readout.setAttribute("aria-live", "polite");
    tether.append(readout, scene);
    footer.parentNode.appendChild(tether);

    var REST = 16, MAX = 70, BASE = 140, TRAVEL = 43;
    var mag = 0, z = 0, start = null, lost = false, frame = null;
    var slow = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.035;
    var force = function (x) { return (4.11 / 50) * (1 / (4 * (1 - x) * (1 - x)) - 0.25 + x); };
    // Force grows exponentially as the magnets approach: 0.005 to 80 pN
    var applied = function () { return 0.005 * Math.pow(16000, mag); };
    var equilibrium = function (f) {
      var lo = 0, hi = 0.999;
      for (var i = 0; i < 30; i++) {
        var mid = (lo + hi) / 2;
        if (force(mid) < f) lo = mid; else hi = mid;
      }
      return lo;
    };

    // The tangle shrinks as the relative extension z grows
    var draw = function () {
      var slack = Math.pow(1 - z, 0.8);
      var cur = REST + z * (MAX - REST);
      var top = BASE - cur + 9, pts = [];
      for (var i = 0; i <= 160; i++) {
        var s = i / 160, env = Math.sqrt(Math.sin(Math.PI * s)) * slack;
        pts.push([
          40 + env * (11 * Math.sin(3 * Math.PI * s) + 6 * Math.sin(7 * Math.PI * s + 1)),
          Math.min(BASE - 3, BASE + (top - BASE) * s + env * (7 * Math.sin(6 * Math.PI * s) + 4 * Math.sin(4 * Math.PI * s + 2)))
        ]);
      }
      dna.setAttribute("d", pts.map(function (p, i) {
        return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
      }).join(""));
      ball.setAttribute("cy", BASE - cur);
      magnets.setAttribute("transform", "translate(0 " + (TRAVEL * mag).toFixed(1) + ")");
      magnets.setAttribute("aria-valuenow", Math.round(100 * mag));
    };
    var tick = function () {
      frame = null;
      var goal = equilibrium(applied());
      z += (goal - z) * slow;
      if (Math.abs(goal - z) < 0.001) z = goal;
      draw();
      if (force(z) > 65) {
        lost = true; start = null;
        tether.classList.add("lost");
        readout.textContent = "Tether lost.";
        setTimeout(function () {
          lost = false; mag = 0; z = 0;
          tether.classList.remove("lost");
          readout.textContent = "";
          draw();
        }, 2000);
        return;
      }
      if (z !== goal) frame = requestAnimationFrame(tick);
    };
    var move = function (m) {
      if (lost) return;
      mag = Math.min(1, Math.max(0, m));
      var f = applied();
      readout.textContent = f.toFixed(f < 1 ? 2 : 1) + " pN";
      magnets.setAttribute("aria-valuetext", readout.textContent);
      draw();
      if (!frame) frame = requestAnimationFrame(tick);
    };
    // Screen pixels per unit of magnet travel
    var px = function () { return TRAVEL * scene.getBoundingClientRect().height / 150; };
    magnets.addEventListener("pointerdown", function (e) {
      if (lost) return;
      e.preventDefault();
      start = e.clientY - mag * px();
      magnets.setPointerCapture(e.pointerId);
    });
    magnets.addEventListener("pointermove", function (e) {
      if (start !== null) move((e.clientY - start) / px());
    });
    var release = function () { start = null; };
    magnets.addEventListener("pointerup", release);
    magnets.addEventListener("pointercancel", release);
    magnets.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") move(mag + 0.05);
      else if (e.key === "ArrowUp") move(mag - 0.05);
      else return;
      e.preventDefault();
    });
    draw();
  }

  // Supercoiling: each theme toggle adds a turn, the tenth one buckles
  var btn = document.getElementById("theme-btn");
  if (btn) {
    var turns = 0;
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "egg-dna");
    svg.setAttribute("viewBox", "0 0 80 30");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(NS, "path");
    svg.appendChild(path);
    btn.parentNode.insertBefore(svg, btn);
    var strand = function (sign) {
      var d = "";
      for (var x = 0; x <= 80; x++) {
        var y = 22 + sign * 5 * Math.sin(Math.PI * turns * x / 80);
        d += (x ? "L" : "M") + x + " " + y.toFixed(1);
      }
      return d;
    };
    var plectoneme = function () {
      var a = "M0 22L32 22", b = "M80 22L48 22";
      for (var i = 0; i <= 20; i++) {
        var y = 22 - i, s = 5 * Math.sin(Math.PI * i / 5);
        a += "L" + (40 - 8 * (i === 0) + s).toFixed(1) + " " + y;
        b += "L" + (40 + 8 * (i === 0) - s).toFixed(1) + " " + y;
      }
      return a + b;
    };
    btn.addEventListener("click", function () {
      turns = turns >= 10 ? 1 : turns + 1;
      svg.classList.add("on");
      path.setAttribute("d", turns >= 10 ? plectoneme() : strand(1) + strand(-1));
    });
  }

  // Type "hv" and the letters of the name turn, always clockwise.
  // Two half turns make a full circle.
  var name = document.querySelector(".hero h1");
  if (name) {
    var letters = [], typed = "", angle = 0, busy = false;
    var text = name.textContent.trim();
    name.setAttribute("aria-label", text);
    name.textContent = "";
    text.split(" ").forEach(function (word, i) {
      if (i) name.appendChild(document.createTextNode(" "));
      var w = el("span", "egg-word");
      w.setAttribute("aria-hidden", "true");
      word.split("").forEach(function (c) {
        var s = el("span", "egg-glyph", c);
        letters.push(s);
        w.appendChild(s);
      });
      name.appendChild(w);
    });
    var step = function () {
      angle += 180;
      letters.forEach(function (s, i) {
        s.style.transitionDelay = i * 50 + "ms";
        s.style.transform = "rotate(" + angle + "deg)";
      });
    };
    document.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-2);
      if (typed !== "hv" || busy) return;
      busy = true;
      step();
      setTimeout(step, 1800);
      setTimeout(function () { busy = false; }, 3200);
    });
  }

  // Bead tracking: hovering over the portrait shows rings, a tracking box and x, y, z.
  // The rings widen with "height", as in a look-up table. The numbers are just for show.
  var img = document.querySelector(".portrait img");
  if (img) {
    var frame = el("span", "egg-frame");
    img.parentNode.insertBefore(frame, img);
    var rings = el("span", "egg-rings");
    var roi = el("span", "egg-roi");
    var xyz = el("span", "egg-xyz");
    [rings, roi, xyz].forEach(function (n) { n.setAttribute("aria-hidden", "true"); });
    frame.append(img, rings, roi, xyz);
    var track = function (e) {
      var r = frame.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top, z = 1 - y / r.height;
      frame.style.setProperty("--x", x + "px");
      frame.style.setProperty("--y", y + "px");
      frame.style.setProperty("--ring", (7 + 9 * z).toFixed(1) + "px");
      xyz.textContent = "x " + x.toFixed(0) + "  y " + y.toFixed(0) + "  z " + (0.5 + 3 * z).toFixed(2) + " \u00b5m";
      frame.classList.add("on");
    };
    var off = function () { frame.classList.remove("on"); };
    frame.addEventListener("pointermove", track);
    frame.addEventListener("pointerdown", track);
    frame.addEventListener("pointerleave", off);
    frame.addEventListener("pointercancel", off);
  }

  // Melting point: the letters drip on hover
  var link = document.querySelector('.p-title a[href*="2024GL109751"]');
  if (link && link.textContent.indexOf("Melting Point") !== -1) {
    var full = link.textContent;
    var parts = full.split("Melting Point");
    var melt = el("span", "egg-melt");
    melt.setAttribute("aria-hidden", "true");
    "Melting Point".split("").forEach(function (c, i) {
      if (c === " ") { melt.appendChild(document.createTextNode(" ")); return; }
      var s = el("span", null, c);
      s.style.setProperty("--drip", (2 + (i * 5) % 7) + "px");
      melt.appendChild(s);
    });
    link.setAttribute("aria-label", full);
    link.textContent = parts[0];
    link.append(melt, parts[1]);
  }
})();
