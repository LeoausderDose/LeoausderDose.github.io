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
  if (footer) (function () {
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
    scene.setAttribute("viewBox", "0 4 80 106");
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
    grab.setAttribute("x", 14); grab.setAttribute("y", 4);
    grab.setAttribute("width", 52); grab.setAttribute("height", 34);
    magnets.appendChild(grab);
    // Two vertically magnetized magnets side by side, antiparallel
    [[24, ["N", "S"]], [43, ["S", "N"]]].forEach(function (m) {
      m[1].forEach(function (pole, half) {
        var cls = pole === "N" ? "egg-n" : "egg-s";
        var r = document.createElementNS(NS, "rect");
        r.setAttribute("class", cls);
        r.setAttribute("x", m[0]); r.setAttribute("y", 6 + 15 * half);
        r.setAttribute("width", 13); r.setAttribute("height", 15);
        var t = document.createElementNS(NS, "text");
        t.setAttribute("class", cls + "-label");
        t.setAttribute("x", m[0] + 6.5); t.setAttribute("y", 17 + 15 * half);
        t.textContent = pole;
        magnets.append(r, t);
      });
    });
    var dna = shape("path", "egg-strand", {});
    shape("line", "egg-surface", { x1: 8, x2: 72, y1: 105, y2: 105 });
    var ball = shape("circle", "egg-bead", { cx: 40, r: 9 });
    // DNA and bead share a group, so they can leave the surface together
    var flyer = shape("g", "egg-flyer", {});
    flyer.append(dna, ball);
    var readout = el("span", "egg-readout");
    readout.setAttribute("aria-live", "polite");
    readout.textContent = "drag magnets";
    tether.append(readout, scene);
    footer.parentNode.appendChild(tether);

    var REST = 20, MAX = 36, BASE = 104, TRAVEL = 20;
    var mag = 0, z = 0, start = null, lost = false, frame = null;
    var slow = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.08;
    var force = function (x) { return (4.11 / 50) * (1 / (4 * (1 - x) * (1 - x)) - 0.25 + x); };
    // Force grows exponentially as the magnets approach: 0.02 to 120 pN
    var applied = function () { return 0.02 * Math.pow(6000, mag); };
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
      if (!lost) dna.setAttribute("d", pts.map(function (p, i) {
        return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
      }).join(""));
      if (!lost) ball.setAttribute("cy", BASE - cur);
      magnets.setAttribute("transform", "translate(0 " + (TRAVEL * mag).toFixed(1) + ")");
      magnets.setAttribute("aria-valuenow", Math.round(100 * mag));
    };
    var tick = function () {
      frame = null;
      var goal = equilibrium(applied());
      z += (goal - z) * slow;
      if (Math.abs(goal - z) < 0.001) z = goal;
      draw();
      if (!lost && force(z) > 65) {
        // The dig/anti-dig bond at the surface breaks: bead and DNA fly off together
        lost = true;
        tether.classList.add("lost");
        readout.textContent = "Tether lost.";
      }
      if (!lost && z !== goal) frame = requestAnimationFrame(tick);
    };
    var move = function (m) {
      mag = Math.min(1, Math.max(0, m));
      if (!lost) {
        var f = applied();
        readout.textContent = f.toFixed(f < 1 ? 2 : 1) + " pN";
      }
      magnets.setAttribute("aria-valuetext", readout.textContent);
      draw();
      if (!lost && !frame) frame = requestAnimationFrame(tick);
    };
    // Screen pixels per unit of magnet travel
    var px = function () { return TRAVEL * scene.getBoundingClientRect().height / 106; };
    magnets.addEventListener("pointerdown", function (e) {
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
  })();

  // Supercoiling: twisted DNA in the dark theme, a supercoil in the light theme.
  // Both strands wind around one backbone, so the helix survives the buckling.
  var btn = document.getElementById("theme-btn");
  if (btn) (function () {
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "egg-dna");
    svg.setAttribute("viewBox", "0 -8 120 52");
    svg.setAttribute("aria-hidden", "true");
    var group = document.createElementNS(NS, "g");
    svg.appendChild(group);
    var strands = [1, -1].map(function (sign) {
      var p = document.createElementNS(NS, "path");
      if (sign < 0) p.setAttribute("class", "second");
      group.appendChild(p);
      return { sign: sign, path: p };
    });
    btn.parentNode.insertBefore(svg, btn);

    var straight = [[0, 34], [120, 34]];
    // Left tail, up one side of the plectoneme, end loop, down the other, right tail
    var buckled = function (g) {
      var pts = [[0, 34]], H = 30 * g, R = 7 * g, i;
      var x = function (h) { return R * Math.cos(2 * Math.PI * (H ? h / H : 0)); };
      for (i = 0; i <= 50; i++) pts.push([60 - x(H * i / 50), 34 - H * i / 50]);
      for (i = 1; i < 16; i++) {
        var t = Math.PI * i / 16;
        pts.push([60 - R * Math.cos(t), 34 - H - R * Math.sin(t)]);
      }
      for (i = 50; i >= 0; i--) pts.push([60 + x(H * i / 50), 34 - H * i / 50]);
      pts.push([120, 34]);
      return pts;
    };

    // Resample the backbone, round off its corners, then offset sideways by a sine
    var strand = function (backbone, halfWave, sign) {
      var pts = [backbone[0]];
      for (var i = 1; i < backbone.length; i++) {
        var p = backbone[i - 1], q = backbone[i];
        var n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.6);
        for (var k = 1; k <= n; k++) {
          pts.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
        }
      }
      var last = pts.length - 1;
      var smooth = pts.map(function (_, i) {
        var w = Math.min(5, i, last - i), x = 0, y = 0;
        for (var k = i - w; k <= i + w; k++) { x += pts[k][0]; y += pts[k][1]; }
        return [x / (2 * w + 1), y / (2 * w + 1)];
      });
      var s = 0;
      return smooth.map(function (p, i) {
        var q = smooth[Math.min(i + 1, last)], r = smooth[Math.max(i - 1, 0)];
        var dx = q[0] - r[0], dy = q[1] - r[1], len = Math.hypot(dx, dy) || 1;
        if (i) s += Math.hypot(p[0] - r[0], p[1] - r[1]);
        var o = sign * 2.2 * Math.sin(Math.PI * s / halfWave);
        return (i ? "L" : "M") + (p[0] - dy / len * o).toFixed(1) + " " + (p[1] + dx / len * o).toFixed(1);
      }).join("");
    };

    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var isLight = function () { return document.documentElement.dataset.theme === "light"; };
    var amount = 0, frame = null, timer = null;

    // amount: 0 is relaxed, 1 is fully supercoiled
    var draw = function () {
      var backbone = amount > 0 ? buckled(amount * amount * (3 - 2 * amount)) : straight;
      strands.forEach(function (st) {
        st.path.setAttribute("d", strand(backbone, 13, st.sign));
      });
    };
    var run = function (target, done) {
      var last = null;
      var tick = function (now) {
        var dt = last === null ? 0 : (now - last) / 1200;
        last = now;
        amount = target > amount ? Math.min(target, amount + dt) : Math.max(target, amount - dt);
        if (calm) amount = target;
        draw();
        if (amount !== target) frame = requestAnimationFrame(tick);
        else if (done) done();
      };
      frame = requestAnimationFrame(tick);
    };

    // Set the starting state without animation
    amount = isLight() ? 1 : 0;
    group.classList.toggle("low", isLight());
    draw();

    btn.addEventListener("click", function () {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      if (isLight()) {
        // first drift down, then supercoil
        group.classList.add("low");
        timer = setTimeout(function () { run(1); }, calm ? 0 : 600);
      } else {
        // first relax, then drift back to the middle of the line
        run(0, function () { group.classList.remove("low"); });
      }
    });
  })();

  // Type "hv" and the letters of the name turn, always clockwise.
  // Two half turns make a full circle.
  var name = document.querySelector(".hero h1");
  if (name) (function () {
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
  })();

  // Rotating magnets: circle the pointer three times around the portrait.
  // The photo dissolves into dots, winds into a DNA helix and comes back.
  var img = document.querySelector(".portrait img");
  if (img && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) (function () {
    var wound = 0, last = null, lastT = 0, running = false;

    var ease = function (t) {
      t = Math.min(1, Math.max(0, t));
      return t * t * (3 - 2 * t);
    };

    var play = function () {
      if (!img.complete || !img.naturalWidth) return;
      running = true;
      var box = img.getBoundingClientRect(), W = box.width, H = box.height;
      var M = 60, D = 5, dpr = window.devicePixelRatio || 1;

      // The photo cut into round dots (no pixel reading, so it also works from a local file)
      var sheet = document.createElement("canvas");
      sheet.width = Math.round(W); sheet.height = Math.round(H);
      var s = sheet.getContext("2d");
      var k = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      s.drawImage(img, (W - img.naturalWidth * k) / 2, (H - img.naturalHeight * k) / 2,
                  img.naturalWidth * k, img.naturalHeight * k);
      s.globalCompositeOperation = "destination-in";
      s.beginPath();
      for (var cy = D / 2; cy < H; cy += D) {
        for (var cx = D / 2; cx < W; cx += D) {
          s.moveTo(cx + D / 2, cy);
          s.arc(cx, cy, D / 2, 0, 2 * Math.PI);
        }
      }
      s.fill();

      // B-form proportions: pitch / diameter is about 1.7, right-handed
      var TURNS = 2.2, PAIRS = Math.round(10.5 * TURNS), GROOVE = 0.72 * Math.PI;
      var LEN = H + 80, R = LEN / TURNS / 1.7 / 2;
      var dots = [];
      for (var y = 0; y + D <= H; y += D) {
        for (var x = 0; x + D <= W; x += D) {
          var u = Math.random(), rung = Math.random() < 0.3;
          dots.push({
            x: x, y: y, u: u,
            // B-DNA: the strands are about 130 degrees apart, not 180,
            // which gives one narrow (minor) and one wide (major) groove
            strand: Math.random() < 0.5 ? 0 : GROOVE,
            // base-pair dots lie between the strands; 10.5 pairs per turn
            rung: rung ? Math.random() : null,
            ur: (Math.floor(u * PAIRS) + 0.5) / PAIRS,
            a: Math.random() * 2 * Math.PI, r: 20 + Math.random() * 60,
            jx: Math.random() * 6 - 3, jy: Math.random() * 6 - 3,
            delay: Math.random() * 0.6
          });
        }
      }

      var canvas = el("canvas", "egg-art");
      canvas.width = (W + 2 * M) * dpr; canvas.height = (H + 2 * M) * dpr;
      canvas.style.width = W + 2 * M + "px";
      canvas.style.height = H + 2 * M + "px";
      canvas.style.left = img.offsetLeft - M + "px";
      canvas.style.top = img.offsetTop - M + "px";
      canvas.setAttribute("aria-hidden", "true");
      img.parentNode.appendChild(canvas);
      var g = canvas.getContext("2d");
      g.scale(dpr, dpr);
      img.style.opacity = 0;

      var t0 = performance.now();
      var frame = function (now) {
        var t = (now - t0) / 1000;
        g.clearRect(0, 0, W + 2 * M, H + 2 * M);
        dots.map(function (d) {
          var cloud = ease((t - d.delay) / 1.4);
          var helix = ease((t - 1.6 - d.delay) / 1.8);
          var home = ease((t - 6.6 - d.delay) / 2.2);

          var x = d.x + cloud * d.r * Math.cos(d.a + t * 0.9);
          var y = d.y + cloud * d.r * Math.sin(d.a + t * 0.9);

          var v = d.rung === null ? d.u : d.ur;
          var phase = v * TURNS * 2 * Math.PI + t * 1.2;
          var side, depth;
          if (d.rung === null) {
            side = Math.cos(phase + d.strand);
            depth = Math.sin(phase + d.strand);
          } else {
            side = (1 - d.rung) * Math.cos(phase) + d.rung * Math.cos(phase + GROOVE);
            depth = (1 - d.rung) * Math.sin(phase) + d.rung * Math.sin(phase + GROOVE);
          }
          var thick = d.rung === null ? 1.3 : 0.4;
          var hx = W / 2 + R * side + d.jx * thick, hy = v * LEN - 40 + d.jy * thick;

          x += (hx - x) * helix;
          y += (hy - y) * helix;
          x += (d.x - x) * home;
          y += (d.y - y) * home;

          // dots at the back of the helix are smaller and fainter
          var shape = helix * (1 - home);
          var near = 1 + shape * depth * 0.45;
          if (d.rung !== null) near *= 1 - shape * 0.3;
          return { d: d, x: x, y: y, z: shape * depth, near: near };
        }).sort(function (p, q) {
          // Back half first, so the front strand covers it. Within each half the order
          // stays fixed: sorting by exact depth makes overlapping dots swap and flicker.
          return (p.z >= 0) - (q.z >= 0);
        }).forEach(function (p) {
          g.globalAlpha = Math.min(1, 0.25 + 0.75 * p.near);
          g.drawImage(sheet, p.d.x, p.d.y, D, D, M + p.x, M + p.y, D * p.near * 1.1, D * p.near * 1.1);
        });
        // cross-fade back to the sharp photo
        var fade = ease((t - 9.2) / 0.8);
        canvas.style.opacity = 1 - fade;
        img.style.opacity = fade;
        if (t < 10) return requestAnimationFrame(frame);
        canvas.remove();
        img.style.opacity = "";
        running = false;
      };
      requestAnimationFrame(frame);
    };

    document.addEventListener("pointermove", function (e) {
      if (running) return;
      var r = img.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      var dist = Math.hypot(dx, dy);
      if (dist < r.width * 0.3 || dist > r.width * 1.1) { last = null; wound = 0; return; }
      var angle = Math.atan2(dy, dx), now = performance.now();
      if (last !== null && now - lastT < 500) {
        var step = angle - last;
        if (step > Math.PI) step -= 2 * Math.PI;
        if (step < -Math.PI) step += 2 * Math.PI;
        wound += step;
      } else {
        wound = 0;
      }
      last = angle; lastT = now;
      if (Math.abs(wound) >= 6 * Math.PI) { wound = 0; last = null; play(); }
    });
  })();

  // Melting point: the letters drip on hover
  var link = document.querySelector('.p-title a[href*="2024GL109751"]');
  if (link && link.textContent.indexOf("Melting Point") !== -1) (function () {
    var full = link.textContent;
    var parts = full.split("Melting Point");
    var melt = el("span", "egg-melt");
    melt.setAttribute("aria-hidden", "true");
    var i = 0;
    "Melting Point".split(" ").forEach(function (word, n) {
      if (n) melt.appendChild(document.createTextNode(" "));
      var w = el("span", "egg-word");
      word.split("").forEach(function (c) {
        var s = el("span", "egg-drop", c);
        s.style.setProperty("--drip", (2 + (i++ * 5) % 7) + "px");
        w.appendChild(s);
      });
      melt.appendChild(w);
    });
    link.setAttribute("aria-label", full);
    link.textContent = parts[0];
    link.append(melt, parts[1]);
  })();
})();
