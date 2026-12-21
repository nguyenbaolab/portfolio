(function () {
  "use strict";

  var stage = document.getElementById("stage");
  var ctx = stage.getContext("2d");
  var perchOpen = document.getElementById("perch-open");
  var perchProject = document.getElementById("perch-project");
  var mascot = document.getElementById("mascot");
  var speech = document.getElementById("speech");
  var speechText = document.getElementById("speech-text");
  var speechClose = document.getElementById("speech-close");
  var soundBtn = document.getElementById("sound");
  var plainBtn = document.getElementById("plain");
  var beats = document.getElementById("beats");
  var beatCaption = document.getElementById("beat-caption");

  var LINES = {
    opening: [
      "Scroll. I will take the thread to one project.",
      "Bao builds applications and AI agent systems in Finland.",
      "Small tools, scoped to a real problem. Self-taught, graduated from LAB University of Applied Sciences."
    ],
    project: [
      "jarvis-compass lives in Telegram. It turns a goal into dated tasks.",
      "It warns you when a day holds more than 8 hours of work.",
      "It sends a morning digest."
    ]
  };

  var BEATS = [
    "Turns a goal into dated tasks.",
    "Warns when a day holds more than 8 hours of work.",
    "Sends a morning digest."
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
  var chapter = "opening";
  var lineIndex = 0;
  var closed = false;
  var near = false;
  var pointerX = 0.5;
  var pointerY = 0.5;
  var viewW = 1;
  var viewH = 1;
  var sizedW = 0;
  var sizedH = 0;
  var sizedDpr = 0;
  var raf = 0;
  var swingT = 0;

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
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
      doc: r.top + window.scrollY
    };
  }

  function silkPoint(u, a, b) {
    var sag = reduce ? 0 : Math.sin(u * Math.PI) * 72;
    return {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u + sag
    };
  }

  function progress(a, b) {
    var begin = 18;
    var arrive = Math.max(begin + 140, b.doc - viewH * 0.46);
    return clamp((window.scrollY - begin) / Math.max(1, arrive - begin), 0, 1);
  }

  function renderSpeech() {
    if (plain || closed) {
      speech.hidden = true;
      return;
    }
    var pack = LINES[chapter];
    speechText.textContent = pack[lineIndex % pack.length];
    speech.hidden = false;
  }

  function setChapter(next, silent) {
    if (next === chapter) return;
    chapter = next;
    lineIndex = 0;
    closed = false;
    renderSpeech();
    if (!silent) ding();
  }

  function updateChapter(silent) {
    if (reduce) {
      setChapter(swingT > 0.55 ? "project" : "opening", silent);
      return;
    }
    if (chapter === "opening" && swingT > 0.92) setChapter("project", silent);
    else if (chapter === "project" && swingT < 0.72) setChapter("opening", silent);
  }

  function stamp(left, top, sx, sy, color, pix) {
    ctx.fillStyle = color;
    ctx.fillRect(left + Math.round(sx) * pix, top + Math.round(sy) * pix, pix, pix);
  }

  function drawLedge(x, y) {
    ctx.fillStyle = "#3c463a";
    ctx.fillRect(Math.round(x - 42), Math.round(y + 28), 84, 5);
    ctx.fillStyle = "#262e26";
    ctx.fillRect(Math.round(x - 50), Math.round(y + 33), 100, 5);
    ctx.fillStyle = "#6e8f62";
    ctx.fillRect(Math.round(x - 22), Math.round(y + 28), 5, 5);
    ctx.fillRect(Math.round(x + 16), Math.round(y + 28), 5, 5);
  }

  function drawCreature(cx, cy, phase, moving) {
    var pix = 4;
    var cols = BODY[0].length;
    var rows = BODY.length;
    var left = Math.round(cx - (cols * pix) / 2);
    var top = Math.round(cy - (rows * pix) / 2 - 10);
    var hot = Math.sin(phase * 0.7) > 0 ? "#ffe1b0" : "#f0b56a";
    var pulse = (near ? 0.72 : 0.42) + (reduce ? 0 : 0.16 * Math.sin(phase * 0.7));
    var glow = ctx.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, 42);
    glow.addColorStop(0, "rgba(224,161,90," + pulse + ")");
    glow.addColorStop(1, "rgba(224,161,90,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 44, cy - 50, 88, 88);

    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.beginPath();
    ctx.ellipse(cx, top + rows * pix + 22, 30, 5, 0, 0, Math.PI * 2);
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
      var step = moving ? Math.sin(phase * 1.3 + n) * 1.2 : Math.sin(n + phase * 0.35) * 0.4;
      var x0 = 8 + hip;
      var x1 = x0 + dir * (1 + (n % 2)) + step;
      var x2 = x1 + dir * 1.4;
      stamp(left, top, x0, 10, "#9aa392", pix);
      stamp(left, top, x1, 13, "#7d8778", pix);
      stamp(left, top, x2, 16, "#b7c0b0", pix);
    }
  }

  function drawSilk(a, b, tip) {
    if (tip <= 0.012) return;
    ctx.beginPath();
    var steps = 32;
    var s;
    for (s = 0; s <= steps; s += 1) {
      var p = silkPoint((tip * s) / steps, a, b);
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
    var bubbleW = speech.offsetWidth || 240;
    var bubbleH = speech.offsetHeight || 110;
    var blocks = [document.querySelector(".hero-copy"), document.querySelector(".card")].map(function (el) {
      return el.getBoundingClientRect();
    });
    var candidates = [
      { left: p.x + 28, top: p.y - bubbleH * 0.45, tail: "left" },
      { left: p.x - bubbleW - 28, top: p.y - bubbleH * 0.45, tail: "right" },
      { left: Math.max(12, Math.min(p.x - bubbleW * 0.5, viewW - bubbleW - 12)), top: p.y + 58, tail: "left" },
      { left: 12, top: Math.max(72, viewH - bubbleH - 16), tail: "left" }
    ];
    var chosen = null;
    var i;
    var minTop = document.querySelector(".hud").getBoundingClientRect().bottom + 8;
    for (i = 0; i < candidates.length; i += 1) {
      var c = candidates[i];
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
      chosen = {
        left: clamp(viewW <= 700 ? 12 : p.x - bubbleW - 20, 8, Math.max(8, viewW - bubbleW - 8)),
        top: clamp(viewW <= 700 ? p.y - bubbleH * 0.35 : p.y + 56, minTop, viewH - bubbleH - 8),
        tail: "right"
      };
    }
    speech.style.left = Math.round(chosen.left) + "px";
    speech.style.top = Math.round(chosen.top) + "px";
    speech.classList.toggle("tail-left", chosen.tail === "left");
    speech.classList.toggle("tail-right", chosen.tail === "right");
  }

  function draw(now) {
    if (plain) return;
    resize();
    var a = anchor(perchOpen);
    var b = anchor(perchProject);
    var t = reduce ? (window.scrollY > (a.doc + b.doc) * 0.5 - viewH ? 1 : 0) : progress(a, b);
    if (reduce) t = t > 0 ? 1 : 0;
    swingT = t;
    updateChapter(false);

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

    drawLedge(a.x, a.y);
    drawLedge(b.x, b.y);
    drawSilk(a, b, t);

    var ride = silkPoint(t, a, b);
    if (!reduce && t > 0.04 && t < 0.96) {
      ride.x += Math.sin(now / 260) * Math.sin(t * Math.PI) * 14;
    }
    var moving = !reduce && t > 0.04 && t < 0.96;
    drawCreature(ride.x, ride.y, reduce ? 1 : now / 320, moving);

    var hit = 108;
    mascot.style.transform = "translate(" + Math.round(ride.x - hit / 2) + "px," + Math.round(ride.y - hit / 2 - 8) + "px)";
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

  function stop() {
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
      stop();
      speech.hidden = true;
    } else {
      closed = false;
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
    lineIndex += 1;
    closed = false;
    renderSpeech();
    ding();
  });

  mascot.addEventListener("pointerenter", function () { near = true; });
  mascot.addEventListener("pointerleave", function () { near = false; });

  speechClose.addEventListener("click", function () {
    closed = true;
    speech.hidden = true;
  });

  beats.addEventListener("input", function () {
    var index = Number(beats.value) || 0;
    beatCaption.textContent = BEATS[index];
    beats.setAttribute("aria-valuetext", BEATS[index]);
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
    if (document.hidden) stop();
    else if (!plain) start();
  });

  if (reduceQuery.addEventListener) {
    reduceQuery.addEventListener("change", function () {
      reduce = reduceQuery.matches;
      stop();
      start();
    });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (!plain) draw(performance.now());
    }).catch(function () {});
  }

  resize();
  renderSpeech();
  start();
})();
