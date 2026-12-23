(function () {
  "use strict";

  var stage = document.getElementById("stage");
  var ctx = stage.getContext("2d");
  var mascot = document.getElementById("mascot");
  var speech = document.getElementById("speech");
  var speechText = document.getElementById("speech-text");
  var speechClose = document.getElementById("speech-close");
  var hudPrev = document.getElementById("hud-prev");
  var hudNext = document.getElementById("hud-next");
  var tourPrev = document.getElementById("tour-prev");
  var tourNext = document.getElementById("tour-next");
  var hud = document.querySelector(".hud");
  var menuBtn = document.getElementById("menu");
  var laneEl = document.getElementById("lane");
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
  // Blocks the speech box would rather not cover.
  var blocks = Array.prototype.slice.call(mainEl.querySelectorAll(".copy, .card, .media-frame"));

  function pageScroller() {
    if (!plain && window.innerWidth <= 900) return mainEl;
    return null;
  }

  // Phone layout: creature walks a bottom lane. Wider screens keep the ledges.
  var LANE_MAX = 700;

  function phoneLane() {
    return window.innerWidth <= LANE_MAX;
  }

  function setMenu(open) {
    if (!menuBtn) return;
    var on = !!open && phoneLane();
    document.body.classList.toggle("menu-open", on);
    menuBtn.setAttribute("aria-expanded", on ? "true" : "false");
  }

  function stopDoc(section) {
    var r = section.getBoundingClientRect();
    var root = pageScroller();
    var base = root ? (r.top - root.getBoundingClientRect().top + root.scrollTop) : (r.top + window.scrollY);
    return base + Math.min(Math.max(r.height * 0.28, 40), 140);
  }

  function lanePoints() {
    var box = laneEl ? laneEl.getBoundingClientRect() : null;
    var top = box && box.height ? box.top : viewH - 70;
    var height = box && box.height ? box.height : 70;
    var y = top + Math.min(32, height * 0.42);
    var pad = Math.max(26, viewW * 0.08);
    var n = stops.length;
    return stops.map(function (section, index) {
      var x = n === 1 ? viewW / 2 : pad + ((viewW - pad * 2) * index) / (n - 1);
      return { x: x, y: y, doc: stopDoc(section) };
    });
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
  var traveling = false;
  var hopUntil = 0;
  var surpriseUntil = 0;
  var seenSurprise = false;
  var stitchTouched = false;
  // Short drops between the last three ledges, which sit beside their cards.
  var SAG = [78, 46, 92, 38, 64, 30, 24, 36];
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
  var atAwards = false;
  var drag = null;
  var pull = { x: 0, y: 0 };
  var home = { x: 0, y: 0 };
  var spring = null;
  var dizzyUntil = 0;
  var shakeUntil = 0;
  var swallowClick = false;
  // A line the reader asked for, by tapping the creature or pressing an arrow.
  var said = null;
  var saidTimer = 0;
  var saidSeq = 0;
  var greetTurn = 0;
  var voice = null;
  var dizzyPlayer = null;
  var shakePlayer = null;
  var shakeSoundTimer = 0;
  // How far the creature has climbed into view to say its line (0 to 1).
  var lift = 0;
  var shown = { x: 0, y: 0 };
  var bubbleSide = "";
  var bubbleSizes = {};
  // Ledge the creature has been sent to, and the swing that gets it there.
  var dock = -1;
  var dockLeft = false;
  var glide = null;
  var lastRide = null;
  var GLIDE_MS = 900;
  var SHAKE_SWING = 40;
  var SHAKE_GAP_MS = 450;
  var SHAKE_TURNS = 4;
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
  var HAND = [".###.", "#####", "#####", "#####", ".###."];

  function setTourState(next) {
    tourState = next;
    tourOn = next !== "idle";
    tourPaused = next === "paused";
  }

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function insetPx(name) {
    var value = parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue(name));
    return value > 0 ? value : 0;
  }

  function speechPad() {
    return {
      left: 8 + insetPx("--safe-left"),
      right: 8 + insetPx("--safe-right")
    };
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
    if (!media || !media.getClientRects().length) return { top: a.top, bottom: a.bottom };
    var b = media.getBoundingClientRect();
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
    return itemIndexOf(reachedSection());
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

  // What the creature points at while it talks about an item.
  function targetOf(item) {
    if (item.slip) return item.slip;
    return item.section.querySelector(".card") || item.section.querySelector(".copy") || item.section;
  }

  // The part of the window the page shows, below the bars.
  function viewBounds() {
    var root = pageScroller();
    if (root) {
      var box = root.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom };
    }
    var top = hud.getBoundingClientRect().bottom;
    if (tourOn && !tourBar.hidden) top = Math.max(top, tourBar.getBoundingClientRect().bottom);
    return { top: top, bottom: viewH };
  }

  // The project card on screen, or null when the reader is looking at something else.
  function viewedProject() {
    var view = viewBounds();
    var best = 0;
    var section = null;
    projects.forEach(function (stop) {
      var card = stop.querySelector(".card");
      if (!card) return;
      var rect = card.getBoundingClientRect();
      var seen = Math.min(rect.bottom, view.bottom) - Math.max(rect.top, view.top);
      if (seen > best) {
        best = seen;
        section = stop;
      }
    });
    if (!section || best < 48) return null;
    return ITEMS[itemIndexOf(section)];
  }

  function talkingAboutProject() {
    return !!(said && said.target && said.target.classList && said.target.classList.contains("card"));
  }

  // An open project line follows the card on screen, including after a scroll.
  function followSaidProject() {
    var item;
    if (plain || tourOn || arrowDriven() || !talkingAboutProject()) return;
    item = viewedProject();
    if (!item) {
      if (projects.some(function (stop) { return shownRatio(stop) > 0.2; })) return;
      endSaid();
      refresh();
      return;
    }
    if (said.target === targetOf(item)) return;
    sayItem(item);
  }

  // The one line being said right now, or null. Nothing else opens the box.
  function spokenLine() {
    if (plain) return null;
    if (said) return said;
    if (tourState !== "play" || !soundOn || tourClipDone) return null;
    var item = ITEMS[tourIndex];
    return { text: item.source.getAttribute("data-tour"), target: targetOf(item) };
  }

  function endSaid() {
    if (saidTimer) window.clearTimeout(saidTimer);
    saidTimer = 0;
    if (!said) return;
    said = null;
    saidSeq += 1;
    if (voice) voice.pause();
  }

  function finishSaid() {
    endSaid();
    refresh();
  }

  // Without a voice clip the box stays up for as long as the line takes to read.
  function holdSaid(text) {
    if (saidTimer) window.clearTimeout(saidTimer);
    saidTimer = window.setTimeout(finishSaid, readingMs(text));
  }

  // target is null for small talk: the creature then points at its own box.
  function say(text, audio, target) {
    endSaid();
    said = { text: text, target: target };
    var seq = ++saidSeq;
    if (soundOn && audio) {
      if (!voice) voice = new Audio();
      voice.onended = function () {
        if (seq === saidSeq) finishSaid();
      };
      voice.src = audioPath(audio);
      var play = voice.play();
      if (play && play.catch) {
        play.catch(function () {
          if (seq === saidSeq) holdSaid(text);
        });
      }
    } else {
      holdSaid(text);
    }
    refresh();
  }

  function sayItem(item) {
    say(item.source.getAttribute("data-tour"), item.source.getAttribute("data-audio"), targetOf(item));
  }

  // A beep when the reader's own scrolling brings the awards up. Arrows do not
  // beep: they are answered by the voice.
  function arrowDriven() {
    return dock >= 0 && !dockLeft;
  }

  function watchAwards() {
    var there = !tourOn && !plain && reachedSection() === awards;
    if (there && !atAwards && !arrowDriven()) playBeep();
    atAwards = there;
  }

  // Previous and Next while browsing by hand.
  function goItem(index) {
    var item = ITEMS[index];
    navIndex = index;
    endSaid();
    sendTo(item.section);
    if (!item.slip || shownRatio(item.section) < 0.6) scrollToEl(item.section);
    if (soundOn) sayItem(item);
    else refresh();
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
    var sag = reduce ? 0 : Math.sin(u * Math.PI) * (sagAmt == null ? 64 : sagAmt);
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
    var line = spokenLine();
    if (!line) {
      speech.hidden = true;
    } else {
      if (speechText.textContent !== line.text) speechText.textContent = line.text;
      speech.hidden = false;
    }
    var at = currentIndex();
    setOff(hudPrev, at <= 0);
    setOff(hudNext, at >= ITEMS.length - 1);
    var farewell = !traveling && stops[stopIndex] && stops[stopIndex].id === "contact";
    if (document.body.classList.contains("is-farewell") !== farewell) {
      document.body.classList.toggle("is-farewell", farewell);
    }
  }

  function refresh() {
    watchAwards();
    renderSpeech();
    redraw();
  }

  // Reduced motion has no frame loop, so changes of pose ask for one frame.
  function redraw() {
    if (!reduce || plain) return;
    window.requestAnimationFrame(function () {
      if (!plain) draw(0);
    });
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

  function setStop(next) {
    if (next === stopIndex) return;
    var previous = stops[stopIndex];
    stopIndex = next;
    var nextStop = stops[stopIndex];
    if (nextStop && nextStop.id === "muisti" && previous && previous.id !== "muisti" && !seenSurprise) {
      seenSurprise = true;
      surpriseUntil = performance.now() + 1500;
    }
    if (nextStop && nextStop.classList.contains("project-wrap") && !tourOn) {
      if (lastLandedProject !== nextStop.id) {
        lastLandedProject = nextStop.id;
        if (!arrowDriven()) playBeep();
      }
    }
  }

  function stamp(left, top, sx, sy, color, pix) {
    ctx.fillStyle = color;
    ctx.fillRect(left + Math.round(sx) * pix, top + Math.round(sy) * pix, pix, pix);
  }

  function drawLedge(x, y, wide) {
    var half = wide ? 54 : 48;
    var deep = wide ? 50 : 56;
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

  // Where to point: the middle of the part of the target that is on screen and,
  // where the speech box hangs over it, above or below the box.
  function aimAt(line, clear) {
    var rect = (line.target || speech).getBoundingClientRect();
    if (!rect.width) return null;
    var view = viewBounds();
    var top = Math.max(rect.top, view.top);
    var bottom = Math.min(rect.bottom, view.bottom);
    if (clear && line.target && !speech.hidden) {
      var box = speech.getBoundingClientRect();
      if (overlapArea(box, rect)) {
        if (box.top - top >= bottom - box.bottom && box.top > top + 24) bottom = Math.min(bottom, box.top);
        else if (box.bottom < bottom - 24) top = Math.max(top, box.bottom);
      }
    }
    return { x: rect.left + rect.width / 2, y: top < bottom ? (top + bottom) / 2 : rect.top + rect.height / 2 };
  }

  // One arm from the near side of the body, straight at the thing being talked
  // about, ending in a round pixel hand.
  function drawPointingArm(cx, cy, aim) {
    var side = aim.x < cx ? -1 : 1;
    var sx = cx + side * 34;
    var sy = cy - 8;
    var dx = aim.x - sx;
    // Never back across the body: a thing right above or below is straight up or down.
    if (dx * side < 0) dx = 0;
    var angle = Math.atan2(aim.y - sy, dx);
    var ux = Math.cos(angle);
    var uy = Math.sin(angle);
    var reach;
    ctx.fillStyle = "#808a76";
    for (reach = 0; reach <= 25; reach += 5) {
      ctx.fillRect(Math.round(sx + ux * reach - 3.5), Math.round(sy + uy * reach - 3.5), 7, 7);
    }
    var left = Math.round(sx + ux * 33 - 7.5);
    var top = Math.round(sy + uy * 33 - 7.5);
    var x;
    var y;
    for (y = 0; y < HAND.length; y += 1) {
      for (x = 0; x < HAND[y].length; x += 1) {
        if (HAND[y].charAt(x) !== "#") continue;
        ctx.fillStyle = x === 1 && y === 1 ? "#efe6d2" : "#d5d0c2";
        ctx.fillRect(left + x * 3, top + y * 3, 3, 3);
      }
    }
  }

  function drawCreature(cx, cy, phase, moving, mood, dizzy, tilt, aim) {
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
    if (aim) drawPointingArm(cx, cy, aim);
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

  // The box lives with the page's scroller, so a swipe that starts on it still
  // scrolls and a tap on it never reaches what is underneath.
  function hostSpeech() {
    var root = pageScroller();
    if (root) {
      if (speech.parentNode !== root) root.appendChild(speech);
    } else if (speech.parentNode !== document.body) {
      document.body.insertBefore(speech, tourBar);
    }
    return root;
  }

  function bubbleSize(width, room) {
    var key = width + "|" + room + "|" + (tourOn ? "t" : "h") + "|" + speechText.textContent;
    speech.style.width = width + "px";
    speech.style.maxHeight = room + "px";
    if (!bubbleSizes[key]) bubbleSizes[key] = speech.offsetHeight;
    return bubbleSizes[key];
  }

  // Try right, left, above and below the creature. Keep the one that covers the
  // least, above all not the creature or the thing it is pointing at.
  function placePhoneSpeech(at) {
    var root = hostSpeech();
    var view = viewBounds();
    var pad = speechPad();
    var width = Math.round(Math.min(viewW - pad.left - pad.right, speechText.textContent.length > 90 ? 296 : 264));
    var room = Math.max(96, Math.round(view.bottom - view.top - 12));
    var height = bubbleSize(width, room);
    var left = clamp(at.x - width / 2, pad.left, Math.max(pad.left, viewW - width - pad.right));
    var top = Math.max(view.top + 6, view.bottom - height - 8);
    var x = left;
    var y = top;
    if (root) {
      var frame = root.getBoundingClientRect();
      x += root.scrollLeft - frame.left;
      y += root.scrollTop - frame.top;
    }
    speech.style.width = width + "px";
    speech.style.maxHeight = room + "px";
    speech.style.left = Math.round(x) + "px";
    speech.style.top = Math.round(y) + "px";
    speech.style.setProperty("--tail", Math.round(clamp(at.x - left - 4, 8, width - 16)) + "px");
    speech.setAttribute("data-side", "above");
    bubbleSide = "phone";
  }

  function placeSpeech(at) {
    if (speech.hidden) return;
    if (phoneLane()) {
      placePhoneSpeech(at);
      return;
    }
    var root = hostSpeech();
    var line = spokenLine();
    var view = viewBounds();
    var minY = view.top + 6;
    var maxY = view.bottom - 6;
    var room = Math.max(96, Math.round(maxY - minY));
    var pad = speechPad();
    var prefer = Math.round(Math.min(viewW - pad.left - pad.right, speechText.textContent.length > 90 ? 296 : 264));
    var body = { left: at.x - 48, right: at.x + 48, top: at.y - 46, bottom: at.y + 48 };
    var target = line && line.target ? line.target.getBoundingClientRect() : null;
    var aim = target ? aimAt(line) : null;
    var rects = blocks.map(function (el) {
      var rect = el.getBoundingClientRect();
      return { rect: rect, weight: el.classList.contains("media-frame") ? 0.35 : 1 };
    });
    var best = null;
    ["right", "left", "above", "below"].forEach(function (side) {
      var width = prefer;
      if (side === "right") width = Math.floor(Math.min(prefer, viewW - pad.right - body.right - 12));
      if (side === "left") width = Math.floor(Math.min(prefer, body.left - 12 - pad.left));
      if (width < 176) return;
      var height = bubbleSize(width, room);
      var beside = side === "right" || side === "left";
      // Beside: level with it, hanging down from it, or standing up from it.
      // Above and below: centred, or reaching to one side.
      var slides = beside
        ? [at.y - height / 2, body.top, body.bottom - height]
        : [at.x - width / 2, at.x - 24, at.x + 24 - width];
      slides.forEach(function (slide, align) {
        var left = slide;
        var top = slide;
        if (side === "right") left = body.right + 12;
        if (side === "left") left = body.left - 12 - width;
        if (side === "above") top = body.top - 14 - height;
        if (side === "below") top = body.bottom + 12;
        left = clamp(left, pad.left, Math.max(pad.left, viewW - width - pad.right));
        top = clamp(top, minY, Math.max(minY, maxY - height));
        var box = { left: left, top: top, right: left + width, bottom: top + height };
        var covered = overlapArea(box, body);
        var cost = covered ? 1000000 + covered * 100 : 0;
        rects.forEach(function (block) {
          cost += overlapArea(box, block.rect) * block.weight;
        });
        if (target) cost += overlapArea(box, target) * 3;
        if (aim) {
          var tx = aim.x - at.x;
          var ty = aim.y - at.y;
          var bx = left + width / 2 - at.x;
          var by = top + height / 2 - at.y;
          var facing = (tx * bx + ty * by) / (Math.sqrt((tx * tx + ty * ty) * (bx * bx + by * by)) || 1);
          if (facing > 0.6) cost += 20000 * facing;
        }
        var spot = side + align;
        // A small lean towards the centred spot, and towards the one it has now.
        if (align) cost += 600;
        if (spot === bubbleSide) cost -= 6000;
        if (!best || cost < best.cost) best = { cost: cost, spot: spot, side: side, left: left, top: top, width: width, height: height };
      });
    });
    if (!best) return;
    bubbleSide = best.spot;
    speech.style.width = best.width + "px";
    speech.style.maxHeight = room + "px";
    var x = best.left;
    var y = best.top;
    if (root) {
      var frame = root.getBoundingClientRect();
      x += root.scrollLeft - frame.left;
      y += root.scrollTop - frame.top;
    }
    speech.style.left = Math.round(x) + "px";
    speech.style.top = Math.round(y) + "px";
    var across = best.side === "above" || best.side === "below";
    var tail = across ? at.x - best.left - 4 : at.y - best.top - 4;
    speech.style.setProperty("--tail", Math.round(clamp(tail, 8, (across ? best.width : best.height) - 16)) + "px");
    speech.setAttribute("data-side", best.side);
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
    var points = phoneLane() ? lanePoints() : perches.map(anchor);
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
    if (phoneLane()) {
      for (s = 0; s < points.length; s += 1) {
        ctx.fillStyle = s === points.length - 1 ? "#6e8f62" : "#8ea584";
        ctx.fillRect(Math.round(points[s].x - 2), Math.round(points[s].y - 2), 4, 4);
      }
    } else {
      for (s = 0; s < points.length; s += 1) {
        drawLedge(points[s].x, points[s].y, perches[s].classList.contains("perch-last"));
      }
    }

    for (s = 0; s < points.length - 1; s += 1) {
      var last = s === points.length - 2;
      var t = 0;
      var sagAmt = phoneLane() ? 0 : (last && viewW <= 900 ? 18 : SAG[s] || 48);
      if (dock >= 0) {
        t = s < dock ? 1 : 0;
      } else if (reduce) {
        t = points[s + 1].doc < scrollPos() + viewH * 0.62 ? 1 : 0;
      } else if (!locked) {
        t = segmentProgress(points[s], points[s + 1], last);
      }
      if (phoneLane()) drawSilk(points[s], points[s + 1], 1, 0);
      else if (viewW > 900) drawSilk(points[s], points[s + 1], t, sagAmt);
      else drawSilk({ x: 12 + insetPx("--safe-left"), y: points[s].y }, { x: 12 + insetPx("--safe-left"), y: points[s + 1].y }, t, 0);
      if (locked || dock >= 0) continue;
      if (t < 0.995) {
        ride = silkPoint(t, points[s], points[s + 1], sagAmt);
        activeT = t;
        arrived = t >= 0.62 ? s + 1 : s;
        moving = !reduce && t > 0.04 && t < 0.96;
        if (moving) ride.x += Math.sin(now / 260) * Math.sin(t * Math.PI) * (phoneLane() ? 4 : 12);
        locked = true;
      } else {
        ride = points[s + 1];
        activeT = 1;
        arrived = s + 1;
      }
    }

    if (phoneLane()) {
      arrived = Math.max(0, stops.indexOf(reachedSection()));
      if (reduce) {
        ride = points[arrived] || points[0];
        moving = false;
      }
    } else if (reduce) {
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
      moving = false;
      traveling = false;
    } else {
      ride = { x: ride.x, y: ride.y };
      clampRideToGap(ride);
    }
    if (phoneLane() && points[0]) ride.y = points[0].y;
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
    var pulled = Math.abs(pull.x) + Math.abs(pull.y) > 0.5;

    setStop(arrived);
    watchAwards();
    renderSpeech();
    var line = spokenLine();

    // While it talks, stay where the reader can see it and its box, even when
    // its ledge is off screen.
    // A pull starts from where it is drawn, so the climb is already in it.
    if (drag && drag.moved) lift = 0;
    else if (reduce) lift = line ? 1 : 0;
    else lift += ((line ? 1 : 0) - lift) * 0.16;
    if (lift < 0.01) lift = 0;
    var raised = 0;
    if (lift && !phoneLane()) {
      var view = viewBounds();
      var seenY = clamp(at.y, view.top + 50, Math.max(view.top + 50, view.bottom - 54));
      var off = seenY - at.y;
      var seenX = at.x;
      // Narrow screens have no room beside a centred creature: climb at the edge.
      if (viewW <= 700) seenX = at.x + (58 - at.x) * Math.min(1, Math.abs(off) / 60);
      raised = (Math.abs(off) + Math.abs(seenX - at.x)) * lift;
      at = { x: at.x + (seenX - at.x) * lift, y: at.y + off * lift };
    }
    var lifted = raised > 0.5;
    shown.x = at.x;
    shown.y = at.y;

    // The box goes first: small talk points at it.
    placeSpeech(at);
    var aim = line ? aimAt(line, true) : null;
    var onTop = !!line || pulled || lifted;
    showTopLayer(onTop);
    var stageCtx = ctx;
    if (onTop) ctx = topCtx;
    if (pulled || lifted) drawRope(ride, at);
    if (phoneLane()) {
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.scale(0.6, 0.6);
      ctx.translate(-at.x, -at.y);
    }
    drawCreature(at.x, at.y, phase, pulled ? !reduce : moving, pulled ? "hurry" : mood, dizzy, tilt, aim);
    if (phoneLane()) ctx.restore();
    ctx = stageCtx;

    var hit = phoneLane() ? 64 : 128;
    var hitX = at.x - hit / 2;
    var hitY = at.y - hit / 2 - (phoneLane() ? 0 : 10);
    if (phoneLane() && laneEl) {
      var laneBox = laneEl.getBoundingClientRect();
      hitX = clamp(hitX, 0, Math.max(0, viewW - hit));
      hitY = clamp(hitY, laneBox.top, Math.max(laneBox.top, laneBox.bottom - hit));
    }
    mascot.style.transform = "translate(" + Math.round(hitX) + "px," + Math.round(hitY) + "px)";
    syncMascotHit(lifted);
    syncStitch();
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

  // over: it has climbed above the page, so it takes the pointer there.
  function syncMascotHit(over) {
    if (!mascot) return;
    var root = pageScroller();
    if (phoneLane()) {
      mascot.style.pointerEvents = "auto";
      mascotShield.style.width = "0px";
      mascotShield.style.height = "0px";
      return;
    }
    if (root) {
      mascot.style.pointerEvents = "none";
      placeShield(root);
      return;
    }
    if (drag || over) {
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

  // Small sounds for the dizzy spell and the shake that clears it.
  function playSound(player, name) {
    if (!soundOn || plain) return player;
    if (!player) player = new Audio(audioPath("audio/" + name + ".ogg"));
    try {
      player.currentTime = 0;
      var play = player.play();
      if (play && play.catch) play.catch(function () {});
    } catch (err) {}
    return player;
  }

  function stopSounds() {
    [beepPlayer, dizzyPlayer, shakePlayer].forEach(function (player) {
      if (player) player.pause();
    });
  }

  function cancelShakeSound() {
    if (shakeSoundTimer) window.clearTimeout(shakeSoundTimer);
    shakeSoundTimer = 0;
  }

  function goDizzy() {
    if (drag.dizzy) return;
    drag.dizzy = true;
    dizzyPlayer = playSound(dizzyPlayer, "dizzy");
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
      refresh();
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
    endSaid();
    sendTo(item.section);
  }

  function playTourClip(item) {
    clearTourTimer();
    clearTourAdvance();
    stopTourAudio();
    var source = item.source;
    var text = source.getAttribute("data-tour") || "";
    endSaid();
    tourClipPending = false;
    tourClipStarted = true;
    tourClipDone = false;
    setTourState("play");
    updateTourUi();
    refresh();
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
    refresh();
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
    // Paused: move there. With sound on it says where it is; Resume goes on.
    tourIndex = index;
    prepareItem(ITEMS[index]);
    tourClipStarted = false;
    tourPausedFrom = "travel";
    tourPausedScrolled = false;
    tourUserScrolled = false;
    updateTourUi();
    scrollToEl(ITEMS[index].section);
    if (soundOn) sayItem(ITEMS[index]);
    else refresh();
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
    refresh();
    setTourLive("Tour paused.");
  }

  function clipIsTourAudio() {
    if (!tourPlayer || !tourPlayer.src) return false;
    return tourPlayer.src.indexOf("data:audio/wav") === -1;
  }

  function resumeTour() {
    if (tourState !== "paused") return;
    endSaid();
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
    refresh();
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
    endSaid();
    tourIndex = itemIndexOf(projects[0]);
    setTourState("travel");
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
    endSaid();
    updateTourUi();
    restoreTourSection(keep);
    refresh();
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
      stopSounds();
      cancelShakeSound();
      navIndex = -1;
      drag = null;
      spring = null;
      pull.x = 0;
      pull.y = 0;
      lift = 0;
      dock = -1;
      glide = null;
      lastRide = null;
      showTopLayer(false);
      document.body.classList.remove("is-dragging");
      speech.hidden = true;
      setMenu(false);
      if (studyLine) studyLine.style.setProperty("--stitch", "100%");
    } else {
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

  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
    });
  }

  document.addEventListener("pointerdown", function (event) {
    if (!document.body.classList.contains("menu-open")) return;
    if (event.target.closest && event.target.closest(".hud")) return;
    setMenu(false);
  });

  document.addEventListener("focusin", function (event) {
    if (!document.body.classList.contains("menu-open")) return;
    if (event.target.closest && event.target.closest(".hud")) return;
    setMenu(false);
  });

  [soundBtn, plainBtn, followBtn].forEach(function (button) {
    if (!button) return;
    button.addEventListener("click", function () {
      var restoreMenuFocus = phoneLane() && (button === soundBtn || button === plainBtn);
      setMenu(false);
      if (restoreMenuFocus && menuBtn) menuBtn.focus({ preventScroll: true });
    });
  });

  soundBtn.addEventListener("click", function () {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "Sound on" : "Sound off";
    endSaid();
    if (soundOn) {
      unlockTourAudio();
      playBeep();
      if (tourState === "play" || tourState === "travel") playTourClip(ITEMS[tourIndex]);
    } else {
      stopTourAudio();
      stopSounds();
      if (tourOn && !tourPaused) armTourWait(readingMs(ITEMS[tourIndex].source.getAttribute("data-tour")));
    }
    refresh();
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
    var running = tourState === "travel" || tourState === "play";
    // A running tour is already saying it out loud: just a hop.
    if (running && soundOn) return;
    var item = running ? ITEMS[tourIndex] : viewedProject();
    if (item) {
      sayItem(item);
      return;
    }
    var line = GREETINGS[greetTurn];
    greetTurn = (greetTurn + 1) % GREETINGS.length;
    say(line.text, line.audio, null);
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
    cancelShakeSound();
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      // From where it is drawn, which may be higher than its ledge.
      baseX: shown.x - home.x,
      baseY: shown.y - home.y,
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
    if (Math.abs(drag.turn) >= Math.PI * 3) goDizzy();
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
      if (drag.shakes >= SHAKE_TURNS) goDizzy();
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
      if (!reduce) {
        shakeUntil = dizzyUntil + SHAKE_MS;
        cancelShakeSound();
        shakeSoundTimer = window.setTimeout(function () {
          shakeSoundTimer = 0;
          shakePlayer = playSound(shakePlayer, "shake");
        }, DIZZY_MS);
      }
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

  speechClose.addEventListener("click", finishSaid);

  [[hudPrev, -1], [hudNext, 1], [tourPrev, -1], [tourNext, 1]].forEach(function (pair) {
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
    if (phoneLane() && menuBtn) menuBtn.focus({ preventScroll: true });
    else if (lastFollowControl && lastFollowControl.focus) lastFollowControl.focus({ preventScroll: true });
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
    if (!phoneLane()) setMenu(false);
    bubbleSizes = {};
    resize();
    if (!plain) draw(performance.now());
  });

  function onPageScroll() {
    if (performance.now() >= ignoreTabScrollUntil) onUserScrollIntent(true);
    followSaidProject();
    if (reduce && !plain) draw(0);
  }

  window.addEventListener("scroll", onPageScroll, { passive: true });

  if (mainEl) {
    mainEl.addEventListener("scroll", onPageScroll, { passive: true });
  }

  function eventInControls(event) {
    var node = event.target;
    return !!(node && node.closest && node.closest(".tour-bar, .hud"));
  }

  window.addEventListener("wheel", function (event) {
    onUserScrollIntent(false);
  }, { passive: true });
  window.addEventListener("touchmove", function (event) {
    if (eventInControls(event)) return;
    onUserScrollIntent(false);
  }, { passive: true });
  window.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && document.body.classList.contains("menu-open")) {
      setMenu(false);
      if (menuBtn) menuBtn.focus({ preventScroll: true });
      return;
    }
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
      bubbleSizes = {};
      if (!plain) draw(performance.now());
    }).catch(function () {});
  }

  resize();
  syncStitch();
  renderSpeech();
  start();
})();
