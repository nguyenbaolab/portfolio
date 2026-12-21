(function () {
  "use strict";

  var stage = document.getElementById("stage");
  var ctx = stage.getContext("2d");
  var mascot = document.getElementById("mascot");
  var speech = document.getElementById("speech");
  var speechText = document.getElementById("speech-text");
  var speechClose = document.getElementById("speech-close");
  var soundBtn = document.getElementById("sound");
  var plainBtn = document.getElementById("plain");
  var perches = Array.prototype.slice.call(document.querySelectorAll(".perch"));
  var stops = Array.prototype.slice.call(document.querySelectorAll(".stop"));
  var studyLine = document.getElementById("study-line");
  var stitchPull = document.getElementById("stitch-pull");

  var OPENING = [
    "Scroll. I will take the thread through the projects.",
    "Bao builds applications and AI agent systems in Finland.",
    "Small tools, scoped to a real problem. Self-taught, graduated from LAB University of Applied Sciences."
  ];

  var BODY = [
    ".....556655.....",
    "...5566666655...",
    "..556644446655..",
    ".55664444446655.",
    ".56641oOOOo1465.",
    "55644oOOOOOo4655",
    ".56641oOOOo1465.",
    ".5566444444665..",
    "..5566m666655...",
    "...555555555...."
  ];

  var COLORS = {
    "5": "#4a5348",
    "6": "#808a76",
    "4": "#d5d0c2",
    "1": "#262c24",
    "m": "#6e8f62",
    "o": "#b85f24"
  };

  var STARS = [];
  var i;
  for (i = 0; i < 28; i += 1) {
    STARS.push({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      s: i % 9 === 0 ? 2 : 1,
      a: 0.1 + (i % 5) * 0.05,
      p: 0.02 + (i % 3) * 0.025
    });
  }

  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduce = reduceQuery.matches;
  var plain = false;
  var soundOn = false;
  var audioCtx = null;
  var stopIndex = 0;
  var lineIndex = 0;
  var closed = false;
  var traveling = false;
  var heading = 0;
  var beatLine = "";
  var hopUntil = 0;
  var surpriseUntil = 0;
  var seenSurprise = false;
  var stitchTouched = false;
  var SAG = [78, 46, 92, 38, 64, 30, 24, 18];
  var near = false;
  var pointerX = 0.5;
  var pointerY = 0.5;
  var viewW = 1;
  var viewH = 1;
  var sizedW = 0;
  var sizedH = 0;
  var sizedDpr = 0;
  var raf = 0;

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function linesFor(index) {
    var stop = stops[index];
    if (stop && stop.id === "awards") {
      var openSlip = document.querySelector("#awards .slip:not(.is-folded)");
      if (openSlip && openSlip.getAttribute("data-line")) return [openSlip.getAttribute("data-line")];
    }
    if (!stop || (index <= 0 && !traveling)) return OPENING;
    if (traveling) {
      var travel = stop.getAttribute("data-travel");
      if (travel) return [travel];
    }
    if (index <= 0) return OPENING;
    var land = stop.getAttribute("data-land") || stop.getAttribute("data-line");
    return land ? [land] : OPENING;
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = stage.clientWidth || window.innerWidth;
    var h = stage.clientHeight || window.innerHeight;
    viewW = w;
    viewH = h;
    if (w === sizedW && h === sizedH && dpr === sizedDpr) return;
    sizedW = w;
    sizedH = h;
    sizedDpr = dpr;
    stage.width = Math.max(1, Math.round(w * dpr));
    stage.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function anchor(el) {
    var r = el.getBoundingClientRect();
    return {
      x: r.left + r.width * 0.5,
      y: r.top + r.height * 0.62,
      doc: r.top + window.scrollY + r.height * 0.62
    };
  }

  function silkPoint(u, a, b, sagAmt) {
    var sag = reduce ? 0 : Math.sin(u * Math.PI) * (sagAmt || 64);
    return {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u + sag
    };
  }

  function segmentProgress(a, b, last) {
    var begin = a.doc - viewH * 0.28;
    var arrive = Math.max(begin + 160, b.doc - viewH * 0.46);
    var maxScroll = Math.max(0, (document.documentElement.scrollHeight || 0) - viewH);
    if (last) arrive = Math.min(arrive, Math.max(begin + 80, maxScroll));
    return clamp((window.scrollY - begin) / Math.max(1, arrive - begin), 0, 1);
  }

  function renderSpeech() {
    if (plain || closed) {
      speech.hidden = true;
      return;
    }
    var index = traveling ? heading : stopIndex;
    var pack = beatLine && !traveling ? [beatLine] : linesFor(index);
    var nextText = pack[lineIndex % pack.length];
    if (speechText.textContent !== nextText) speechText.textContent = nextText;
    if (speech.hidden) speech.hidden = false;
    var farewell = !traveling && stops[stopIndex] && stops[stopIndex].id === "contact";
    if (document.body.classList.contains("is-farewell") !== farewell) {
      document.body.classList.toggle("is-farewell", farewell);
    }
  }

  function setNotesOpen(open) {
    Array.prototype.forEach.call(document.querySelectorAll("#awards .slip"), function (slip) {
      slip.classList.toggle("is-folded", !open);
      var button = slip.querySelector(".slip-toggle");
      if (button) button.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function setStop(next, silent) {
    if (next === stopIndex) return;
    var previous = stops[stopIndex];
    stopIndex = next;
    lineIndex = 0;
    beatLine = "";
    closed = false;
    var nextStop = stops[stopIndex];
    if (nextStop && nextStop.id === "muisti" && previous && previous.id !== "muisti" && !seenSurprise) {
      seenSurprise = true;
      surpriseUntil = performance.now() + 1500;
    }
    renderSpeech();
    if (!silent) ding();
  }

  function stamp(left, top, sx, sy, color, pix) {
    ctx.fillStyle = color;
    ctx.fillRect(left + Math.round(sx) * pix, top + Math.round(sy) * pix, pix, pix);
  }

  function drawLedge(x, y, wide) {
    var half = wide ? 78 : 48;
    var deep = wide ? 70 : 56;
    ctx.fillStyle = "#3c463a";
    ctx.fillRect(Math.round(x - half), Math.round(y + 34), half * 2, 6);
    ctx.fillStyle = "#262e26";
    ctx.fillRect(Math.round(x - half - 8), Math.round(y + 40), half * 2 + 16, wide ? 8 : 6);
    ctx.fillStyle = "#6e8f62";
    ctx.fillRect(Math.round(x - 24), Math.round(y + 34), 6, 6);
    ctx.fillRect(Math.round(x + 18), Math.round(y + 34), 6, 6);
    if (wide) ctx.fillRect(Math.round(x - deep), Math.round(y + 34), 6, 6);
  }

  function drawNest(x, y) {
    ctx.strokeStyle = "rgba(239,230,210,0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 46, 36, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + 6, y + 50, 18, 6, 0.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawCreature(cx, cy, phase, moving, mood) {
    var pix = 5;
    var cols = BODY[0].length;
    var rows = BODY.length;
    if (mood === "settle") cy += 6;
    if (mood === "hop") {
      var hopT = 1 - Math.max(0, hopUntil - performance.now()) / 640;
      cy -= Math.sin(Math.min(1, Math.max(0, hopT)) * Math.PI) * 16;
    }
    var left = Math.round(cx - (cols * pix) / 2);
    var top = Math.round(cy - (rows * pix) / 2 - 12);
    var hot = mood === "settle" || mood === "surprise" ? "#ffe1b0" : (Math.sin(phase * 0.7) > 0 ? "#ffe1b0" : "#f0b56a");
    var pulse = (near ? 0.72 : 0.42) + (reduce ? 0 : 0.16 * Math.sin(phase * 0.7));
    var glow = ctx.createRadialGradient(cx, cy - 8, 2, cx, cy - 8, 52);
    glow.addColorStop(0, "rgba(224,161,90," + pulse + ")");
    glow.addColorStop(1, "rgba(224,161,90,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 54, cy - 60, 108, 108);

    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.beginPath();
    ctx.ellipse(cx, top + rows * pix + 26, 36, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    var y;
    var x;
    for (y = 0; y < rows; y += 1) {
      for (x = 0; x < cols; x += 1) {
        var ch = BODY[y].charAt(x);
        if (ch === ".") continue;
        ctx.fillStyle = ch === "O" ? hot : COLORS[ch];
        ctx.fillRect(left + x * pix, top + y * pix, pix, pix);
      }
    }

    var hips = [-6, -4, -2, 0, 2, 4, 6, -1];
    var n;
    for (n = 0; n < hips.length; n += 1) {
      var hip = hips[n];
      var dir = hip <= 0 ? -1 : 1;
      var amp = mood === "settle" || mood === "still" ? 0.08 : (moving ? (mood === "hurry" ? 1.7 : 1.15) : 0.4);
      var step = Math.sin(phase * (mood === "hurry" ? 1.8 : 1.3) + n) * amp;
      var x0 = 8 + hip;
      var x1 = x0 + dir * (1 + (n % 2)) + step;
      var x2 = x1 + dir * 1.4;
      stamp(left, top, x0, 10, "#9aa392", pix);
      stamp(left, top, x1, 13, "#7d8778", pix);
      stamp(left, top, x2, 16, "#b7c0b0", pix);
    }
  }

  function drawSilk(a, b, tip, sagAmt) {
    if (tip <= 0.012) return;
    ctx.beginPath();
    var steps = 28;
    var s;
    for (s = 0; s <= steps; s += 1) {
      var p = silkPoint((tip * s) / steps, a, b, sagAmt);
      if (s === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = "rgba(239,230,210,0.92)";
    ctx.lineWidth = 2;
    ctx.lineCap = "square";
    ctx.stroke();
  }

  function overlaps(box, rect) {
    return !(box.right < rect.left + 4 || box.left > rect.right - 4 || box.bottom < rect.top + 4 || box.top > rect.bottom - 4);
  }

  function placeSpeech(p) {
    if (speech.hidden) return;
    if (viewW <= 700) {
      var room = Math.max(136, Math.min(196, p.x - 86));
      speech.style.width = Math.round(room) + "px";
    } else {
      speech.style.width = "";
    }
    var bubbleW = speech.offsetWidth || 240;
    var bubbleH = speech.offsetHeight || 110;
    var blocks = Array.prototype.slice.call(document.querySelectorAll(".copy, .card")).map(function (el) {
      return el.getBoundingClientRect();
    });
    blocks.push({
      left: p.x - 36,
      top: p.y - 42,
      right: p.x + 38,
      bottom: p.y + 30,
      width: 74,
      height: 72
    });
    var candidates = [
      { left: p.x + 48, top: p.y - bubbleH * 0.42, tail: "left" },
      { left: p.x - bubbleW - 48, top: p.y - bubbleH * 0.42, tail: "right" },
      { left: Math.max(12, Math.min(p.x - bubbleW * 0.5, viewW - bubbleW - 12)), top: p.y + 70, tail: "left" },
      { left: 12, top: Math.max(72, viewH - bubbleH - 16), tail: "left" }
    ];
    var chosen = null;
    var n;
    var minTop = document.querySelector(".hud").getBoundingClientRect().bottom + 8;
    for (n = 0; n < candidates.length; n += 1) {
      var c = candidates[n];
      if (c.top < minTop) c.top = minTop;
      if (c.left < 8 || c.left + bubbleW > viewW - 8 || c.top + bubbleH > viewH - 8) continue;
      var box = { left: c.left, top: c.top, right: c.left + bubbleW, bottom: c.top + bubbleH };
      var hit = blocks.some(function (rect) {
        return rect.width > 0 && rect.bottom > 8 && rect.top < viewH - 8 && overlaps(box, rect);
      });
      if (!hit) {
        chosen = c;
        break;
      }
    }
    if (!chosen) {
      var roomRight = viewW - (p.x + 48 + bubbleW);
      chosen = roomRight >= 8 ? {
        left: p.x + 48,
        top: clamp(p.y - bubbleH * 0.42, minTop, viewH - bubbleH - 8),
        tail: "left"
      } : {
        left: clamp(viewW <= 700 ? 10 : p.x - bubbleW - 48, 8, Math.max(8, viewW - bubbleW - 8)),
        top: clamp(p.y + 72, minTop, viewH - bubbleH - 8),
        tail: "right"
      };
    }
    speech.style.left = Math.round(chosen.left) + "px";
    speech.style.top = Math.round(chosen.top) + "px";
    speech.classList.toggle("tail-left", chosen.tail === "left");
    speech.classList.toggle("tail-right", chosen.tail === "right");
  }

  function syncStitch() {
    if (!studyLine) return;
    if (reduce || plain || stitchTouched) {
      if (reduce || plain) {
        studyLine.style.setProperty("--stitch", "100%");
        if (stitchPull) stitchPull.value = "100";
      }
      return;
    }
    var study = document.getElementById("study");
    if (!study) return;
    var top = study.getBoundingClientRect().top;
    var amount = clamp(1 - (top - viewH * 0.15) / (viewH * 0.55), 0, 1);
    var pct = Math.round(amount * 100);
    studyLine.style.setProperty("--stitch", pct + "%");
    if (stitchPull) stitchPull.value = String(pct);
  }

  function draw(now) {
    if (plain) return;
    resize();
    var points = perches.map(anchor);
    var ride = points[0];
    var moving = false;
    var arrived = 0;
    var activeT = 1;
    var locked = false;
    var s;

    ctx.fillStyle = "#101410";
    ctx.fillRect(0, 0, viewW, viewH);
    var sky = ctx.createLinearGradient(0, 0, 0, viewH);
    sky.addColorStop(0, "#161c18");
    sky.addColorStop(1, "#0d110e");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, viewH);

    var shiftX = reduce ? 0 : (pointerX - 0.5) * 10;
    var shiftY = reduce ? 0 : (pointerY - 0.5) * 6;
    var star;
    for (star = 0; star < STARS.length; star += 1) {
      var item = STARS[star];
      var sy = (item.y * viewH - window.scrollY * item.p) % viewH;
      if (sy < 0) sy += viewH;
      ctx.fillStyle = "rgba(217,211,198," + item.a + ")";
      ctx.fillRect(Math.round(item.x * viewW + shiftX), Math.round(sy + shiftY), item.s, item.s);
    }

    for (s = 0; s < points.length; s += 1) {
      drawLedge(points[s].x, points[s].y, perches[s].classList.contains("perch-last"));
    }

    heading = 0;
    for (s = 0; s < points.length - 1; s += 1) {
      var last = s === points.length - 2;
      var t = 0;
      var sagAmt = SAG[s] || 48;
      if (reduce) {
        t = points[s + 1].doc < window.scrollY + viewH * 0.62 ? 1 : 0;
      } else if (!locked) {
        t = segmentProgress(points[s], points[s + 1], last);
      }
      drawSilk(points[s], points[s + 1], t, sagAmt);
      if (locked) continue;
      if (t < 0.995) {
        ride = silkPoint(t, points[s], points[s + 1], sagAmt);
        activeT = t;
        heading = s + 1;
        arrived = t >= 0.62 ? s + 1 : s;
        moving = !reduce && t > 0.04 && t < 0.96;
        if (moving) ride.x += Math.sin(now / 260) * Math.sin(t * Math.PI) * 12;
        locked = true;
      } else {
        ride = points[s + 1];
        activeT = 1;
        arrived = s + 1;
      }
    }

    if (reduce) {
      arrived = 0;
      for (s = 0; s < points.length; s += 1) {
        if (points[s].doc < window.scrollY + viewH * 0.62) arrived = s;
      }
      ride = points[arrived];
      moving = false;
    } else {
      var focus = 0;
      var focusDist = Infinity;
      for (s = 0; s < points.length; s += 1) {
        var dist = Math.abs(points[s].y - viewH * 0.42);
        if (dist < focusDist) {
          focusDist = dist;
          focus = s;
        }
      }
      var currentDist = Math.abs((points[stopIndex] || points[0]).y - viewH * 0.42);
      if (focus !== stopIndex && focusDist + 36 < currentDist) arrived = focus;
      else arrived = stopIndex;
    }

    var atEnd = window.scrollY >= Math.max(0, (document.documentElement.scrollHeight || 0) - viewH) - 2;
    if (!reduce && atEnd && points.length) arrived = points.length - 1;
    traveling = !reduce && moving && activeT < 0.84 && !atEnd;
    var mood = "perch";
    var clock = now || 0;
    if (clock < hopUntil) mood = "hop";
    else if (clock < surpriseUntil) mood = "surprise";
    else if (stops[arrived] && stops[arrived].id === "contact" && !moving) mood = "settle";
    else if (stops[arrived] && stops[arrived].id === "study" && !moving) mood = "still";
    else if (moving) mood = arrived % 2 === 0 ? "hurry" : "swing";

    if (clock < surpriseUntil) {
      var fall = 1 - (surpriseUntil - clock) / 1500;
      ctx.fillStyle = "#efe6d2";
      ctx.fillRect(Math.round(ride.x + 28), Math.round(ride.y - 70 + fall * 90), 2, 2);
    }
    if (mood === "settle") drawNest(ride.x, ride.y);

    drawCreature(ride.x, ride.y, reduce ? 1 : clock / 320, moving, mood);
    setStop(arrived, false);
    renderSpeech();

    var hit = 128;
    mascot.style.transform = "translate(" + Math.round(ride.x - hit / 2) + "px," + Math.round(ride.y - hit / 2 - 10) + "px)";
    syncStitch();
    placeSpeech(ride);
  }

  function frame(now) {
    draw(now);
    raf = window.requestAnimationFrame(frame);
  }

  function start() {
    if (plain) return;
    if (reduce) {
      draw(0);
      return;
    }
    if (!raf) raf = window.requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  }

  function ensureAudio() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return Promise.reject(new Error("no audio"));
    if (!audioCtx) audioCtx = new Ctx();
    return audioCtx.resume().then(function () { return audioCtx; });
  }

  function ding() {
    if (!soundOn) return;
    ensureAudio().then(function (actx) {
      var now = actx.currentTime;
      [880, 1318].forEach(function (freq, idx) {
        var osc = actx.createOscillator();
        var gain = actx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.012 + idx * 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2 + idx * 0.04);
        osc.connect(gain);
        gain.connect(actx.destination);
        osc.start(now + idx * 0.03);
        osc.stop(now + 0.26 + idx * 0.04);
      });
    }).catch(function () {});
  }

  function setPlain(next) {
    plain = next;
    document.body.classList.toggle("plain", plain);
    plainBtn.setAttribute("aria-pressed", String(plain));
    plainBtn.textContent = plain ? "Pixel view" : "Plain reading";
    if (plain) {
      stopLoop();
      speech.hidden = true;
      if (studyLine) studyLine.style.setProperty("--stitch", "100%");
      setNotesOpen(true);
    } else {
      closed = false;
      if (!reduce) setNotesOpen(false);
      renderSpeech();
      start();
    }
  }

  soundBtn.addEventListener("click", function () {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "Sound on" : "Sound off";
    if (soundOn) ding();
  });

  plainBtn.addEventListener("click", function () {
    setPlain(!plain);
  });

  mascot.addEventListener("click", function () {
    var pack = linesFor(stopIndex);
    if (closed) {
      closed = false;
      lineIndex = 0;
    } else if (pack.length > 1) {
      lineIndex += 1;
    }
    renderSpeech();
    ding();
  });

  mascot.addEventListener("pointerenter", function () { near = true; });
  mascot.addEventListener("pointerleave", function () { near = false; });

  speechClose.addEventListener("click", function () {
    closed = true;
    speech.hidden = true;
  });

  Array.prototype.forEach.call(document.querySelectorAll(".beats"), function (input) {
    var beats = (input.getAttribute("data-beats") || "").split("|");
    var card = input.closest(".card");
    var items = card ? card.querySelectorAll(".beat-list li") : [];
    var fill = card ? card.querySelector(".meter-fill") : null;
    function showBeat(index) {
      var text = beats[index] || beats[0] || "";
      input.setAttribute("aria-valuetext", text);
      var n;
      for (n = 0; n < items.length; n += 1) items[n].classList.toggle("is-on", n === index);
      if (fill) fill.style.width = (18 + index * 41) + "%";
      var section = card.closest(".stop");
      if (section && stops[stopIndex] === section && !traveling) {
        beatLine = text;
        lineIndex = 0;
        closed = false;
        renderSpeech();
      }
    }
    showBeat(0);
    input.addEventListener("input", function () {
      showBeat(Number(input.value) || 0);
    });
  });

  if (stitchPull) {
    stitchPull.addEventListener("input", function () {
      stitchTouched = true;
      if (studyLine) studyLine.style.setProperty("--stitch", stitchPull.value + "%");
      stitchPull.setAttribute("aria-valuetext", stitchPull.value === "100" ? "Full line" : "Stitch " + stitchPull.value);
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("#awards .slip-toggle"), function (button) {
    button.addEventListener("click", function () {
      if (reduce || plain) return;
      var slip = button.closest(".slip");
      var folded = !slip.classList.contains("is-folded");
      slip.classList.toggle("is-folded", folded);
      button.setAttribute("aria-expanded", folded ? "false" : "true");
      if (!folded) {
        hopUntil = performance.now() + 640;
        beatLine = "";
        lineIndex = 0;
        closed = false;
        ding();
      }
      renderSpeech();
    });
  });

  window.addEventListener("pointermove", function (event) {
    pointerX = event.clientX / Math.max(1, viewW);
    pointerY = event.clientY / Math.max(1, viewH);
  }, { passive: true });

  window.addEventListener("resize", function () {
    resize();
    if (!plain) draw(performance.now());
  });

  window.addEventListener("scroll", function () {
    if (reduce && !plain) draw(0);
  }, { passive: true });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopLoop();
    else if (!plain) start();
  });

  if (reduceQuery.addEventListener) {
    reduceQuery.addEventListener("change", function () {
      reduce = reduceQuery.matches;
      if (reduce || plain) setNotesOpen(true);
      else setNotesOpen(false);
      stopLoop();
      start();
    });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (!plain) draw(performance.now());
    }).catch(function () {});
  }

  if (!reduce) setNotesOpen(false);
  resize();
  syncStitch();
  renderSpeech();
  start();
})();
