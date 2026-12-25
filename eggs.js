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

    // Pull the bead: vertical magnetic tweezer. Surface below, magnets above.
    // Force: Marko-Siggia worm-like chain, P = 50 nm, kT = 4.11 pN nm
    var tether = el("span", "egg-tether");
    var scene = document.createElementNS(NS, "svg");
    scene.setAttribute("viewBox", "0 0 80 190");
    var shape = function (tag, cls, attrs) {
      var s = document.createElementNS(NS, tag);
      s.setAttribute("class", cls);
      for (var k in attrs) s.setAttribute(k, attrs[k]);
      scene.appendChild(s);
      return s;
    };
    var magnets = shape("g", "egg-magnets", {});
    [[22, "N"], [42, "S"]].forEach(function (m) {
      var r = document.createElementNS(NS, "rect");
      r.setAttribute("x", m[0]); r.setAttribute("y", 1);
      r.setAttribute("width", 16); r.setAttribute("height", 13);
      var t = document.createElementNS(NS, "text");
      t.setAttribute("x", m[0] + 8); t.setAttribute("y", 11);
      t.textContent = m[1];
      magnets.append(r, t);
    });
    var strandA = shape("path", "egg-strand", {});
    var strandB = shape("path", "egg-strand second", {});
    shape("line", "egg-surface", { x1: 8, x2: 72, y1: 181, y2: 181 });
    var ball = shape("circle", "egg-bead", { cx: 40, r: 9, tabindex: 0, role: "button",
      "aria-label": "Pull the bead upwards (drag, or use the arrow keys)" });
    var readout = el("span", "egg-readout");
    readout.setAttribute("aria-live", "polite");
    tether.append(readout, scene);
    footer.parentNode.appendChild(tether);

    var REST = 34, MAX = 136, BASE = 180;
    var cur = REST, target = REST, start = null, lost = false, frame = null;
    var slow = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.035;
    var force = function (z) { return (4.11 / 50) * (1 / (4 * (1 - z) * (1 - z)) - 0.25 + z); };
    var ext = function () { return Math.min((cur - REST) / (MAX - REST), 0.999); };

    // The tangle shrinks as the relative extension z grows
    var draw = function () {
      var slack = Math.pow(1 - ext(), 0.8);
      var top = BASE - cur + 9, pts = [];
      for (var i = 0; i <= 160; i++) {
        var s = i / 160, env = Math.sqrt(Math.sin(Math.PI * s)) * slack;
        pts.push([
          40 + env * (17 * Math.sin(5 * Math.PI * s) + 9 * Math.sin(13 * Math.PI * s + 1)),
          Math.min(BASE - 3, BASE + (top - BASE) * s + env * (12 * Math.sin(11 * Math.PI * s) + 6 * Math.sin(7 * Math.PI * s + 2)))
        ]);
      }
      var a = "", b = "";
      pts.forEach(function (p, i) {
        var q = pts[Math.min(i + 1, 160)], r = pts[Math.max(i - 1, 0)];
        var dx = q[0] - r[0], dy = q[1] - r[1], n = Math.hypot(dx, dy) || 1;
        var o = 2.2 * Math.sin(2 * Math.PI * 12 * i / 160);
        var nx = -dy / n * o, ny = dx / n * o, c = i ? "L" : "M";
        a += c + (p[0] + nx).toFixed(1) + " " + (p[1] + ny).toFixed(1);
        b += c + (p[0] - nx).toFixed(1) + " " + (p[1] - ny).toFixed(1);
      });
      strandA.setAttribute("d", a);
      strandB.setAttribute("d", b);
      ball.setAttribute("cy", BASE - cur);
      magnets.setAttribute("transform", "translate(0 " + (14 * ext()).toFixed(1) + ")");
    };
    var tick = function () {
      frame = null;
      cur += (target - cur) * slow;
      if (Math.abs(target - cur) < 0.1) cur = target;
      var f = force(ext());
      draw();
      if (f > 65) {
        lost = true; start = null;
        tether.classList.add("lost");
        readout.textContent = "Tether lost.";
        setTimeout(function () {
          lost = false; cur = target = REST;
          tether.classList.remove("lost");
          readout.textContent = "";
          draw();
        }, 2000);
        return;
      }
      readout.textContent = cur > REST + 0.5 ? f.toFixed(f < 1 ? 2 : 1) + " pN" : "";
      if (cur !== target) frame = requestAnimationFrame(tick);
    };
    var pull = function (p) {
      if (lost) return;
      target = Math.min(MAX, Math.max(REST, p));
      if (!frame) frame = requestAnimationFrame(tick);
    };
    var release = function () { start = null; pull(REST); };
    ball.addEventListener("pointerdown", function (e) {
      if (lost) return;
      e.preventDefault();
      start = e.clientY + target;
      ball.setPointerCapture(e.pointerId);
    });
    ball.addEventListener("pointermove", function (e) {
      if (start !== null) pull(start - e.clientY);
    });
    ball.addEventListener("pointerup", release);
    ball.addEventListener("pointercancel", release);
    ball.addEventListener("blur", release);
    ball.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp") pull(target + 6);
      else if (e.key === "ArrowDown") pull(target - 6);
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

  // Type "hv": two quarter turns, always clockwise
  var typed = "", angle = 0, busy = false, turner, hide;
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-2);
    if (typed !== "hv" || busy) return;
    busy = true;
    clearTimeout(hide);
    if (!turner) {
      turner = el("div", "egg-turner");
      turner.append(el("span", "glyph", "\u2191"), el("span", "step"));
      document.body.appendChild(turner);
      turner.offsetWidth; // start the first rotation from 0 degrees
    }
    var step = function (label) {
      angle += 90;
      turner.firstChild.style.transform = "rotate(" + angle + "deg)";
      turner.lastChild.textContent = label;
    };
    turner.classList.add("on");
    step("h\u03bd");
    setTimeout(function () { step("\u0394"); }, 1100);
    setTimeout(function () { busy = false; }, 1700);
    hide = setTimeout(function () { turner.classList.remove("on"); }, 3500);
  });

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
