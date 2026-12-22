(function () {
  "use strict";

  var stage = document.getElementById("stage");
  var ctx = stage.getContext("2d");
  var mascot = document.getElementById("mascot");
  var speech = document.getElementById("speech");
  var speechText = document.getElementById("speech-text");
  var speechClose = document.getElementById("speech-close");
  var speechNext = document.getElementById("speech-next");
  var speechPrev = document.getElementById("speech-prev");
  var tourPrev = document.getElementById("tour-prev");
  var tourNext = document.getElementById("tour-next");
  var hud = document.querySelector(".hud");
  var stageTop = document.getElementById("stage-top");
  var topCtx = stageTop.getContext("2d");
  var awards = document.getElementById("awards");
  var slips = Array.prototype.slice.call(document.querySelectorAll("#awards .slip"));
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
  // Everything that gets introduced, in page order. Awards has one entry per note.
  var ITEMS = [];
  stops.forEach(function (section) {
    if (section !== awards) {
      ITEMS.push({ section: section, slip: null, source: section });
      return;
    }
    slips.forEach(function (slip) {
      ITEMS.push({ section: section, slip: slip, source: slip });
    });
  });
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

  var OPENING = "Scroll. I will take the thread through the projects.";

  // Said when the creature is tapped, one line per tap.
  var GREETINGS = [
    { text: "Hi! I'm Bao's little companion.", audio: "audio/greet-hello.ogg" },
    { text: "Want a tour? Follow the thread!", audio: "audio/greet-tour.ogg" }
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
  var stopIndex = 0;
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
  var navIndex = -1;
  var awardStep = 0;
  var awardWalking = false;
  var awardTimer = 0;
  var drag = null;
  var pull = { x: 0, y: 0 };
  var home = { x: 0, y: 0 };
  var spring = null;
  var dizzyUntil = 0;
  var shakeUntil = 0;
  var swallowClick = false;
  var closedPos = 0;
  var greet = null;
  var greetTurn = 0;
  var greetTimer = 0;
  var greetPlayer = null;
  var talkUntil = 0;
  var talkTimer = 0;
  // Ledge the creature has been sent to, and the swing that gets it there.
  var dock = -1;
  var dockLeft = false;
  var glide = null;
  var lastRide = null;
  var GLIDE_MS = 900;
  var SHAKE_SWING = 40;
  var SHAKE_GAP_MS = 450;
  var SHAKE_TURNS = 4;
  // Room under a bubble for the body and its raised hand.
  var BUBBLE_CLEAR = 56;
  var SPRING_MS = 700;
  var DIZZY_MS = 1800;
  var SHAKE_MS = 700;
  var SETTLE_MS = 600;
  var tourAdvanceTimer = 0;
  var tourClipPending = false;
  var tourClipStarted = false;
  var tourPausedFrom = "play";
  var tourUserScrolled = false;
  var tourBusy = false;
  var tourSettleTimer = 0;
  var tourClipDone = false;
  var tourPausedScrolled = false;
  var clipSeq = 0;
  var lastFollowControl = followBtn;
  var heldWidth = window.innerWidth;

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

  function itemIndexOf(section) {
    var n;
    for (n = 0; n < ITEMS.length; n += 1) {
      if (ITEMS[n].section === section) return n;
    }
    return 0;
  }

  function itemLabel(item) {
    if (item.slip) return item.slip.getAttribute("data-label");
    var card = item.section.querySelector(".card");
    return (card && card.getAttribute("data-project")) || item.section.getAttribute("data-label") || item.section.id;
  }

  // Card and media for a project, the copy block everywhere else.
  function contentRect(section) {
    var card = section.querySelector(".card");
    if (!card) return (section.querySelector(".copy") || section).getBoundingClientRect();
    var a = card.getBoundingClientRect();
    var media = section.querySelector(".media-frame");
    var b = media ? media.getBoundingClientRect() : a;
    return { top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom) };
  }

  function shownRatio(section) {
    var root = pageScroller();
    var top = hud.getBoundingClientRect().bottom;
    var bottom = viewH;
    if (root) {
      var box = root.getBoundingClientRect();
      top = box.top;
      bottom = box.bottom;
    } else if (tourOn && !tourBar.hidden) {
      top = Math.max(top, tourBar.getBoundingClientRect().bottom);
    }
    var rect = contentRect(section);
    var full = Math.min(rect.bottom - rect.top, bottom - top);
    if (full <= 0) return 0;
    return Math.max(0, Math.min(rect.bottom, bottom) - Math.max(rect.top, top)) / full;
  }

  function atLastSection() {
    return scrollPos() >= scrollMax() - 2 && shownRatio(stops[stops.length - 1]) > 0.5;
  }

  // The last block that has come up past the reading line.
  function reachedSection() {
    if (atLastSection()) return stops[stops.length - 1];
    var root = pageScroller();
    var viewTop = root ? root.getBoundingClientRect().top : 0;
    var viewHeight = root ? root.clientHeight : viewH;
    // Must sit below where scrollToEl leaves a card (header plus 28vh padding).
    var landLine = viewTop + viewHeight * 0.42;
    var current = stops[0];
    var n;
    for (n = 1; n < stops.length; n += 1) {
      if (contentRect(stops[n]).top <= landLine) current = stops[n];
    }
    return current;
  }

  // During a tour: stay with the current block while most of it still shows.
  function sectionInView(preferred) {
    if (atLastSection()) return stops[stops.length - 1];
    if (shownRatio(preferred) >= 0.6) return preferred;
    var found = reachedSection();
    var next = stops[stops.indexOf(found) + 1];
    if (next && shownRatio(found) < 0.25 && shownRatio(next) > shownRatio(found)) return next;
    return found;
  }

  function currentIndex() {
    if (tourOn) return tourIndex;
    if (navIndex >= 0) return navIndex;
    var section = reachedSection();
    return itemIndexOf(section) + (section === awards ? awardStep : 0);
  }

  // Only a click on a title opens or closes a box. While one is closed the
  // section keeps its height, so nothing below moves and the scroll stays put.
  function toggleSlip(slip) {
    if (plain) return;
    awards.style.minHeight = awards.offsetHeight + "px";
    slip.classList.toggle("is-folded");
    if (!awards.querySelector(".slip.is-folded")) awards.style.minHeight = "";
    syncSlips();
    redraw();
  }

  // Plain reading shows every box, whatever was closed in the pixel view.
  function syncSlips() {
    slips.forEach(function (slip) {
      var open = plain || !slip.classList.contains("is-folded");
      slip.querySelector(".slip-toggle").setAttribute("aria-expanded", String(open));
    });
  }

  function clearAwardTimer() {
    if (awardTimer) window.clearTimeout(awardTimer);
    awardTimer = 0;
  }

  function endAwardWalk() {
    clearAwardTimer();
    awardWalking = false;
    awardStep = 0;
  }

  function armAwardStep() {
    clearAwardTimer();
    if (awardStep >= slips.length - 1) return;
    awardTimer = window.setTimeout(function () {
      awardTimer = 0;
      awardStep += 1;
      armAwardStep();
      renderSpeech();
    }, readingMs(slips[awardStep].getAttribute("data-line")));
  }

  // Reaching Awards by hand opens the bubble and steps through both awards.
  function updateAwardWalk() {
    if (tourOn || plain) return;
    var active = navIndex >= 0 ? ITEMS[navIndex].section === awards : reachedSection() === awards;
    if (!active) {
      if (awardWalking) endAwardWalk();
      return;
    }
    if (awardWalking) return;
    awardWalking = true;
    awardStep = 0;
    reopenAfterScroll();
    playBeep();
    armAwardStep();
  }

  // Previous and Next while browsing by hand.
  function goItem(index) {
    var item = ITEMS[index];
    navIndex = index;
    closed = false;
    beatLine = "";
    endGreeting();
    sendTo(item.section);
    if (item.slip) {
      clearAwardTimer();
      awardWalking = true;
      awardStep = slips.indexOf(item.slip);
    }
    if (!item.slip || shownRatio(item.section) < 0.6) scrollToEl(item.section);
    renderSpeech();
    redraw();
  }

  function lineFor(index) {
    if (tourOn) return ITEMS[tourIndex].source.getAttribute("data-tour");
    if (navIndex >= 0) {
      if (navIndex === 0) return OPENING;
      var chosen = ITEMS[navIndex];
      return chosen.source.getAttribute(chosen.slip ? "data-line" : "data-land");
    }
    if (awardWalking) return slips[awardStep].getAttribute("data-line");
    var stop = stops[index];
    if (!stop || (index <= 0 && !traveling)) return OPENING;
    if (traveling) {
      var travel = stop.getAttribute("data-travel");
      if (travel) return travel;
    }
    if (index <= 0) return OPENING;
    return stop.getAttribute("data-land") || stop.getAttribute("data-line") || OPENING;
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

  function setOff(button, off) {
    if (button) button.setAttribute("aria-disabled", off ? "true" : "false");
  }

  function renderSpeech() {
    updateAwardWalk();
    if (plain || closed) {
      speech.hidden = true;
      return;
    }
    var index = traveling ? heading : stopIndex;
    var introducing = tourOn || navIndex >= 0 || awardWalking;
    if (greet && Math.abs(scrollPos() - greet.pos) > 60) endGreeting();
    var nextText = !introducing && beatLine && !traveling ? beatLine : lineFor(index);
    if (greet && tourState !== "travel" && tourState !== "play") nextText = greet.text;
    var fresh = speech.hidden;
    if (speechText.textContent !== nextText) {
      speechText.textContent = nextText;
      fresh = true;
    }
    if (speech.hidden) speech.hidden = false;
    if (fresh) startTalking(nextText);
    var at = currentIndex();
    setOff(speechPrev, at <= 0);
    setOff(speechNext, at >= ITEMS.length - 1);
    var farewell = !traveling && stops[stopIndex] && stops[stopIndex].id === "contact";
    if (document.body.classList.contains("is-farewell") !== farewell) {
      document.body.classList.toggle("is-farewell", farewell);
    }
  }

  // Reduced motion has no frame loop, so changes of pose ask for one frame.
  function redraw() {
    if (!reduce || plain) return;
    window.requestAnimationFrame(function () {
      if (!plain) draw(0);
    });
  }

  function talkMs(text) {
    var words = String(text || "").trim().split(/\s+/).length;
    return clamp(words * 330, 1800, 9000);
  }

  // How long a written line counts as being said.
  function startTalking(text) {
    var ms = talkMs(text);
    talkUntil = performance.now() + ms;
    if (talkTimer) window.clearTimeout(talkTimer);
    talkTimer = window.setTimeout(redraw, ms + 50);
    redraw();
  }

  function greetAudioOn() {
    return !!(greetPlayer && !greetPlayer.paused && !greetPlayer.ended);
  }

  function isTalking() {
    if (plain || speech.hidden) return false;
    if (greetAudioOn()) return true;
    if (tourState === "play") return !tourClipDone;
    if (tourState === "travel") return false;
    return performance.now() < talkUntil;
  }

  function stopGreetAudio() {
    if (greetPlayer) greetPlayer.pause();
  }

  function endGreeting() {
    if (greetTimer) window.clearTimeout(greetTimer);
    greetTimer = 0;
    if (!greet) return;
    greet = null;
    stopGreetAudio();
  }

  function expireGreeting() {
    greetTimer = 0;
    // Let a voice clip finish before the bubble goes back to its own line.
    if (greetAudioOn()) {
      greetTimer = window.setTimeout(expireGreeting, 300);
      return;
    }
    endGreeting();
    renderSpeech();
    talkUntil = 0;
    redraw();
  }

  function sayGreeting() {
    endGreeting();
    var line = GREETINGS[greetTurn];
    greetTurn = (greetTurn + 1) % GREETINGS.length;
    closed = false;
    greet = { text: line.text, pos: scrollPos() };
    greetTimer = window.setTimeout(expireGreeting, 3800);
    if (soundOn) {
      if (!greetPlayer) greetPlayer = new Audio();
      greetPlayer.src = audioPath(line.audio);
      var play = greetPlayer.play();
      if (play && play.catch) play.catch(function () {});
    }
    renderSpeech();
    startTalking(line.text);
  }

  function sendTo(section) {
    dock = stops.indexOf(section);
    dockLeft = false;
    swingFromHere();
  }

  // Ease from where the creature is now to wherever it belongs next.
  function swingFromHere() {
    glide = !reduce && lastRide ? { start: performance.now(), from: lastRide } : null;
  }

  // Close holds until the page is scrolled. Hiding the bubble resizes the small
  // screen scroller, which alone can change which ledge counts as current.
  function reopenAfterScroll() {
    if (closed && Math.abs(scrollPos() - closedPos) > 40) closed = false;
  }

  function setStop(next, silent) {
    if (next === stopIndex) return;
    var previous = stops[stopIndex];
    stopIndex = next;
    beatLine = "";
    reopenAfterScroll();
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

  var SPIRAL = [".###.", "#...#", "#.#.#", "#.###", "#....", ".###."];

  function drawDizzyEyes(cx, cy) {
    [-17, 2].forEach(function (dx) {
      var left = Math.round(cx + dx);
      var top = Math.round(cy - 23);
      ctx.fillStyle = "#efe6d2";
      ctx.fillRect(left - 1, top - 1, 17, 20);
      ctx.fillStyle = "#101410";
      var y;
      var x;
      for (y = 0; y < SPIRAL.length; y += 1) {
        for (x = 0; x < SPIRAL[y].length; x += 1) {
          if (SPIRAL[y].charAt(x) === "#") ctx.fillRect(left + x * 3, top + y * 3, 3, 3);
        }
      }
    });
  }

  // One arm raised from the near side of the body, aimed at the speech box.
  function drawPointingArm(cx, cy) {
    var box = speech.getBoundingClientRect();
    if (!box.width) return;
    var side = box.left + box.width * 0.5 < cx ? -1 : 1;
    var sx = cx + side * 34;
    var sy = cy - 8;
    var out = (clamp(sx, box.left, box.right) - sx) * side;
    var up = sy - clamp(sy, box.top, box.bottom);
    var angle = clamp(Math.atan2(up, out), 0.3, 1.1);
    var ux = Math.cos(angle) * side;
    var uy = -Math.sin(angle);
    function block(reach, size, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(sx + ux * reach - size / 2), Math.round(sy + uy * reach - size / 2), size, size);
    }
    var reach;
    for (reach = 0; reach <= 25; reach += 5) block(reach, 7, "#808a76");
    block(32, 11, "#d5d0c2");
    block(40, 5, "#efe6d2");
    block(45, 5, "#efe6d2");
  }

  function drawCreature(cx, cy, phase, moving, mood, dizzy, tilt, pointing) {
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

    ctx.save();
    if (tilt) {
      ctx.translate(cx + tilt * 24, cy - 12);
      ctx.rotate(tilt);
      ctx.translate(-cx, 12 - cy);
    }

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
    if (dizzy) drawDizzyEyes(cx, cy);
    else if (pointing) drawPointingArm(cx, cy);
    ctx.restore();
  }

  function showTopLayer(on) {
    if (!on) {
      if (stageTop.classList.contains("is-on")) stageTop.classList.remove("is-on");
      return;
    }
    if (stageTop.width !== stage.width || stageTop.height !== stage.height) {
      stageTop.width = stage.width;
      stageTop.height = stage.height;
      topCtx.setTransform(sizedDpr, 0, 0, sizedDpr, 0, 0);
    }
    stageTop.classList.add("is-on");
    topCtx.clearRect(0, 0, viewW, viewH);
  }

  function drawRope(from, to) {
    var reach = Math.sqrt(Math.pow(to.x - from.x, 2) + Math.pow(to.y - from.y, 2));
    var sag = reduce ? 0 : Math.min(40, reach * 0.12);
    ctx.strokeStyle = "rgba(239,230,210,0.92)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y - 12);
    ctx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 + sag, to.x, to.y - 34);
    ctx.stroke();
    ctx.fillStyle = "#6e8f62";
    ctx.fillRect(Math.round(from.x - 3), Math.round(from.y - 15), 6, 6);
  }

  // Let go of the creature and the silk pulls it home, with a little overshoot.
  function advanceSpring(time) {
    if (!spring) return;
    var u = (time - spring.start) / SPRING_MS;
    if (u >= 1) {
      spring = null;
      pull.x = 0;
      pull.y = 0;
      return;
    }
    var v = u - 1;
    var eased = 1 + 2.2 * v * v * v + 1.2 * v * v;
    pull.x = spring.x * (1 - eased);
    pull.y = spring.y * (1 - eased);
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

  // Sit next to the block being introduced, level with the note in question.
  function placeBeside(section, slip, minTop) {
    var copy = section.querySelector(".copy");
    var perch = section.querySelector(".perch");
    if (!copy) return false;
    var box = copy.getBoundingClientRect();
    if (box.bottom < minTop || box.top > viewH) return false;
    speech.style.maxHeight = "";
    speech.style.overflow = "";
    speech.style.width = tourOn ? "20rem" : "16rem";
    var width = speech.offsetWidth || 260;
    var left = Math.max(box.right, perch ? perch.getBoundingClientRect().right : 0) + 12;
    var below = false;
    if (left + width > viewW - 8) {
      var room = viewW - 8 - (box.right + 12);
      if (room >= 200) {
        left = box.right + 12;
        speech.style.width = Math.round(Math.min(width, room)) + "px";
      } else {
        left = Math.max(8, box.left);
        below = true;
      }
    }
    var height = speech.offsetHeight || 110;
    var target = (slip || copy).getBoundingClientRect();
    var top = below ? box.bottom + 10 : target.top - 8;
    speech.style.left = Math.round(left) + "px";
    speech.style.top = Math.round(clamp(top, minTop, Math.max(minTop, viewH - height - 8))) + "px";
    speech.classList.toggle("tail-left", !below);
    speech.classList.remove("tail-right");
    return true;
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
    var minTop = hud.getBoundingClientRect().bottom + 8;
    if (tourOn && tourBar && !tourBar.hidden) {
      minTop = Math.max(minTop, tourBar.getBoundingClientRect().bottom + 8);
    }
    var tourReserve = 8;
    var item = tourOn ? ITEMS[tourIndex] : (navIndex >= 0 ? ITEMS[navIndex] : null);
    var section = item ? item.section : (awardWalking ? awards : null);
    var isProject = !!section && section.classList.contains("project-wrap");
    if (section && !isProject) {
      if (placeBeside(section, item ? item.slip : slips[awardStep], minTop)) return;
    }
    if (tourOn && isProject) {
      var tourProject = section;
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

    // The reader has scrolled on to another block: back to following the scroll.
    if (dock >= 0 && dockLeft && (!tourOn || tourPaused) && reachedSection() !== stops[dock]) {
      dock = -1;
      swingFromHere();
    }
    // A wide tour bubble can cover the ledge, so the ledge drops below it.
    if (dock >= 0 && tourOn && viewW > 900) {
      placeSpeech(points[dock]);
      if (!speech.hidden) {
        var cover = speech.getBoundingClientRect();
        var spot = points[dock];
        if (spot.x > cover.left - 64 && spot.x < cover.right + 64 && spot.y > cover.top && spot.y < cover.bottom + BUBBLE_CLEAR) {
          spot.y = Math.min(viewH - 48, cover.bottom + BUBBLE_CLEAR);
        }
      }
    }

    for (s = 0; s < points.length; s += 1) {
      drawLedge(points[s].x, points[s].y, perches[s].classList.contains("perch-last"));
    }

    heading = 0;
    for (s = 0; s < points.length - 1; s += 1) {
      var last = s === points.length - 2;
      var t = 0;
      var sagAmt = SAG[s] || 48;
      if (dock >= 0) {
        t = s < dock ? 1 : 0;
      } else if (reduce) {
        t = points[s + 1].doc < scrollPos() + viewH * 0.62 ? 1 : 0;
      } else if (!locked) {
        t = segmentProgress(points[s], points[s + 1], last);
      }
      if (viewW > 900) drawSilk(points[s], points[s + 1], t, sagAmt);
      else drawSilk({ x: 12, y: points[s].y }, { x: 12, y: points[s + 1].y }, t, 0);
      if (locked || dock >= 0) continue;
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
    var clock = now || 0;
    var time = performance.now();
    if (dock >= 0) {
      ride = { x: points[dock].x, y: points[dock].y };
      arrived = dock;
      heading = dock;
      moving = false;
      traveling = false;
    } else {
      ride = { x: ride.x, y: ride.y };
      clampRideToGap(ride);
      if (tourOn && viewW > 900) {
        placeSpeech(ride);
        if (!speech.hidden) {
          var bubble = speech.getBoundingClientRect();
          var under = ride.x > bubble.left - 64 && ride.x < bubble.right + 64;
          if (under && ride.y < bubble.bottom + BUBBLE_CLEAR) ride.y = Math.min(viewH - 48, bubble.bottom + BUBBLE_CLEAR);
          clampRideToGap(ride);
        }
      }
    }
    if (glide) {
      var u = (time - glide.start) / GLIDE_MS;
      if (u >= 1) {
        glide = null;
      } else {
        var left = 1 - u * u * (3 - 2 * u);
        var hopX = (glide.from.x - ride.x) * left;
        var hopY = (glide.from.y - ride.y) * left + Math.sin(u * Math.PI) * 28;
        ride = { x: ride.x + hopX, y: ride.y + hopY };
        moving = true;
      }
    }
    lastRide = { x: ride.x, y: ride.y };
    var mood = "perch";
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

    home.x = ride.x;
    home.y = ride.y;
    advanceSpring(time);
    var at = { x: ride.x + pull.x, y: ride.y + pull.y };
    var dizzy = (drag && drag.dizzy) || time < dizzyUntil;
    var tilt = 0;
    if (!reduce && time >= dizzyUntil && time < shakeUntil) tilt = Math.sin(((shakeUntil - time) / SHAKE_MS) * Math.PI * 4) * 0.3;
    var phase = reduce ? 1 : clock / 320;
    if (Math.abs(pull.x) + Math.abs(pull.y) > 0.5) {
      showTopLayer(true);
      var stageCtx = ctx;
      ctx = topCtx;
      drawRope(ride, at);
      drawCreature(at.x, at.y, phase, !reduce, "hurry", dizzy, tilt, isTalking());
      ctx = stageCtx;
    } else {
      showTopLayer(false);
      drawCreature(at.x, at.y, phase, moving, mood, dizzy, tilt, isTalking());
    }
    setStop(arrived, false);
    renderSpeech();
    // Keep the bubble still while the creature is still swinging to its ledge.
    var bubbleAnchor = dock >= 0 ? points[dock] : ride;

    var hit = 128;
    mascot.style.transform = "translate(" + Math.round(at.x - hit / 2) + "px," + Math.round(at.y - hit / 2 - 10) + "px)";
    syncMascotHit();
    syncStitch();
    placeSpeech(bubbleAnchor);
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
    if (drag) {
      mascot.style.pointerEvents = "auto";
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

  function stopTourAudio() {
    clipSeq += 1;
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
    var label = itemLabel(ITEMS[tourIndex]);
    tourStatus.textContent = tourPaused ? "Paused at " + label : "Following the thread: " + label;
    tourPause.textContent = tourPaused ? "Resume" : "Pause";
    tourPause.setAttribute("aria-pressed", tourPaused ? "true" : "false");
    setOff(tourPrev, tourIndex <= 0);
    setOff(tourNext, tourIndex >= ITEMS.length - 1);
  }

  function clearSettle() {
    if (tourSettleTimer) window.clearTimeout(tourSettleTimer);
    tourSettleTimer = 0;
    tourBusy = false;
  }

  function finishTourWait() {
    if (!tourOn || tourPaused) return;
    if (tourBusy) {
      tourClipDone = true;
      return;
    }
    if (tourIndex >= ITEMS.length - 1) {
      stopTour(tourUserScrolled);
      setTourLive("The tour is finished.");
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

  function prepareItem(item) {
    clearTourTimer();
    clearTourAdvance();
    clearSettle();
    tourClipDone = false;
    if (clipIsTourAudio()) stopTourAudio();
    endGreeting();
    closed = false;
    sendTo(item.section);
  }

  function playTourClip(item) {
    clearTourTimer();
    clearTourAdvance();
    stopTourAudio();
    var source = item.source;
    var text = source.getAttribute("data-tour") || "";
    closed = false;
    beatLine = "";
    endGreeting();
    tourClipPending = false;
    tourClipStarted = true;
    tourClipDone = false;
    setTourState("play");
    updateTourUi();
    renderSpeech();
    if (soundOn && source.getAttribute("data-audio")) {
      if (!tourPlayer) tourPlayer = new Audio();
      tourPlayer.muted = false;
      tourPlayer.src = audioPath(source.getAttribute("data-audio"));
      var seq = clipSeq;
      tourPlayer.onended = function () {
        if (seq === clipSeq && tourState === "play") finishTourWait();
      };
      var play = tourPlayer.play();
      if (play && play.catch) {
        play.catch(function () {
          if (seq === clipSeq && tourState === "play") armTourWait(readingMs(text));
        });
      }
      return;
    }
    armTourWait(readingMs(text));
  }

  function goTour(index) {
    if (!tourOn) return;
    var from = ITEMS[tourIndex].section;
    tourIndex = clamp(index, 0, ITEMS.length - 1);
    var item = ITEMS[tourIndex];
    prepareItem(item);
    tourClipPending = true;
    tourClipStarted = false;
    tourUserScrolled = false;
    setTourState("travel");
    updateTourUi();
    renderSpeech();
    // The two notes share a ledge, so moving between them needs no scroll.
    if (!item.slip || from !== item.section || shownRatio(item.section) < 0.6) scrollToEl(item.section);
    tourAdvanceTimer = window.setTimeout(function () {
      tourAdvanceTimer = 0;
      if (!tourOn || tourPaused) return;
      playTourClip(item);
    }, reduce ? 40 : 700);
  }

  // The reader scrolled to another block: read that one where it is, then go on.
  function startHere(index) {
    tourIndex = index;
    prepareItem(ITEMS[index]);
    playTourClip(ITEMS[index]);
  }

  function onScrollSettled() {
    tourSettleTimer = 0;
    tourBusy = false;
    if (!tourOn || tourPaused) return;
    var item = ITEMS[tourIndex];
    var section = sectionInView(item.section);
    if (section !== item.section) {
      startHere(itemIndexOf(section));
      return;
    }
    if (tourState === "travel") {
      playTourClip(item);
      return;
    }
    if (tourClipDone) {
      tourClipDone = false;
      finishTourWait();
    }
  }

  // Previous and Next, in a tour or by hand.
  function stepItem(direction) {
    var index = currentIndex() + direction;
    if (index < 0 || index >= ITEMS.length) return;
    if (!tourOn) {
      goItem(index);
      return;
    }
    if (!tourPaused) {
      goTour(index);
      return;
    }
    // Paused: move there and stay quiet until Resume.
    tourIndex = index;
    prepareItem(ITEMS[index]);
    tourClipStarted = false;
    tourPausedFrom = "travel";
    tourPausedScrolled = false;
    tourUserScrolled = false;
    updateTourUi();
    renderSpeech();
    scrollToEl(ITEMS[index].section);
    redraw();
  }

  function pauseTour() {
    if (tourState !== "travel" && tourState !== "play") return;
    tourPausedFrom = tourState;
    tourPausedScrolled = tourBusy;
    setTourState("paused");
    if (tourWaitStarted) {
      tourWaitLeft = Math.max(0, tourWaitLeft - (performance.now() - tourWaitStarted));
    }
    clearTourTimer();
    clearTourAdvance();
    clearSettle();
    if (tourPlayer && !tourPlayer.paused) tourPlayer.pause();
    updateTourUi();
    setTourLive("Tour paused.");
  }

  function clipIsTourAudio() {
    if (!tourPlayer || !tourPlayer.src) return false;
    return tourPlayer.src.indexOf("data:audio/wav") === -1;
  }

  function resumeTour() {
    if (tourState !== "paused") return;
    endGreeting();
    setTourState(tourPausedFrom === "travel" ? "travel" : "play");
    setTourLive("Tour resumed.");
    var item = ITEMS[tourIndex];
    if (tourPausedScrolled) {
      tourPausedScrolled = false;
      var section = sectionInView(item.section);
      if (section !== item.section) {
        startHere(itemIndexOf(section));
        return;
      }
    }
    updateTourUi();
    var text = item.source.getAttribute("data-tour");
    if (!tourClipStarted || tourClipPending || tourPausedFrom === "travel") {
      playTourClip(item);
      return;
    }
    if (soundOn) {
      if (clipIsTourAudio() && !tourPlayer.ended) {
        tourPlayer.muted = false;
        var seq = clipSeq;
        var play = tourPlayer.play();
        if (play && play.catch) {
          play.catch(function () {
            if (seq === clipSeq && tourState === "play") armTourWait(tourWaitLeft || readingMs(text));
          });
        }
        return;
      }
      playTourClip(item);
      return;
    }
    armTourWait(tourWaitLeft || readingMs(text));
  }

  function restoreTourSection(section) {
    if (!section) return;
    ignoreScrollUntil = performance.now() + 500;
    window.requestAnimationFrame(function () {
      scrollToEl(section);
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
    navIndex = -1;
    endAwardWalk();
    tourIndex = itemIndexOf(projects[0]);
    setTourState("travel");
    closed = false;
    if (soundOn) unlockTourAudio();
    updateTourUi();
    goTour(tourIndex);
    if (tourPause) tourPause.focus({ preventScroll: true });
  }

  function stopTour(keepView) {
    var view = tourOn && keepView ? captureView() : null;
    var keep = tourOn && !view ? ITEMS[tourIndex].section : null;
    setTourState("idle");
    tourClipPending = false;
    tourClipStarted = false;
    tourPausedScrolled = false;
    clearTourTimer();
    clearTourAdvance();
    clearSettle();
    stopTourAudio();
    updateTourUi();
    restoreTourSection(keep);
    renderSpeech();
    restoreView(view);
  }

  function setPlain(next) {
    plain = next;
    document.body.classList.toggle("plain", plain);
    awards.style.minHeight = "";
    syncSlips();
    plainBtn.setAttribute("aria-pressed", String(plain));
    plainBtn.textContent = plain ? "Pixel view" : "Plain reading";
    if (plain) {
      stopTour();
      stopLoop();
      endAwardWalk();
      navIndex = -1;
      drag = null;
      spring = null;
      pull.x = 0;
      pull.y = 0;
      endGreeting();
      dock = -1;
      glide = null;
      lastRide = null;
      showTopLayer(false);
      document.body.classList.remove("is-dragging");
      speech.hidden = true;
      if (studyLine) studyLine.style.setProperty("--stitch", "100%");
    } else {
      closed = false;
      renderSpeech();
      start();
    }
  }

  // Scrolling never stops a tour: it follows the reader once the page rests.
  function onUserScrollIntent(fromScrollEvent) {
    if (fromScrollEvent && performance.now() < ignoreScrollUntil) return;
    if (!fromScrollEvent) ignoreScrollUntil = 0;
    dockLeft = true;
    if (!tourOn) {
      navIndex = -1;
      return;
    }
    tourUserScrolled = true;
    if (tourPaused) {
      tourPausedScrolled = true;
      return;
    }
    tourBusy = true;
    if (tourState === "travel") clearTourAdvance();
    if (tourSettleTimer) window.clearTimeout(tourSettleTimer);
    tourSettleTimer = window.setTimeout(onScrollSettled, SETTLE_MS);
  }

  soundBtn.addEventListener("click", function () {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "Sound on" : "Sound off";
    if (soundOn) {
      unlockTourAudio();
      playBeep();
      if (tourState === "play" || tourState === "travel") playTourClip(ITEMS[tourIndex]);
    } else {
      stopTourAudio();
      stopGreetAudio();
      if (tourOn && !tourPaused) armTourWait(readingMs(ITEMS[tourIndex].source.getAttribute("data-tour")));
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
    hopUntil = performance.now() + 640;
    // The creature is already mid-sentence in a running tour: just a hop.
    if (tourState === "travel" || tourState === "play") return;
    sayGreeting();
    redraw();
  }

  function onMascotClick() {
    if (!swallowClick) onMascotTap();
  }

  // Mouse and pen can pull the creature around. A finger keeps scrolling.
  function onGrab(event) {
    if (event.pointerType === "touch" || event.button !== 0 || plain) return;
    event.preventDefault();
    spring = null;
    shakeUntil = 0;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      baseX: pull.x,
      baseY: pull.y,
      lastX: event.clientX,
      lastY: event.clientY,
      heading: null,
      turn: 0,
      side: 0,
      edge: event.clientX,
      swingFrom: event.clientX,
      turnedAt: 0,
      shakes: 0,
      moved: false,
      dizzy: performance.now() < dizzyUntil
    };
    if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId);
  }

  // Add up how far the path has curled. A sharp reversal is shaking, not spinning.
  function trackSpin(x, y) {
    var dx = x - drag.lastX;
    var dy = y - drag.lastY;
    if (dx * dx + dy * dy < 100) return;
    var heading = Math.atan2(dy, dx);
    if (drag.heading !== null) {
      var turn = Math.atan2(Math.sin(heading - drag.heading), Math.cos(heading - drag.heading));
      if (Math.abs(turn) < 2.4) drag.turn += turn;
    }
    drag.heading = heading;
    drag.lastX = x;
    drag.lastY = y;
    if (Math.abs(drag.turn) >= Math.PI * 3) drag.dizzy = true;
  }

  // Fast, wide, repeated side to side. A slow or single change of mind resets it.
  function trackShake(x) {
    var back = (drag.edge - x) * drag.side;
    if (!drag.side) {
      if (Math.abs(x - drag.edge) < 12) return;
      drag.side = x > drag.edge ? 1 : -1;
      drag.edge = x;
    } else if (back < 0) {
      drag.edge = x;
    } else if (back >= 24) {
      var now = performance.now();
      var wide = Math.abs(drag.edge - drag.swingFrom) >= SHAKE_SWING;
      if (!wide) drag.shakes = 0;
      else if (drag.shakes && now - drag.turnedAt <= SHAKE_GAP_MS) drag.shakes += 1;
      else drag.shakes = 1;
      drag.turnedAt = now;
      drag.swingFrom = drag.edge;
      drag.side = -drag.side;
      drag.edge = x;
      if (drag.shakes >= SHAKE_TURNS) drag.dizzy = true;
    }
  }

  function onPull(event) {
    if (!drag || event.pointerId !== drag.id) return;
    var dx = event.clientX - drag.x;
    var dy = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) <= 4 && Math.abs(dy) <= 4) return;
      drag.moved = true;
      document.body.classList.add("is-dragging");
    }
    pull.x = clamp(home.x + drag.baseX + dx, 40, viewW - 40) - home.x;
    pull.y = clamp(home.y + drag.baseY + dy, 48, viewH - 48) - home.y;
    trackSpin(event.clientX, event.clientY);
    trackShake(event.clientX);
    if (reduce) draw(0);
  }

  function onRelease(event) {
    if (!drag || event.pointerId !== drag.id) return;
    var held = drag;
    drag = null;
    document.body.classList.remove("is-dragging");
    if (!held.moved) return;
    // Letting go is not a tap: ignore the click that follows.
    swallowClick = true;
    window.setTimeout(function () { swallowClick = false; }, 0);
    var time = performance.now();
    if (reduce) {
      pull.x = 0;
      pull.y = 0;
    } else {
      spring = { x: pull.x, y: pull.y, start: time };
    }
    if (held.dizzy) {
      dizzyUntil = time + DIZZY_MS;
      if (!reduce) shakeUntil = dizzyUntil + SHAKE_MS;
    }
    if (reduce) {
      draw(0);
      if (held.dizzy) window.setTimeout(function () { if (!plain) draw(0); }, DIZZY_MS + 50);
    }
  }

  [mascot, mascotShield].forEach(function (grip) {
    grip.addEventListener("pointerdown", onGrab);
    grip.addEventListener("pointermove", onPull);
    grip.addEventListener("pointerup", onRelease);
    grip.addEventListener("pointercancel", onRelease);
    grip.addEventListener("lostpointercapture", onRelease);
  });
  mascot.addEventListener("click", onMascotClick);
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
  mascotShield.addEventListener("click", onMascotClick);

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
    closedPos = scrollPos();
    endGreeting();
    speech.hidden = true;
    redraw();
  });

  [[speechPrev, -1], [speechNext, 1], [tourPrev, -1], [tourNext, 1]].forEach(function (pair) {
    pair[0].addEventListener("click", function () {
      stepItem(pair[1]);
    });
  });

  tourPause.addEventListener("click", function () {
    if (tourPaused) resumeTour();
    else pauseTour();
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
        endGreeting();
        closed = false;
        renderSpeech();
      }
    }
    showBeat(0);
    input.addEventListener("input", function () {
      navIndex = -1;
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

  slips.forEach(function (slip) {
    slip.querySelector(".slip-toggle").addEventListener("click", function () {
      toggleSlip(slip);
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll(".media-frame"), fillMedia);

  window.addEventListener("pointermove", function (event) {
    pointerX = event.clientX / Math.max(1, viewW);
    pointerY = event.clientY / Math.max(1, viewH);
  }, { passive: true });

  window.addEventListener("resize", function () {
    // A new width wraps the boxes differently: drop the held height.
    if (window.innerWidth !== heldWidth) {
      heldWidth = window.innerWidth;
      awards.style.minHeight = "";
    }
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

  function eventInControls(event) {
    var node = event.target;
    return !!(node && node.closest && node.closest("#speech, .tour-bar, .hud"));
  }

  window.addEventListener("wheel", function (event) {
    onUserScrollIntent(false);
  }, { passive: true });
  window.addEventListener("touchmove", function (event) {
    if (eventInControls(event)) return;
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
      glide = null;
      stopLoop();
      start();
    });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (!plain) draw(performance.now());
    }).catch(function () {});
  }

  resize();
  syncStitch();
  renderSpeech();
  start();
})();
