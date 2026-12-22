(function () {
  "use strict";

  var stage = document.getElementById("stage");
  var ctx = stage.getContext("2d");
  var mascot = document.getElementById("mascot");
  var speech = document.getElementById("speech");
  var speechText = document.getElementById("speech-text");
  var speechClose = document.getElementById("speech-close");
  var speechNext = document.getElementById("speech-next");
  var soundBtn = document.getElementById("sound");
  var plainBtn = document.getElementById("plain");
  var followBtn = document.getElementById("follow");
  var followLink = document.getElementById("follow-link");
  var tourBar = document.getElementById("tour-bar");
  var tourStatus = document.getElementById("tour-status");
  var tourPause = document.getElementById("tour-pause");
  var tourStop = document.getElementById("tour-stop");
  var tourLive = document.getElementById("tour-live");
  var perches = Array.prototype.slice.call(document.querySelectorAll(".perch"));
  var stops = Array.prototype.slice.call(document.querySelectorAll(".stop"));
  var projects = Array.prototype.slice.call(document.querySelectorAll(".project-wrap"));
  var studyLine = document.getElementById("study-line");
  var stitchPull = document.getElementById("stitch-pull");
  var mainEl = document.getElementById("main");
  var mascotShield = document.createElement("div");
  mascotShield.className = "mascot-shield";
  mascotShield.setAttribute("aria-hidden", "true");
  mainEl.appendChild(mascotShield);

  function pageScroller() {
    if (!plain && window.innerWidth <= 900) return mainEl;
    return null;
  }

  function scrollPos() {
    var root = pageScroller();
    return root ? root.scrollTop : window.scrollY;
  }

  function scrollMax() {
    var root = pageScroller();
    if (root) return Math.max(0, root.scrollHeight - root.clientHeight);
    return Math.max(0, (document.documentElement.scrollHeight || 0) - viewH);
  }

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
  var tourState = "idle";
  var tourOn = false;
  var tourPaused = false;
  var tourIndex = 0;
  var tourTimer = 0;
  var tourWaitStarted = 0;
  var tourWaitLeft = 0;
  var ignoreScrollUntil = 0;
  var ignoreTabScrollUntil = 0;
  var tourPlayer = null;
  var beepPlayer = null;
  var lastLandedProject = "";
  var browseProject = -1;
  var tourAdvanceTimer = 0;
  var tourClipPending = false;
  var tourClipStarted = false;
  var tourPausedFrom = "play";
  var tourUserScrolled = false;
  var tourGen = 0;
  var lastFollowControl = followBtn;

  function setTourState(next) {
    tourState = next;
    tourOn = next !== "idle";
    tourPaused = next === "paused";
  }

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function canPlayOgg() {
    var probe = document.createElement("audio");
    return !!(probe.canPlayType && probe.canPlayType("audio/ogg; codecs=vorbis"));
  }

  function audioPath(oggPath) {
    if (!oggPath) return "";
    if (canPlayOgg()) return oggPath;
    return oggPath.replace(/\.ogg$/i, ".mp3");
  }

  function mediaKind(src) {
    if (!src) return "";
    if (/^https?:\/\//i.test(src)) return "demo";
    if (/\.(mp4|webm|ogv)(\?|$)/i.test(src)) return "video";
    if (/\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(src)) return "image";
    return "";
  }

  function fillMedia(frame) {
    var src = (frame.getAttribute("data-media") || "").trim();
    var kind = mediaKind(src);
    var card = frame.parentElement ? frame.parentElement.querySelector(".card") : null;
    var name = (card && card.getAttribute("data-project")) || (frame.closest(".project-wrap") && frame.closest(".project-wrap").id) || "project";
    if (!kind) return;
    frame.innerHTML = "";
    if (kind === "video") {
      var video = document.createElement("video");
      video.src = src;
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.setAttribute("aria-label", name + " preview");
      frame.appendChild(video);
      return;
    }
    if (kind === "image") {
      var image = document.createElement("img");
      image.src = src;
      image.alt = name + " preview";
      frame.appendChild(image);
      return;
    }
    var box = document.createElement("div");
    box.className = "media-demo";
    var kicker = document.createElement("p");
    kicker.className = "media-kicker";
    kicker.textContent = "Demo";
    var link = document.createElement("a");
    link.href = src;
    link.rel = "noopener noreferrer";
    link.textContent = "Open the " + name + " demo";
    box.appendChild(kicker);
    box.appendChild(link);
    frame.appendChild(box);
  }

  function projectIndexFromStop(index) {
    var stop = stops[index];
    if (!stop) return -1;
    return projects.indexOf(stop);
  }

  function visibleProjectIndex() {
    var root = pageScroller();
    var viewTop = root ? root.getBoundingClientRect().top : 0;
    var viewHeight = root ? root.clientHeight : viewH;
    // Must sit below where scrollToEl leaves a card (header plus 28vh padding).
    var landLine = viewTop + viewHeight * 0.42;
    var current = -1;
    var n;
    for (n = 0; n < projects.length; n += 1) {
      var card = projects[n].querySelector(".card") || projects[n];
      if (card.getBoundingClientRect().top <= landLine) current = n;
    }
    return current;
  }

  function nextProjectAfterBrowse() {
    var current = visibleProjectIndex();
    if (current < 0) return projects[0] || null;
    return projects[current + 1] || null;
  }

  function nextProjectAfter(index) {
    var current = projectIndexFromStop(index);
    if (current < 0) {
      var n;
      for (n = 0; n < projects.length; n += 1) {
        if (stops.indexOf(projects[n]) > index) return projects[n];
      }
      return null;
    }
    return projects[current + 1] || null;
  }

  function linesFor(index) {
    if (tourOn && projects[tourIndex]) {
      var tourLine = projects[tourIndex].getAttribute("data-tour");
      if (tourLine) return [tourLine];
    }
    var stop = stops[index];
    if (!stop) return OPENING;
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
    var root = pageScroller();
    var base = root ? (r.top - root.getBoundingClientRect().top + root.scrollTop) : (r.top + window.scrollY);
    return {
      x: r.left + r.width * 0.5,
      y: r.top + r.height * 0.62,
      doc: base + r.height * 0.62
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
    var maxScroll = scrollMax();
    if (last) arrive = Math.min(arrive, Math.max(begin + 80, maxScroll));
    return clamp((scrollPos() - begin) / Math.max(1, arrive - begin), 0, 1);
  }

  function setTourLive(text) {
    if (tourLive && tourLive.textContent !== text) tourLive.textContent = text;
  }

  function renderSpeech() {
    if (plain || closed) {
      speech.hidden = true;
      return;
    }
    var index = traveling ? heading : stopIndex;
    var pack = tourOn ? linesFor(index) : (beatLine && !traveling ? [beatLine] : linesFor(index));
    var nextText = pack[lineIndex % pack.length];
    if (speechText.textContent !== nextText) speechText.textContent = nextText;
    if (speech.hidden) speech.hidden = false;
    browseProject = visibleProjectIndex();
    var nextStop = nextProjectAfterBrowse();
    var lastCard = projects.length ? projects[projects.length - 1].querySelector(".card") : null;
    var root = pageScroller();
    var viewTop = root ? root.getBoundingClientRect().top : 0;
    var pastLast = lastCard && lastCard.getBoundingClientRect().bottom < viewTop + 48;
    var showNext = !tourOn && !!nextStop && browseProject < projects.length - 1 && !pastLast;
    if (speechNext.hidden === showNext) speechNext.hidden = !showNext;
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
    if (!silent && nextStop && nextStop.classList.contains("project-wrap") && !tourOn) {
      if (lastLandedProject !== nextStop.id) {
        lastLandedProject = nextStop.id;
        playBeep();
      }
    }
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

  function overlapArea(box, rect) {
    var width = Math.min(box.right, rect.right) - Math.max(box.left, rect.left);
    var height = Math.min(box.bottom, rect.bottom) - Math.max(box.top, rect.top);
    if (width <= 0 || height <= 0) return 0;
    return width * height;
  }

  function placeSpeech(p) {
    if (speech.hidden) return;
    if (viewW <= 900) {
      speech.style.width = "";
      speech.style.left = "";
      speech.style.top = "";
      speech.style.maxHeight = "";
      speech.style.overflow = "";
      speech.classList.remove("tail-left");
      speech.classList.remove("tail-right");
      return;
    }
    var minTop = document.querySelector(".hud").getBoundingClientRect().bottom + 8;
    if (tourOn && tourBar && !tourBar.hidden) {
      minTop = Math.max(minTop, tourBar.getBoundingClientRect().bottom + 8);
    }
    var tourReserve = 8;
    if (tourOn && projects[tourIndex]) {
      var tourProject = projects[tourIndex];
      var tourCard = tourProject.querySelector(".card");
      var tourMedia = tourProject.querySelector(".media-frame");
      if (tourCard && tourMedia) {
        var cardBox = tourCard.getBoundingClientRect();
        var mediaBox = tourMedia.getBoundingClientRect();
        var flipped = tourProject.classList.contains("is-flip");
        var gapLeft = flipped ? mediaBox.right : cardBox.right;
        var gapRight = flipped ? cardBox.left : mediaBox.left;
        var gap = gapRight - gapLeft;
        if (gap >= 132) {
          speech.style.width = Math.round(Math.max(120, Math.min(gap - 12, 280))) + "px";
          speech.style.maxHeight = Math.max(96, viewH - minTop - tourReserve) + "px";
          speech.style.overflow = "auto";
          var tourW = speech.offsetWidth || 160;
          var tourH = speech.offsetHeight || 110;
          var tourMaxTop = Math.max(minTop, viewH - tourH - tourReserve);
          var tourTop = clamp(Math.max(minTop, Math.min(cardBox.top, mediaBox.top)), minTop, tourMaxTop);
          var tourLeft = clamp(gapLeft + (gap - tourW) / 2, 8, Math.max(8, viewW - tourW - 8));
          speech.style.left = Math.round(tourLeft) + "px";
          speech.style.top = Math.round(tourTop) + "px";
          speech.classList.remove("tail-left");
          speech.classList.remove("tail-right");
          return;
        }
      }
    }
    speech.style.maxHeight = "";
    speech.style.overflow = "";
    speech.style.width = tourOn ? "22rem" : "16rem";
    var bubbleW = speech.offsetWidth || 240;
    var bubbleH = speech.offsetHeight || 110;
    var blocks = Array.prototype.slice.call(document.querySelectorAll(".copy, .card, .media-frame")).map(function (el) {
      return el.getBoundingClientRect();
    });
    blocks.push({
      left: p.x - 40,
      top: p.y - 48,
      right: p.x + 40,
      bottom: p.y + 36,
      width: 80,
      height: 84
    });
    var maxTop = Math.max(minTop, viewH - bubbleH - tourReserve);
    var spots = [
      { left: 8, top: minTop },
      { left: viewW - bubbleW - 8, top: minTop },
      { left: (viewW - bubbleW) / 2, top: minTop },
      { left: p.x + 56, top: minTop },
      { left: p.x - bubbleW - 56, top: minTop },
      { left: p.x + 56, top: p.y - bubbleH - 12 },
      { left: p.x - bubbleW - 56, top: p.y - bubbleH - 12 },
      { left: p.x + 56, top: p.y + 64 },
      { left: p.x - bubbleW - 56, top: p.y + 64 },
      { left: 8, top: maxTop },
      { left: viewW - bubbleW - 8, top: maxTop }
    ];
    var chosen = spots[0];
    var best = Infinity;
    var n;
    for (n = 0; n < spots.length; n += 1) {
      var left = clamp(spots[n].left, 8, Math.max(8, viewW - bubbleW - 8));
      var top = clamp(spots[n].top, minTop, maxTop);
      var box = { left: left, top: top, right: left + bubbleW, bottom: top + bubbleH };
      var area = 0;
      var b;
      for (b = 0; b < blocks.length; b += 1) {
        var rect = blocks[b];
        if (rect.width <= 0 || rect.bottom < 0 || rect.top > viewH) continue;
        area += overlapArea(box, rect);
      }
      if (area < best) {
        best = area;
        chosen = { left: left, top: top, tail: left + bubbleW * 0.5 < p.x ? "right" : "left" };
        if (area === 0) break;
      }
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
      var sy = (item.y * viewH - scrollPos() * item.p) % viewH;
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
        t = points[s + 1].doc < scrollPos() + viewH * 0.62 ? 1 : 0;
      } else if (!locked) {
        t = segmentProgress(points[s], points[s + 1], last);
      }
      if (viewW > 900) drawSilk(points[s], points[s + 1], t, sagAmt);
      else drawSilk({ x: 12, y: points[s].y }, { x: 12, y: points[s + 1].y }, t, 0);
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
        if (points[s].doc < scrollPos() + viewH * 0.62) arrived = s;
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

    var atEnd = scrollPos() >= scrollMax() - 2;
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

    clampRideToGap(ride);
    if (tourOn && viewW > 900) {
      placeSpeech(ride);
      if (!speech.hidden) {
        var bubble = speech.getBoundingClientRect();
        if (ride.y < bubble.bottom + 42) ride.y = Math.min(viewH - 48, bubble.bottom + 42);
        clampRideToGap(ride);
      }
    }
    drawCreature(ride.x, ride.y, reduce ? 1 : clock / 320, moving, mood);
    setStop(arrived, false);
    renderSpeech();

    var hit = 128;
    mascot.style.transform = "translate(" + Math.round(ride.x - hit / 2) + "px," + Math.round(ride.y - hit / 2 - 10) + "px)";
    syncMascotHit();
    syncStitch();
    placeSpeech(ride);
  }

  function clampRideToGap(ride) {
    if (viewW <= 900 || !ride) return;
    var best = null;
    var bestDist = Infinity;
    var n;
    for (n = 0; n < projects.length; n += 1) {
      var perch = projects[n].querySelector(".perch");
      if (!perch) continue;
      var rect = perch.getBoundingClientRect();
      var dist = Math.abs(rect.top + rect.height * 0.5 - ride.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = projects[n];
      }
    }
    if (!best || bestDist > 220) return;
    var card = best.querySelector(".card").getBoundingClientRect();
    var media = best.querySelector(".media-frame").getBoundingClientRect();
    var left = best.classList.contains("is-flip") ? media.right : card.right;
    var right = best.classList.contains("is-flip") ? card.left : media.left;
    if (right - left < 56) return;
    ride.x = clamp(ride.x, left + 46, right - 46);
  }

  // On small screens the button sits outside the scroller, so a stand-in inside
  // main takes the touches: a tap reaches the creature, never what is under it,
  // and a swipe that starts there still scrolls.
  function placeShield(root) {
    var box = mascot.getBoundingClientRect();
    var view = root.getBoundingClientRect();
    var left = Math.max(box.left, view.left);
    var top = Math.max(box.top, view.top);
    var width = Math.min(box.right, view.right) - left;
    var height = Math.min(box.bottom, view.bottom) - top;
    var shown = width > 0 && height > 0;
    mascotShield.style.left = (shown ? left - view.left + root.scrollLeft : 0) + "px";
    mascotShield.style.top = (shown ? top - view.top + root.scrollTop : 0) + "px";
    mascotShield.style.width = (shown ? width : 0) + "px";
    mascotShield.style.height = (shown ? height : 0) + "px";
  }

  function syncMascotHit() {
    if (!mascot) return;
    var root = pageScroller();
    if (root) {
      mascot.style.pointerEvents = "none";
      placeShield(root);
      return;
    }
    var box = mascot.getBoundingClientRect();
    var blocked = Array.prototype.some.call(document.querySelectorAll("a, button, input, label, summary"), function (el) {
      if (el === mascot || el.closest("#speech") || el.closest(".tour-bar") || el.closest(".hud")) return false;
      var rect = el.getBoundingClientRect();
      return rect.width > 0 && overlapArea(box, rect) > 0;
    });
    mascot.style.pointerEvents = blocked ? "none" : "auto";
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

  function playBeep() {
    if (!soundOn) return;
    if (!beepPlayer) {
      beepPlayer = new Audio(audioPath("audio/beep.ogg"));
      beepPlayer.preload = "auto";
    }
    try {
      beepPlayer.pause();
      beepPlayer.currentTime = 0;
      var play = beepPlayer.play();
      if (play && play.catch) play.catch(function () {});
    } catch (err) {}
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

  function stopTourAudio() {
    if (!tourPlayer) return;
    tourPlayer.onended = null;
    tourPlayer.pause();
    tourPlayer.removeAttribute("src");
    tourPlayer.load();
  }

  function readingMs(text) {
    var words = String(text || "").trim().split(/\s+/).filter(Boolean).length;
    return Math.max(4500, Math.round(words * 380));
  }

  function clearTourTimer() {
    if (tourTimer) {
      window.clearTimeout(tourTimer);
      tourTimer = 0;
    }
  }

  function clearTourAdvance() {
    if (tourAdvanceTimer) {
      window.clearTimeout(tourAdvanceTimer);
      tourAdvanceTimer = 0;
    }
  }

  function unlockTourAudio() {
    if (!tourPlayer) tourPlayer = new Audio();
    tourPlayer.onended = null;
    try {
      tourPlayer.muted = true;
      if (!tourPlayer.getAttribute("src")) {
        tourPlayer.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
      }
      var primed = tourPlayer.play();
      if (primed && primed.then) {
        primed.then(function () {
          if ((tourPlayer.src || "").indexOf("data:audio/wav") !== -1) tourPlayer.pause();
          tourPlayer.muted = false;
        }).catch(function () {
          tourPlayer.muted = false;
        });
      } else {
        tourPlayer.muted = false;
      }
    } catch (err) {
      tourPlayer.muted = false;
    }
  }

  function scrollToEl(el) {
    if (!el) return;
    ignoreScrollUntil = performance.now() + (reduce ? 120 : 1600);
    var root = pageScroller();
    if (root) {
      var top = el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - 8;
      root.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
      return;
    }
    var hud = document.querySelector(".hud");
    var offset = hud ? hud.getBoundingClientRect().height + 6 : 8;
    if (tourOn && tourBar && !tourBar.hidden) {
      offset += tourBar.getBoundingClientRect().height + 4;
    }
    var top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
  }

  function updateTourUi() {
    if (!tourBar) return;
    tourBar.hidden = !tourOn;
    document.body.classList.toggle("is-tour", tourOn);
    if (!tourOn) return;
    var project = projects[tourIndex];
    var card = project ? project.querySelector(".card") : null;
    var label = (card && card.getAttribute("data-project")) || (project && project.id) || "project";
    tourStatus.textContent = tourPaused ? "Paused at " + label : "Following the thread: " + label;
    tourPause.textContent = tourPaused ? "Resume" : "Pause";
    tourPause.setAttribute("aria-pressed", tourPaused ? "true" : "false");
  }

  function finishTourWait() {
    if (!tourOn || tourPaused) return;
    if (tourIndex >= projects.length - 1) {
      stopTour();
      setTourLive("The project tour is finished.");
      return;
    }
    goTour(tourIndex + 1);
  }

  function armTourWait(ms) {
    clearTourTimer();
    tourWaitLeft = ms;
    tourWaitStarted = performance.now();
    tourTimer = window.setTimeout(finishTourWait, ms);
  }

  function playTourClip(project) {
    clearTourTimer();
    stopTourAudio();
    var text = project.getAttribute("data-tour") || project.getAttribute("data-land") || "";
    closed = false;
    lineIndex = 0;
    beatLine = "";
    tourClipPending = false;
    tourClipStarted = true;
    setTourState("play");
    renderSpeech();
    if (soundOn && project.getAttribute("data-audio")) {
      if (!tourPlayer) tourPlayer = new Audio();
      tourPlayer.muted = false;
      tourPlayer.src = audioPath(project.getAttribute("data-audio"));
      var gen = tourGen;
      tourPlayer.onended = function () {
        if (gen !== tourGen) return;
        if (tourState === "play") finishTourWait();
      };
      var play = tourPlayer.play();
      if (play && play.catch) {
        play.catch(function () {
          armTourWait(readingMs(text));
        });
      }
      return;
    }
    armTourWait(readingMs(text));
  }

  function goTour(index) {
    if (!tourOn) return;
    tourIndex = clamp(index, 0, projects.length - 1);
    var project = projects[tourIndex];
    tourClipPending = true;
    tourClipStarted = false;
    tourUserScrolled = false;
    setTourState("travel");
    updateTourUi();
    renderSpeech();
    scrollToEl(project);
    clearTourAdvance();
    tourAdvanceTimer = window.setTimeout(function () {
      tourAdvanceTimer = 0;
      if (!tourOn || tourPaused) return;
      playTourClip(project);
    }, reduce ? 40 : 700);
  }

  function pauseTour(fromUser) {
    if (tourState !== "travel" && tourState !== "play") return;
    tourPausedFrom = tourState;
    setTourState("paused");
    if (tourWaitStarted) {
      tourWaitLeft = Math.max(0, tourWaitLeft - (performance.now() - tourWaitStarted));
    }
    clearTourTimer();
    clearTourAdvance();
    if (tourPlayer && !tourPlayer.paused) tourPlayer.pause();
    updateTourUi();
    if (fromUser) setTourLive("Tour paused because the page was scrolled.");
    else setTourLive("Tour paused.");
  }

  function clipIsTourAudio() {
    if (!tourPlayer || !tourPlayer.src) return false;
    return tourPlayer.src.indexOf("data:audio/wav") === -1;
  }

  function resumeTour() {
    if (tourState !== "paused") return;
    setTourState(tourPausedFrom === "travel" ? "travel" : "play");
    updateTourUi();
    setTourLive("Tour resumed.");
    var project = projects[tourIndex];
    if (!tourClipStarted || tourClipPending || tourPausedFrom === "travel") {
      playTourClip(project);
      return;
    }
    if (soundOn) {
      if (clipIsTourAudio() && !tourPlayer.ended) {
        tourPlayer.muted = false;
        var play = tourPlayer.play();
        if (play && play.catch) play.catch(function () { armTourWait(tourWaitLeft || readingMs(project.getAttribute("data-tour"))); });
        return;
      }
      playTourClip(project);
      return;
    }
    armTourWait(tourWaitLeft || readingMs(project.getAttribute("data-tour")));
  }

  function restoreTourProject(project) {
    if (!project) return;
    ignoreScrollUntil = performance.now() + 500;
    window.requestAnimationFrame(function () {
      scrollToEl(project);
    });
  }

  // Stopping changes section spacing, so hold the block the reader is looking
  // at in place instead of keeping the raw scroll offset.
  function captureView() {
    var root = pageScroller();
    var rootTop = root ? root.getBoundingClientRect().top : 0;
    var viewTop = root ? rootTop : document.querySelector(".hud").getBoundingClientRect().bottom;
    var viewBottom = root ? root.getBoundingClientRect().bottom : window.innerHeight;
    var best = null;
    var bestShown = -Infinity;
    Array.prototype.forEach.call(mainEl.querySelectorAll(".copy, .card, .media-frame"), function (el) {
      var rect = el.getBoundingClientRect();
      var shown = Math.min(rect.bottom, viewBottom) - Math.max(rect.top, viewTop);
      if (shown > bestShown) {
        bestShown = shown;
        best = { el: el, offset: rect.top - rootTop };
      }
    });
    return best;
  }

  function restoreView(view) {
    if (!view) return;
    var root = pageScroller();
    var rootTop = root ? root.getBoundingClientRect().top : 0;
    var delta = view.el.getBoundingClientRect().top - rootTop - view.offset;
    (root || window).scrollBy({ top: delta, behavior: "instant" });
  }

  function startTour(fromControl) {
    if (plain) setPlain(false);
    lastFollowControl = fromControl || followBtn;
    tourGen += 1;
    setTourState("travel");
    closed = false;
    if (soundOn) unlockTourAudio();
    updateTourUi();
    goTour(0);
    if (tourPause) tourPause.focus({ preventScroll: true });
  }

  function stopTour(keepView) {
    var view = tourOn && keepView ? captureView() : null;
    var keep = tourOn && !view ? projects[tourIndex] : null;
    tourGen += 1;
    setTourState("idle");
    tourClipPending = false;
    tourClipStarted = false;
    clearTourTimer();
    clearTourAdvance();
    stopTourAudio();
    updateTourUi();
    restoreTourProject(keep);
    renderSpeech();
    restoreView(view);
  }

  function setPlain(next) {
    plain = next;
    document.body.classList.toggle("plain", plain);
    plainBtn.setAttribute("aria-pressed", String(plain));
    plainBtn.textContent = plain ? "Pixel view" : "Plain reading";
    if (plain) {
      stopTour();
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

  function onUserScrollIntent(fromScrollEvent) {
    if (!tourOn) return;
    if (fromScrollEvent && performance.now() < ignoreScrollUntil) return;
    tourUserScrolled = true;
    pauseTour(true);
  }

  soundBtn.addEventListener("click", function () {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "Sound on" : "Sound off";
    if (soundOn) {
      unlockTourAudio();
      playBeep();
      if (tourState === "play" || tourState === "travel") playTourClip(projects[tourIndex]);
    } else {
      stopTourAudio();
      if (tourOn && !tourPaused) armTourWait(readingMs(projects[tourIndex].getAttribute("data-tour")));
    }
  });

  plainBtn.addEventListener("click", function () {
    setPlain(!plain);
  });

  if (followBtn) {
    followBtn.addEventListener("click", function () {
      startTour(followBtn);
    });
  }

  if (followLink) {
    followLink.addEventListener("click", function (event) {
      event.preventDefault();
      startTour(followLink);
    });
  }

  function onMascotTap() {
    var pack = linesFor(stopIndex);
    if (closed) {
      closed = false;
      lineIndex = 0;
    } else if (pack.length > 1) {
      lineIndex += 1;
    }
    renderSpeech();
    ding();
  }

  mascot.addEventListener("click", onMascotTap);
  // A finger is answered on touchend, which also cancels the click. A click is
  // hit-tested again, and the swaying creature may have left something there.
  var shieldTouch = null;
  mascotShield.addEventListener("touchstart", function (event) {
    var touch = event.changedTouches[0];
    shieldTouch = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  mascotShield.addEventListener("touchend", function (event) {
    var start = shieldTouch;
    shieldTouch = null;
    if (!start || !event.cancelable) return;
    event.preventDefault();
    var touch = event.changedTouches[0];
    if (Math.abs(touch.clientX - start.x) <= 15 && Math.abs(touch.clientY - start.y) <= 15) onMascotTap();
  });
  // A mouse on a narrow window.
  mascotShield.addEventListener("click", onMascotTap);

  // The speech bubble and tour bar resize main without a scroll, and reduced
  // motion has no frame loop to move the stand-in back under the creature.
  if (window.ResizeObserver) {
    new window.ResizeObserver(function () {
      if (!plain) syncMascotHit();
    }).observe(mainEl);
  }

  mascot.addEventListener("pointerenter", function () { near = true; });
  mascot.addEventListener("pointerleave", function () { near = false; });

  speechClose.addEventListener("click", function () {
    closed = true;
    speech.hidden = true;
  });

  speechNext.addEventListener("click", function () {
    var next = nextProjectAfterBrowse();
    if (!next) return;
    closed = false;
    scrollToEl(next);
  });

  tourPause.addEventListener("click", function () {
    if (tourPaused) resumeTour();
    else pauseTour(false);
  });

  tourStop.addEventListener("click", function () {
    stopTour(tourUserScrolled);
    setTourLive("Tour stopped.");
    if (lastFollowControl && lastFollowControl.focus) lastFollowControl.focus({ preventScroll: true });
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
      if (section && stops[stopIndex] === section && !traveling && !tourOn) {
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

  Array.prototype.forEach.call(document.querySelectorAll(".media-frame"), fillMedia);

  window.addEventListener("pointermove", function (event) {
    pointerX = event.clientX / Math.max(1, viewW);
    pointerY = event.clientY / Math.max(1, viewH);
  }, { passive: true });

  window.addEventListener("resize", function () {
    resize();
    if (!plain) draw(performance.now());
  });

  function onPageScroll() {
    if (reduce && !plain) draw(0);
    if (performance.now() < ignoreTabScrollUntil) return;
    onUserScrollIntent(true);
  }

  window.addEventListener("scroll", onPageScroll, { passive: true });

  if (mainEl) {
    mainEl.addEventListener("scroll", onPageScroll, { passive: true });
  }

  function eventInSpeech(event) {
    var node = event.target;
    return !!(node && node.closest && node.closest("#speech"));
  }

  window.addEventListener("wheel", function (event) {
    onUserScrollIntent(false);
  }, { passive: true });
  window.addEventListener("touchmove", function (event) {
    if (eventInSpeech(event)) return;
    onUserScrollIntent(false);
  }, { passive: true });
  window.addEventListener("keydown", function (event) {
    if (event.key === "Tab") {
      ignoreTabScrollUntil = performance.now() + 400;
      return;
    }
    var target = event.target;
    var tag = target && target.tagName;
    var interactive = tag === "BUTTON" || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "A" || (target && target.isContentEditable);
    if (interactive && (event.key === " " || event.key === "Enter")) return;
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].indexOf(event.key) !== -1) {
      onUserScrollIntent(false);
    }
  });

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
