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

    // Pull the bead: Marko-Siggia worm-like chain, P = 50 nm, kT = 4.11 pN nm
    var tether = el("span", "egg-tether");
    var line = el("span", "egg-line");
    var handle = el("button", "egg-bead");
    handle.type = "button";
    handle.setAttribute("aria-label", "Pull the bead (drag, or use the arrow keys)");
    var readout = el("span", "egg-readout");
    readout.setAttribute("aria-live", "polite");
    tether.append(line, handle, readout);
    footer.parentNode.appendChild(tether);

    var REST = 24, MAX = 180, pos = REST, start = null, lost = false;
    var force = function (z) { return (4.11 / 50) * (1 / (4 * (1 - z) * (1 - z)) - 0.25 + z); };
    var draw = function () {
      line.style.width = pos + "px";
      handle.style.left = pos + "px";
    };
    var reset = function () {
      lost = false; pos = REST; start = null;
      tether.classList.remove("lost");
      readout.textContent = "";
      draw();
    };
    var pull = function (p) {
      if (lost) return;
      pos = Math.min(MAX, Math.max(REST, p));
      var z = Math.min((pos - REST) / (MAX - REST), 0.999);
      var f = force(z);
      draw();
      if (f > 65) {
        lost = true;
        tether.classList.add("lost");
        readout.textContent = "Tether lost.";
        setTimeout(reset, 2000);
      } else {
        readout.textContent = f.toFixed(f < 1 ? 2 : 1) + " pN";
      }
    };
    handle.addEventListener("pointerdown", function (e) {
      if (lost) return;
      start = e.clientX - pos;
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener("pointermove", function (e) {
      if (start !== null) pull(e.clientX - start);
    });
    var release = function () { if (start !== null && !lost) reset(); };
    handle.addEventListener("pointerup", release);
    handle.addEventListener("pointercancel", release);
    handle.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") pull(pos + 6);
      else if (e.key === "ArrowLeft") pull(pos - 6);
      else return;
      e.preventDefault();
    });
    handle.addEventListener("blur", function () { if (!lost) reset(); });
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
