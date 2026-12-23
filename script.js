/* ============================================================================
   CURRENT GIG CONFIG — Edit these fields to swap the left Gig Card in 10s.
   Leave badge or stampSrc as "" to hide them automatically.
   ============================================================================ */
const CURRENT_GIG = {
  heading: 'NEXT ALL-NIGHTER ✦ LIVE',
  datePill: 'FRI 18.12.26 • 22:30',
  badge: 'FREE ENTRY',
  posterSrc: './gig-poster.webp',
  posterAlt: 'The 3 Haunted Chords - Fri 18.12.26',
  posterUrl: 'https://www.facebook.com/madcatsdenradio',
  locationText: 'FRIDAY 18.12.26 📍 OINOXOOS BAR • AGIAS TRIADOS 3, NEA FILADELFIA • SHOW 22:30',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Oinoxoos+Bar+Agias+Triados+3+Nea+Filadelfia',
  bandTitle: 'THE THREE HAUNTED CHORDS',
  bioParagraphs: [
    "3HC are a Greece-based rockabilly band delivering raw, energetic rock 'n' roll with a blend of blues, country and vintage influences.",
    "Formed in 2024, the band brings together experienced musicians from the local scene, creating a powerful live sound and an authentic rockabilly feel.",
    "Their recent live studio recordings capture the band exactly as they sound on stage — tight, dynamic and full of energy."
  ],
  stampSrc: './3hc-stamp-cream.png',
  stampAlt: 'THE THREE HAUNTED CHORDS — 3HC logo'
};

/* V227 PLAY LOAD — clean rebuild, no hairline, no fake seek, Mixcloud bar is the only seek */
document.addEventListener('DOMContentLoaded', () => {
  // Render CURRENT_GIG config into the Gig Card
  (function applyGigConfig(g) {
    if (!g) return;
    const setText = (id, val) => { const el = document.getElementById(id); if (el && val != null) el.textContent = val; };
    setText('mcd-gig-heading', g.heading);
    setText('mcd-gig-date', g.datePill);
    setText('mcd-gig-title', g.bandTitle);

    const badgeEl = document.getElementById('mcd-gig-badge');
    if (badgeEl) {
      if (g.badge) { badgeEl.textContent = g.badge; badgeEl.style.display = ''; }
      else { badgeEl.style.display = 'none'; }
    }

    const posterLink = document.getElementById('mcd-gig-poster-link');
    if (posterLink && g.posterUrl) posterLink.href = g.posterUrl;

    const posterImg = document.getElementById('mcd-gig-poster-img');
    if (posterImg) {
      if (g.posterSrc) posterImg.src = g.posterSrc;
      if (g.posterAlt) posterImg.alt = g.posterAlt;
    }

    const locEl = document.getElementById('mcd-gig-loc');
    if (locEl) {
      if (g.locationText) locEl.textContent = g.locationText;
      if (g.mapsUrl) locEl.href = g.mapsUrl;
    }

    const bioEl = document.getElementById('mcd-gig-bio');
    if (bioEl && Array.isArray(g.bioParagraphs)) {
      bioEl.innerHTML = '';
      g.bioParagraphs.forEach((p, idx) => {
        if (idx > 0) { bioEl.appendChild(document.createElement('br')); bioEl.appendChild(document.createElement('br')); }
        bioEl.appendChild(document.createTextNode(p));
      });
    }

    const stampWrap = document.getElementById('mcd-gig-stamp-wrap');
    const stampImg = document.getElementById('mcd-gig-stamp-img');
    if (stampWrap && stampImg) {
      if (g.stampSrc) {
        stampImg.src = g.stampSrc;
        stampImg.alt = g.stampAlt || '';
        stampWrap.style.display = '';
      } else {
        stampWrap.style.display = 'none';
      }
    }
  })(CURRENT_GIG);

  // Contact form — kept from V201, untouched
  const contactForm = document.querySelector('form[name="backroom-howls"]');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const submitBtn = contactForm.querySelector('.mcd-submit-btn');
      const originalText = submitBtn ? submitBtn.textContent : 'SLIDE IT UNDER THE DOOR';
      if (submitBtn) submitBtn.textContent = 'SLIDING...';
      const formData = new FormData(contactForm);
      formData.append('form-name', contactForm.getAttribute('name'));
      const searchParams = new URLSearchParams(formData);
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: searchParams.toString() })
      .then((r) => { if (submitBtn) submitBtn.textContent = r.ok ? '✦ DELIVERED ✦' : 'ERROR - TRY AGAIN'; if(r.ok) contactForm.reset(); setTimeout(()=>{ if(submitBtn) submitBtn.textContent = originalText; },4000); })
      .catch(()=>{ if (submitBtn) submitBtn.textContent = 'ERROR - TRY AGAIN'; setTimeout(()=>{ if(submitBtn) submitBtn.textContent = originalText; },4000); });
    });
  }

  // ---- Fresh Player C + Fix B + V207 + V217 first-click widget.play: PlayerWidget fix, seek-after-play, own timer, auto-next ----
  const player = document.getElementById('mcd-player');
  const nextBtn = document.getElementById('mcd-next');
  const ejectBtn = document.getElementById('mcd-eject');
  const fireBtn = document.getElementById('mcd-h-fire');
  const fireLabel = fireBtn ? fireBtn.querySelector('.mcd-fire-label') : null;
  const fireSymbol = fireBtn ? fireBtn.querySelector('.mcd-play-symbol') : null;
  let pendingPlay = false;
  let playEventFired = false;
  let hasUnlockedAudio = false;
  const marqueeText = document.getElementById('mcd-marquee-text');
  const heroSection = document.getElementById('mcd-hero');
  const iframe = document.getElementById('mcd-mixcloud');
  if (!player || !iframe) return;

  // V247: 5s auto-detect blocked widget fallback + IG/FB in-app browser tip
  const mixcloudWrap = player.querySelector('.mcd-mixcloud-wrap');
  let blockedTimer = null;
  let fallbackLink = null;
  if (mixcloudWrap) {
    const fb = document.createElement('div');
    fb.className = 'mcd-blocked-fallback';
    fb.innerHTML = '<a class="mcd-blocked-btn" href="https://www.mixcloud.com/madcatnik/" target="_blank" rel="noopener">SIGNAL BLOCKED — OPEN TAPE ON MIXCLOUD ↗</a>';
    mixcloudWrap.appendChild(fb);
    fallbackLink = fb.querySelector('.mcd-blocked-btn');
  }
  const isInAppBrowser = /Instagram|FBAN|FBAV|FB_IAB|Messenger/i.test(navigator.userAgent || '');
  if (isInAppBrowser && mixcloudWrap) {
    const tip = document.createElement('div');
    tip.className = 'mcd-inapp-tip';
    tip.textContent = 'ON IG/FB? TAP ⋯ → OPEN IN BROWSER FOR AUDIO';
    mixcloudWrap.parentNode.insertBefore(tip, mixcloudWrap);
  }
  function syncFallbackHref() {
    if (fallbackLink && typeof currentTape !== 'undefined' && currentTape && currentTape.feed) {
      fallbackLink.href = 'https://www.mixcloud.com' + currentTape.feed;
    }
  }
  function clearBlockedState() {
    if (blockedTimer) { clearTimeout(blockedTimer); blockedTimer = null; }
    player.classList.remove('is-blocked');
  }
  function scheduleBlockedCheck() {
    clearBlockedState();
    syncFallbackHref();
    if (widgetReady) return;
    blockedTimer = setTimeout(() => {
      if (!widgetReady && !isPlaying && player.classList.contains('show')) {
        syncFallbackHref();
        player.classList.add('is-blocked');
      }
    }, 5000);
  }

  const TAPES = [
    {id:'ape-tape-1', num:'01', date:'08.11.26', title:'1950s ROCKABILLY & R&R', sub:'RAW TRACKS • REAL ROOTS', cover:'./mix-1.webp', feed:'/' + 'mad' + 'cat' + 'nik' + '/' + 'mad-cats-den-' + 'the-ape-tape-series-' + 'mix-1-' + '1950s-rockabilly-' + 'rock-n-roll' + '/', label:'APE TAPE 01 — 1950S ROCKABILLY ROCK N ROLL'},
    {id:'ape-tape-2', num:'02', date:'15.11.26', title:'RAW ROCKABILLY & WILD SURF', sub:'TEDDY BOY R&R & WILD SURF', cover:'./mix-2.webp', feed:'/' + 'mad' + 'cat' + 'nik' + '/' + 'mad-cats-den-' + 'the-ape-tape-series-' + 'mix-2-' + 'raw-rockabilly-' + 'teddy-boy-' + 'rock-n-roll-' + 'wild-surf' + '/', label:'APE TAPE 02 — RAW ROCKABILLY, TEDDY BOY ROCK N ROLL, WILD SURF'},
    {id:'ape-tape-3', num:'03', date:'24.11.26', title:'TEDDY BOY R&R & PSYCHOBILLY', sub:'RAW ROCKABILLY & PSYCHOBILLY', cover:'./mix-3.webp', feed:'/madcatnik/mad-cats-den-the-ape-tape-series-mix-3-raw-rockabilly-teddy-boy-rnr-psychobilly/', label:'APE TAPE 03 — RAW ROCKABILLY, TEDDY BOY RNR, PSYCHOBILLY'},
    {id:'ape-tape-4', num:'04', date:'08.12.26', title:'QUIFFS & HOWLS', sub:'NEO-ROCKABILLY & PSYCHOBILLY', cover:'./mix-4.webp', feed:'/madcatnik/mad-cats-den-the-ape-tape-series-mix-4-quiffs-howls/', label:'APE TAPE 04 — QUIFFS & HOWLS (NEO-ROCKABILLY & PSYCHOBILLY)'},
    {id:'ape-tape-5', num:'05', date:'18.12.26', title:"BAD SANTA'S JUKEBOX", sub:'NAUGHTY XMAS SWING, JIVE & RAW R&R', cover:'./mix-5.webp', feed:'/madcatnik/mad-cats-den-the-ape-tape-series-mix-5-bad-santas-jukebox/', label:"APE TAPE 05 — BAD SANTA'S JUKEBOX"}
  ];
  const HELP_TEXT = 'NO SPONSORS • NO ALGORITHM • MADCATNIK DIGGIN IN CRATE ...';
  const RESUME_WINDOW = 30 * 60 * 1000;

  function tapeSrc(t, autoplay){
    let u = 'https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&mini=1&hide_artwork=1&feed=' + encodeURIComponent(t.feed);
    if (autoplay) u += '&autoplay=1';
    return u;
  }

  // V245: Resume within 30min if user refreshes mid-tape; otherwise pick a fresh random tape
  let currentIdx = Math.floor(Math.random() * TAPES.length);
  let resumePos = 0;
  let resumedFromRefresh = false;
  try {
    const savedId = localStorage.getItem('mcd_fresh_tape_id');
    const savedPos = parseFloat(localStorage.getItem('mcd_fresh_tape_pos') || '0');
    const savedAt = parseInt(localStorage.getItem('mcd_fresh_paused_at') || '0', 10);
    if (savedId && savedAt && (Date.now() - savedAt) < RESUME_WINDOW && savedPos > 0) {
      const si = TAPES.findIndex(t => t.id === savedId);
      if (si !== -1) {
        currentIdx = si;
        resumePos = savedPos;
        resumedFromRefresh = true;
      }
    }
    if (!resumedFromRefresh) {
      const lastStartId = sessionStorage.getItem('mcd_last_start_id');
      if (TAPES.length > 1 && lastStartId && TAPES[currentIdx].id === lastStartId) {
        currentIdx = (currentIdx + 1) % TAPES.length;
      }
    }
    sessionStorage.setItem('mcd_last_start_id', TAPES[currentIdx].id);
  } catch(e){}

  let currentTape = TAPES[currentIdx];
  let loadedTapeId = currentTape.id;
  let playFallbackTimer = null;
  let isPlaying = false;
  let widget = null;
  let widgetReady = false;
  let isBinding = false;
  let pendingSeek = resumePos;
  let lastKnownPos = resumePos;
  let tapeDuration = 0;
  let isAutoNexting = false;
  let lastAutoNextAt = 0;
  let lastSwitchAt = 0;
  let seekRetryCount = 0;

  // Own timer — backup if Mixcloud getPosition fails. PLAY start + elapsed = position.
  let playStartTime = 0;
  let playStartPos = 0;
  let posTimer = null;
  function startPosTimer(){
    stopPosTimer();
    playStartTime = Date.now();
    playStartPos = lastKnownPos;
    posTimer = setInterval(()=>{
      if (!isPlaying) return;
      const est = playStartPos + (Date.now() - playStartTime) / 1000;
      if (est > lastKnownPos) lastKnownPos = est;
      if (tapeDuration > 0 && lastKnownPos >= tapeDuration - 2) { autoNext(); }
    }, 1000);
  }
  function stopPosTimer(){ if (posTimer) { clearInterval(posTimer); posTimer = null; } }
  // Refresh lastKnownPos from own timer before saving
  function syncPosFromTimer(){
    if (isPlaying && playStartTime) {
      const est = playStartPos + (Date.now() - playStartTime) / 1000;
      if (est > lastKnownPos) lastKnownPos = est;
    }
  }

  if (iframe && !iframe.src.includes(encodeURIComponent(currentTape.feed))) {
    iframe.setAttribute('src', tapeSrc(currentTape, false));
  }
  loadedTapeId = currentTape.id;

  function setMarquee(){
    if (!marqueeText) return;
    const isOpen = player && player.classList.contains('show');
    if (player) player.classList.toggle('is-playing', isPlaying);
    syncFallbackHref();
    if (isPlaying) {
      const safeLabel = String(currentTape.label || '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
      const seg = '<span class="mcd-mq-muted">NOW SPINNING: </span><span class="mcd-mq-title">' + safeLabel + '</span><span class="mcd-mq-muted"> • LOW CEILING HIGH VOLUME • JUST BASEMENT SIGNAL</span>';
      marqueeText.innerHTML = seg + '<span class="mcd-mq-muted">  •  </span>' + seg;
    } else {
      marqueeText.textContent = HELP_TEXT;
    }
    if (fireBtn) fireBtn.classList.toggle('is-playing', isOpen || isPlaying);
    if (fireSymbol) {
      fireSymbol.textContent = (isOpen || isPlaying) ? '' : '▶︎';
      fireSymbol.style.display = (isOpen || isPlaying) ? 'none' : '';
    }
    if (fireLabel) fireLabel.textContent = (isOpen || isPlaying) ? 'KEEP IT WILD 💀' : ' FIRE IT UP';
    if (heroSection) heroSection.classList.toggle('is-playing', isPlaying);
    syncCrateActive();
  }

  function savePosition(pos, pausedAt){
    try {
      if (pos && pos > 0) { localStorage.setItem('mcd_fresh_tape_pos', String(Math.floor(pos))); lastKnownPos = pos; }
      localStorage.setItem('mcd_fresh_tape_id', currentTape.id);
      if (pausedAt) localStorage.setItem('mcd_fresh_paused_at', String(pausedAt));
    } catch(e){}
  }

  function makeWidget(){
    if (!window.Mixcloud) return null;
    const Ctor = window.Mixcloud.PlayerWidget || window.Mixcloud.Widget;
    if (!Ctor) return null;
    try { return Ctor(iframe); } catch(e){ return null; }
  }

  function trySeek(pos){
    if (!pos || pos <= 0) return;
    if (!widget || !widgetReady) { pendingSeek = pos; return; }
    try {
      const r = widget.seek(pos);
      if (r && r.then) r.then(()=>{}).catch(()=>{});
    } catch(e){}
  }

  function bindWidget(){
    if (isBinding || (widget && widgetReady)) return;
    if (!window.Mixcloud || !iframe) { setTimeout(bindWidget, 500); return; }
    // V225: Player is rendered but hidden (visibility hidden, off-screen), not display:none, so bind on page load, widget is ready before first click.
    isBinding = true;
    try {
      const w = makeWidget();
      if (!w) { isBinding = false; setTimeout(bindWidget, 800); return; }
      widget = w;
      widget.ready.then(() => {
        widgetReady = true; isBinding = false; clearBlockedState();
        if (pendingPlay) { pendingPlay = false; loadedTapeId = currentTape.id; try { const rp = widget.load(currentTape.feed, true); if (rp && rp.then) rp.then(()=>{}).catch(()=>{}); } catch(e){} }
        if (!widget._mcdV207Bound) {
          widget._mcdV207Bound = true;
          try {
            widget.events.play.on(() => {
              playEventFired = true; hasUnlockedAudio = true; if (playFallbackTimer) { clearTimeout(playFallbackTimer); playFallbackTimer = null; } isPlaying = true; setMarquee(); startPosTimer();
              // V207 fix: seek AFTER play fires, not on ready. Mixcloud ignores seek before first play.
              if (pendingSeek && pendingSeek > 0) {
                const s = pendingSeek;
                setTimeout(()=>{ trySeek(s); }, 600);
              }
            });
          } catch(e){}
          try {
            widget.events.pause.on(() => {
              isPlaying = false; setMarquee(); stopPosTimer(); syncPosFromTimer();
              if (lastKnownPos > 0) savePosition(lastKnownPos, Date.now());
            });
          } catch(e){}
          try {
            widget.events.ended.on(() => {
              // Tape finished -> auto start next via load(), no reload, so browser does not block it
              autoNext();
            });
          } catch(e){}
          try {
            widget.events.progress.on((position, duration) => {
              if (typeof position === 'number' && position > 0) {
                if (!isPlaying && position !== lastKnownPos) {
                  playEventFired = true; hasUnlockedAudio = true; isPlaying = true; setMarquee(); startPosTimer();
                }
                lastKnownPos = position;
              }
              if (typeof duration === 'number' && duration > 0) tapeDuration = duration;
              // Fallback auto-next: if progress says we are at the end, flip
              if (typeof position === 'number' && typeof duration === 'number' && duration > 0 && position >= duration - 3) {
                autoNext();
              }
            });
          } catch(e){}
          try {
            widget.events.error.on(() => {});
          } catch(e){}
        }
        try { widget.getDuration().then((d)=>{ if (d && d>0) tapeDuration = d; }).catch(()=>{}); } catch(e){}
        // If we are already playing (autoplay reload) and have a pending seek, seek now via play handler will also fire, but try once here too
        if (isPlaying && pendingSeek && pendingSeek > 0) {
          const s = pendingSeek;
          setTimeout(()=>{ trySeek(s); }, 800);
        }
      }).catch(()=>{ isBinding = false; setTimeout(bindWidget, 800); });
    } catch(e){ isBinding = false; setTimeout(bindWidget, 800); }
  }

  iframe.addEventListener('load', () => { widget = null; widgetReady = false; isBinding = false; bindWidget(); });
  bindWidget();

  // V231: Sync UI (marquee, VU, HIT PLAY hide) with Mixcloud's actual play/pause state every 1s while open,
  // in case Mixcloud's iframe drops postMessage play/pause events.
  setInterval(() => {
    if (!player.classList.contains('show') || !widget || !widgetReady) return;
    const inSwitchGrace = (Date.now() - lastSwitchAt) < 5000;
    try {
      if (widget.getIsPaused) {
        const p = widget.getIsPaused();
        if (p && p.then) {
          p.then((paused) => {
            if (paused === false && !isPlaying) {
              playEventFired = true;
              hasUnlockedAudio = true;
              if (playFallbackTimer) { clearTimeout(playFallbackTimer); playFallbackTimer = null; }
              isPlaying = true;
              setMarquee();
              startPosTimer();
              if (pendingSeek && pendingSeek > 0) {
                seekRetryCount = 0;
                const s = pendingSeek;
                setTimeout(() => { trySeek(s); }, 600);
              }
            } else if (paused === true && isPlaying && !inSwitchGrace) {
              if (tapeDuration > 0 && lastKnownPos >= tapeDuration - 6) {
                autoNext();
                return;
              }
              isPlaying = false;
              setMarquee();
              stopPosTimer();
              syncPosFromTimer();
              if (lastKnownPos > 0) savePosition(lastKnownPos, Date.now());
            }
          }).catch(() => {});
        }
      }
      if (isPlaying && !inSwitchGrace) {
        if (widget.getDuration) {
          widget.getDuration().then((d) => { if (typeof d === 'number' && d > 0) tapeDuration = d; }).catch(() => {});
        }
        if (widget.getPosition) {
          widget.getPosition().then((pos) => {
            if (typeof pos === 'number' && pos > 0) {
              if (pendingSeek > 0) {
                if (pos >= pendingSeek - 5) {
                  pendingSeek = 0;
                  seekRetryCount = 0;
                  lastKnownPos = pos;
                } else if (seekRetryCount < 12) {
                  seekRetryCount++;
                  trySeek(pendingSeek);
                } else {
                  pendingSeek = 0;
                  seekRetryCount = 0;
                  lastKnownPos = pos;
                }
              } else {
                lastKnownPos = pos;
              }
              if (tapeDuration > 0 && pos >= tapeDuration - 3) {
                autoNext();
              }
            }
          }).catch(() => {});
        }
      }
    } catch(e) {}
  }, 1000);

  function openPlayer(){ player.classList.add('show'); try{ document.body.classList.add('mcd-player-open'); }catch(e){} setMarquee(); bindWidget(); scheduleBlockedCheck(); }

  function playCurrent(){
    openPlayer();
    if (isPlaying) return;
    isAutoNexting = false;
    // V228: PLAY uses load() synchronously in the click, tracks loadedTapeId, and reverts UI if browser blocks autoplay.
    if (widget && widgetReady) {
      try {
        playEventFired = false;
        if (playFallbackTimer) { clearTimeout(playFallbackTimer); playFallbackTimer = null; }
        const attemptPos = lastKnownPos;
        // If on wrong tape, seek from 0, else seek to where we paused.
        const isWrongTape = loadedTapeId !== currentTape.id;
        const r2 = widget.load(currentTape.feed, true);
        loadedTapeId = currentTape.id;
        isPlaying = true; setMarquee(); startPosTimer();
        pendingSeek = isWrongTape ? 0 : attemptPos;
        if (!isWrongTape) lastKnownPos = attemptPos;
        if (isWrongTape) lastKnownPos = 0;
        if (r2 && r2.then) r2.then(()=>{}).catch(()=>{});
        playFallbackTimer = setTimeout(()=>{
          playFallbackTimer = null;
          if (!playEventFired && isPlaying) {
            isPlaying = false;
            stopPosTimer();
            setMarquee();
          }
        }, 2500);
        return;
      } catch(e) { /* fall through to wait + fallback */ }
    }
    // V217: Widget null or not ready yet — DON'T reload immediately, that gets blocked on desktop and kills the widget.
    // Wait for ready, then play via pendingPlay in bindWidget ready handler.
    pendingPlay = true;
    isPlaying = true; setMarquee(); startPosTimer();
    pendingSeek = lastKnownPos;
    bindWidget();
    // Fallback: if widget never becomes ready in 4s, reload with autoplay as last resort.
    setTimeout(()=>{
      if (pendingPlay && isPlaying && (!widget || !widgetReady)) {
        pendingPlay = false;
        widget = null; widgetReady = false; isBinding = false;
        if (iframe) iframe.setAttribute('src', tapeSrc(currentTape, true));
      }
    }, 4000);
  }

  function pauseCurrent(){
    if (!isPlaying) return;
    pendingPlay = false;
    if (playFallbackTimer) { clearTimeout(playFallbackTimer); playFallbackTimer = null; }
    syncPosFromTimer(); stopPosTimer();
    const posToSave = lastKnownPos;
    // V216: Try widget.pause() first — no reload, keeps widget alive for next PLAY.
    if (widget && widgetReady) {
      try {
        const r = widget.pause();
        isPlaying = false; setMarquee();
        savePosition(posToSave, Date.now());
        pendingSeek = posToSave;
        if (r && r.then) r.then(()=>{}).catch(()=>{});
        return;
      } catch(e) { /* fall through to reload fallback */ }
    }
    isPlaying = false; setMarquee();
    savePosition(posToSave, Date.now());
    widget = null; widgetReady = false; isBinding = false;
    pendingSeek = posToSave;
    if (iframe) iframe.setAttribute('src', tapeSrc(currentTape, false));
  }

  // V259 shuffle-bag: play every tape once before repeating; scales automatically as TAPES grows.
  let shuffleBag = [];
  function refillShuffleBag(excludeIdx){
    shuffleBag = [];
    for (let i = 0; i < TAPES.length; i++) {
      if (i !== excludeIdx) shuffleBag.push(i);
    }
    for (let i = shuffleBag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffleBag[i];
      shuffleBag[i] = shuffleBag[j];
      shuffleBag[j] = tmp;
    }
  }
  function pickNextIdx(){
    if (TAPES.length <= 1) return currentIdx;
    if (!shuffleBag.length) refillShuffleBag(currentIdx);
    let n = shuffleBag.pop();
    if (n === currentIdx) {
      if (!shuffleBag.length) refillShuffleBag(currentIdx);
      n = shuffleBag.pop();
    }
    return n;
  }
  function autoNext(){
    const now = Date.now();
    if (isAutoNexting || (now - lastAutoNextAt) < 8000) return;
    isAutoNexting = true;
    lastAutoNextAt = now;
    lastSwitchAt = now;
    const nIdx = pickNextIdx();
    const nTape = TAPES[nIdx];
    currentIdx = nIdx;
    currentTape = nTape;
    stopPosTimer();
    lastKnownPos = 0; pendingSeek = 0; seekRetryCount = 0; tapeDuration = 0;
    try { localStorage.setItem('mcd_fresh_tape_pos', '0'); } catch(e){}
    try { localStorage.setItem('mcd_fresh_tape_id', currentTape.id); localStorage.setItem('mcd_fresh_paused_at', '0'); } catch(e){}
    isPlaying = true; setMarquee(); startPosTimer();
    loadedTapeId = nTape.id;

    const fallbackReloadSameTarget = () => {
      isAutoNexting = false;
      widget = null; widgetReady = false; isBinding = false;
      if (iframe) iframe.setAttribute('src', tapeSrc(nTape, true));
    };

    if (widget && widgetReady && widget.load) {
      try {
        const r = widget.load(nTape.feed, true);
        if (r && r.then) {
          r.then(() => {
            isAutoNexting = false;
          }).catch(fallbackReloadSameTarget);
        } else {
          isAutoNexting = false;
        }
      } catch(e) {
        fallbackReloadSameTarget();
      }
      setTimeout(() => { if (isAutoNexting) fallbackReloadSameTarget(); }, 3500);
      return;
    }
    fallbackReloadSameTarget();
  }

  // V260: Manual NEXT TAPE uses shuffle-bag + widget.load() when ready (keeps mobile autoplay unlocked), with iframe src fallback.
  function playNext(autoplay){
    const nextIdx = pickNextIdx();
    const nTape = TAPES[nextIdx];
    isAutoNexting = false;
    pendingPlay = false;
    if (playFallbackTimer) { clearTimeout(playFallbackTimer); playFallbackTimer = null; }
    lastSwitchAt = Date.now();
    if (widget && widgetReady && widget.load && autoplay) {
      openPlayer();
      currentIdx = nextIdx; currentTape = nTape;
      stopPosTimer();
      lastKnownPos = 0; pendingSeek = 0; seekRetryCount = 0; tapeDuration = 0;
      try { localStorage.setItem('mcd_fresh_tape_pos', '0'); } catch(e){}
      try { localStorage.setItem('mcd_fresh_tape_id', currentTape.id); localStorage.setItem('mcd_fresh_paused_at', '0'); } catch(e){}
      isPlaying = true; setMarquee(); startPosTimer();
      loadedTapeId = nTape.id;
      const fallbackReload = () => {
        widget = null; widgetReady = false; isBinding = false;
        if (iframe) iframe.setAttribute('src', tapeSrc(currentTape, true));
      };
      try {
        const r = widget.load(nTape.feed, true);
        if (r && r.then) r.then(()=>{}).catch(fallbackReload);
      } catch(e) {
        fallbackReload();
      }
      return;
    }
    currentIdx = nextIdx; currentTape = nTape;
    stopPosTimer();
    lastKnownPos = 0; pendingSeek = 0; seekRetryCount = 0; tapeDuration = 0;
    try { localStorage.setItem('mcd_fresh_tape_pos', '0'); } catch(e){}
    try { localStorage.setItem('mcd_fresh_tape_id', currentTape.id); localStorage.setItem('mcd_fresh_paused_at', '0'); } catch(e){}
    isPlaying = !!autoplay; setMarquee();
    if (autoplay) startPosTimer();
    widget = null; widgetReady = false; isBinding = false;
    loadedTapeId = currentTape.id;
    if (iframe) iframe.setAttribute('src', tapeSrc(currentTape, autoplay));
    openPlayer();
  }

  if (nextBtn) nextBtn.addEventListener('click', () => { playNext(true); });
  if (ejectBtn) ejectBtn.addEventListener('click', () => {
    pendingPlay = false;
    if (playFallbackTimer) { clearTimeout(playFallbackTimer); playFallbackTimer = null; }
    syncPosFromTimer(); stopPosTimer();
    if (lastKnownPos > 0) savePosition(lastKnownPos, Date.now());
    isPlaying = false; setMarquee();
    pendingSeek = lastKnownPos;
    if (widget && widgetReady) {
      try { const r = widget.pause(); if (r && r.then) r.then(()=>{}).catch(()=>{}); } catch(e){}
    } else {
      widget = null; widgetReady = false; isBinding = false;
      if (iframe) iframe.setAttribute('src', tapeSrc(currentTape, false));
    }
    player.classList.remove('show');
    try{ document.body.classList.remove('mcd-player-open'); }catch(e){}
    setMarquee();
  });
  // V229: FIRE IT UP opens the deck so the visitor taps Mixcloud's highlighted play button; once unlocked, it toggles pause/play.
  if (fireBtn) fireBtn.addEventListener('click', () => { if (!player.classList.contains('show')) { openPlayer(); return; } if (isPlaying) pauseCurrent(); else if (hasUnlockedAudio) playCurrent(); });

  function persistNow(){
    syncPosFromTimer();
    if (lastKnownPos > 0) savePosition(lastKnownPos, Date.now());
  }
  setInterval(() => { if (isPlaying) persistNow(); }, 2000);
  window.addEventListener('beforeunload', persistNow);
  window.addEventListener('pagehide', persistNow);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persistNow(); });

  // V264: Desktop-only draggable player (drag by header, ignore buttons)
  const playerHead = player.querySelector('.mcd-player-head');
  if (playerHead) {
    let isDragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    function resetDragOnMobile() {
      if (window.innerWidth <= 768) {
        player.style.left = '';
        player.style.top = '';
        player.style.right = '';
        player.style.bottom = '';
        player.classList.remove('is-dragging');
        isDragging = false;
      } else if (player.style.left && player.style.top) {
        const rect = player.getBoundingClientRect();
        const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
        const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
        const clampedLeft = Math.min(Math.max(8, parseFloat(player.style.left)), maxLeft);
        const clampedTop = Math.min(Math.max(8, parseFloat(player.style.top)), maxTop);
        player.style.left = clampedLeft + 'px';
        player.style.top = clampedTop + 'px';
      }
    }

    playerHead.addEventListener('pointerdown', (e) => {
      if (window.innerWidth <= 768) return;
      if (e.button !== 0) return;
      if (e.target.closest('button, a, input')) return;
      const rect = player.getBoundingClientRect();
      isDragging = true;
      dragOffsetX = e.clientX - rect.left;
      dragOffsetY = e.clientY - rect.top;
      player.style.left = rect.left + 'px';
      player.style.top = rect.top + 'px';
      player.style.right = 'auto';
      player.style.bottom = 'auto';
      player.classList.add('is-dragging');
      try { playerHead.setPointerCapture(e.pointerId); } catch(err){}
      e.preventDefault();
    });

    playerHead.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const rect = player.getBoundingClientRect();
      const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
      const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
      const nextLeft = Math.min(Math.max(8, e.clientX - dragOffsetX), maxLeft);
      const nextTop = Math.min(Math.max(8, e.clientY - dragOffsetY), maxTop);
      player.style.left = nextLeft + 'px';
      player.style.top = nextTop + 'px';
    });

    function endDrag(e) {
      if (!isDragging) return;
      isDragging = false;
      player.classList.remove('is-dragging');
      try { if (e && e.pointerId != null) playerHead.releasePointerCapture(e.pointerId); } catch(err){}
    }

    playerHead.addEventListener('pointerup', endDrag);
    playerHead.addEventListener('pointercancel', endDrag);
    window.addEventListener('resize', resetDragOnMobile);
  }

  // === V301: APE TAPE CRATE + COVER LIGHTBOX ===
  const crateList = document.getElementById('mcd-crate-list');
  const cratePill = document.getElementById('mcd-crate-pill');
  const lightbox = document.getElementById('mcd-lightbox');
  const lbImg = document.getElementById('mcd-lb-img');
  const lbTitle = document.getElementById('mcd-lb-title');
  const lbSub = document.getElementById('mcd-lb-sub');
  const lbPlay = document.getElementById('mcd-lb-play');
  let activeLightboxTapeId = null;

  function syncCrateActive() {
    if (!crateList) return;
    crateList.querySelectorAll('.mcd-crate-item').forEach((row) => {
      const tid = row.getAttribute('data-tape-id');
      const isCurrent = currentTape && tid === currentTape.id;
      const isSpinning = isCurrent && isPlaying;
      row.classList.toggle('is-current', !!isCurrent);
      row.classList.toggle('is-spinning', !!isSpinning);
      const lbl = row.querySelector('.mcd-vinyl-lbl');
      if (lbl) {
        lbl.textContent = isSpinning ? 'ON AIR' : 'SPIN';
      }
    });
  }

  function playTapeById(tapeId) {
    const idx = TAPES.findIndex((t) => t.id === tapeId);
    if (idx === -1) return;
    const nTape = TAPES[idx];
    isAutoNexting = false;
    pendingPlay = false;
    if (playFallbackTimer) { clearTimeout(playFallbackTimer); playFallbackTimer = null; }
    lastSwitchAt = Date.now();
    currentIdx = idx;
    currentTape = nTape;
    stopPosTimer();
    lastKnownPos = 0; pendingSeek = 0; seekRetryCount = 0; tapeDuration = 0;
    try { localStorage.setItem('mcd_fresh_tape_pos', '0'); } catch(e){}
    try { localStorage.setItem('mcd_fresh_tape_id', currentTape.id); localStorage.setItem('mcd_fresh_paused_at', '0'); } catch(e){}
    openPlayer();
    loadedTapeId = nTape.id;
    if (widget && widgetReady && widget.load) {
      isPlaying = true; setMarquee(); startPosTimer();
      const fallbackReload = () => {
        widget = null; widgetReady = false; isBinding = false;
        if (iframe) iframe.setAttribute('src', tapeSrc(currentTape, true));
      };
      try {
        const r = widget.load(nTape.feed, true);
        if (r && r.then) r.then(()=>{}).catch(fallbackReload);
      } catch(e) {
        fallbackReload();
      }
      return;
    }
    isPlaying = true; setMarquee(); startPosTimer();
    widget = null; widgetReady = false; isBinding = false;
    if (iframe) iframe.setAttribute('src', tapeSrc(currentTape, true));
  }

  function openLightbox(tape) {
    if (!lightbox || !tape) return;
    activeLightboxTapeId = tape.id;
    if (lbImg) { lbImg.src = tape.cover; lbImg.alt = 'Mix #' + tape.num + ' — ' + tape.title; }
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('mcd-lb-open');
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('mcd-lb-open');
    activeLightboxTapeId = null;
  }

  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target.hasAttribute('data-lb-close')) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('is-open')) closeLightbox();
    });
  }
  if (lbPlay) {
    lbPlay.addEventListener('click', () => {
      const idToPlay = activeLightboxTapeId;
      closeLightbox();
      if (idToPlay) playTapeById(idToPlay);
    });
  }

  if (cratePill) {
    cratePill.textContent = TAPES.length + ' TAPES • ' + (TAPES.length * 2) + ' HRS';
  }
  if (crateList) {
    crateList.innerHTML = '';
    const ordered = TAPES.slice().reverse(); // Newest mix at the top
    ordered.forEach((tape, idx) => {
      const isLatest = idx === 0;
      const item = document.createElement('div');
      item.className = 'mcd-crate-item' + (isLatest ? ' mcd-crate-item--latest' : '');
      item.setAttribute('role', 'listitem');
      item.setAttribute('data-tape-id', tape.id);

      const thumbBtn = document.createElement('button');
      thumbBtn.type = 'button';
      thumbBtn.className = 'mcd-crate-thumb';
      thumbBtn.setAttribute('aria-label', 'Zoom cover for Mix #' + tape.num + ' ' + tape.title);
      thumbBtn.innerHTML = '<img src="' + tape.cover + '" alt="Mix #' + tape.num + ' cover" loading="' + (isLatest ? 'eager' : 'lazy') + '"><span class="mcd-crate-zoom" aria-hidden="true">⤢</span>';
      thumbBtn.addEventListener('click', () => openLightbox(tape));

      const info = document.createElement('div');
      info.className = 'mcd-crate-info';
      const metaRow = document.createElement('div');
      metaRow.className = 'mcd-crate-meta';
      if (isLatest) {
        const badgeEl = document.createElement('span');
        badgeEl.className = 'mcd-crate-latest-badge';
        badgeEl.textContent = '✦ LATEST DROP';
        metaRow.appendChild(badgeEl);
      }
      const dateEl = document.createElement('span');
      dateEl.className = 'mcd-crate-date';
      dateEl.textContent = tape.date || '';
      metaRow.appendChild(dateEl);
      info.appendChild(metaRow);

      const titleEl = document.createElement('div');
      titleEl.className = 'mcd-crate-title';
      titleEl.textContent = tape.title;
      const subEl = document.createElement('div');
      subEl.className = 'mcd-crate-sub';
      subEl.textContent = tape.sub;
      info.appendChild(titleEl);
      info.appendChild(subEl);

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'mcd-crate-play mcd-crate-vinyl';
      playBtn.setAttribute('aria-label', 'Spin Mix #' + tape.num + ' ' + tape.title + ' in deck');
      playBtn.innerHTML =
        '<svg class="mcd-vinyl-svg" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">' +
          '<circle cx="22" cy="22" r="20.5" fill="#11110f" stroke="#050505" stroke-width="2"/>' +
          '<circle cx="22" cy="22" r="16.5" fill="none" stroke="rgba(240,240,218,0.22)" stroke-width="0.9"/>' +
          '<circle cx="22" cy="22" r="13" fill="none" stroke="rgba(240,240,218,0.18)" stroke-width="0.9"/>' +
          '<path d="M 10 14 A 14.5 14.5 0 0 1 18.5 7.8" fill="none" stroke="rgba(240,240,218,0.55)" stroke-width="1.8" stroke-linecap="round"/>' +
          '<circle class="mcd-vinyl-label" cx="22" cy="22" r="9.5" fill="#CC2D30" stroke="#050505" stroke-width="1.5"/>' +
          '<polygon points="19.5,17.2 28.2,22 19.5,26.8" fill="#F0F0DA"/>' +
        '</svg>' +
        '<span class="mcd-vinyl-lbl">SPIN</span>';
      playBtn.addEventListener('click', () => playTapeById(tape.id));

      item.appendChild(thumbBtn);
      item.appendChild(info);
      item.appendChild(playBtn);
      crateList.appendChild(item);
    });
  }

  // === V305: MERCH "FIRST DIBS" CTA -> SCROLL & FOCUS BACKROOM FORM ===
  const merchDibsBtn = document.getElementById('mcd-merch-dibs');
  if (merchDibsBtn) {
    merchDibsBtn.addEventListener('click', () => {
      const form = document.querySelector('form[name="backroom-howls"]');
      if (!form) return;
      const emailInput = form.querySelector('input[name="email"]');
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      form.classList.remove('is-dibs-flash');
      void form.offsetWidth;
      form.classList.add('is-dibs-flash');
      setTimeout(() => {
        if (emailInput) emailInput.focus({ preventScroll: true });
      }, 450);
    });
  }

  setMarquee();
});


/* === V284: BOPPER'S CHOICE WEEKLY POLL + STAMPED DRAWER === */
(function initBoppersChoicePoll() {
  const card = document.getElementById('vote');
  const grid = document.getElementById('mcd-poll-options');
  const statusEl = document.getElementById('mcd-poll-status');
  const cutoffEl = document.getElementById('mcd-poll-cutoff');
  const cutoffMobEl = document.getElementById('mcd-poll-cutoff-mob');
  const ctaEl = document.getElementById('mcd-poll-cta');
  const toggleBtn = document.getElementById('mcd-poll-toggle');
  if (!card || !grid || !statusEl) return;

  const API_URL = '/.netlify/functions/poll';
  let pollState = {
    pollId: 'ape-tape-06',
    closed: false,
    options: [],
    winnerIds: [],
  };
  let lastPickedId = '';

  function updateCta() {
    if (!ctaEl) return;
    if (card.classList.contains('is-open')) {
      ctaEl.textContent = 'CLOSE';
    } else if (pollState.closed) {
      ctaEl.textContent = 'RESULTS';
    } else if (lastPickedId) {
      ctaEl.textContent = 'LOCKED IN';
    } else {
      ctaEl.textContent = 'VOTE NOW!';
    }
  }

  function setOpen(open) {
    card.classList.toggle('is-open', open);
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    updateCta();
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      setOpen(!card.classList.contains('is-open'));
    });
  }

  function checkHash() {
    if (window.location.hash === '#vote') {
      setOpen(true);
    }
  }
  checkHash();
  window.addEventListener('hashchange', checkHash);

  function voteKey(id) {
    return 'mcd_poll_vote_' + (id || 'default');
  }

  function getSavedVote(id) {
    try { return localStorage.getItem(voteKey(id)) || ''; } catch (e) { return ''; }
  }

  function saveVote(id, optId) {
    try { localStorage.setItem(voteKey(id), optId); } catch (e) {}
  }

  function renderOptions(state, pickedId, reveal) {
    lastPickedId = pickedId || '';
    const cutoffText = state.closed ? 'VOTING CLOSED' : (state.cutoffLabel || 'CUTOFF: SUN 27/12 18:00 EET');
    if (cutoffEl) cutoffEl.textContent = cutoffText;
    if (cutoffMobEl) cutoffMobEl.textContent = cutoffText;
    updateCta();

    card.classList.toggle('is-closed', !!state.closed);
    grid.classList.toggle('is-revealed', !!reveal);

    const pctMap = {};
    (state.options || []).forEach((o) => { pctMap[o.id] = o.pct; });
    const winners = new Set(state.winnerIds || []);

    grid.querySelectorAll('.mcd-poll-opt').forEach((btn) => {
      const optId = btn.getAttribute('data-opt');
      const pct = typeof pctMap[optId] === 'number' ? pctMap[optId] : 0;
      const bar = btn.querySelector('.mcd-poll-bar');
      const pctEl = btn.querySelector('.mcd-poll-pct');

      const isPicked = !!pickedId && pickedId === optId;
      const isWinner = !!state.closed && winners.has(optId);

      btn.disabled = !!(reveal || state.closed);
      btn.classList.remove('is-voting');
      btn.classList.toggle('is-picked', isPicked);
      btn.classList.toggle('is-winner', isWinner);

      if (bar) bar.style.width = reveal ? (pct + '%') : '0%';
      if (pctEl) pctEl.textContent = reveal ? (pct + '%') : '';
    });

    if (state.closed) {
      statusEl.innerHTML = 'WINNER LOCKED ✦ <br class="mcd-mob-br">APE TAPE DROPS MON 28/12';
    } else if (pickedId) {
      statusEl.innerHTML = 'GOT IT, BOPPER ✦ <br class="mcd-mob-br">WINNER LOCKED SUN 27/12 — PLAYS MON 28/12';
    } else if (reveal) {
      statusEl.innerHTML = 'ALREADY VOTED FROM THIS CONNECTION ✦ <br class="mcd-mob-br">WINNER LOCKED SUN 27/12 — PLAYS MON 28/12';
    } else {
      statusEl.innerHTML = 'TAP A 45 TO PICK ✦ <br class="mcd-mob-br">WINNER LOCKED SUN 27/12 — PLAYS MON 28/12';
    }
  }

  async function loadPoll() {
    try {
      const res = await fetch(API_URL, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      pollState = data;
      const saved = getSavedVote(data.pollId);
      const reveal = !!(saved || data.closed);
      renderOptions(data, saved, reveal);
    } catch (e) {
      const saved = getSavedVote(pollState.pollId);
      if (saved) renderOptions(pollState, saved, true);
    }
  }

  grid.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('.mcd-poll-opt');
    if (!btn || btn.disabled || pollState.closed) return;
    const optId = btn.getAttribute('data-opt');
    if (!optId) return;

    btn.classList.add('is-voting');
    grid.querySelectorAll('.mcd-poll-opt').forEach((b) => { b.disabled = true; });
    statusEl.textContent = 'LOCKING IN YOUR PICK...';

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ optionId: optId }),
      });
      const data = await res.json();
      pollState = data;
      if (!data.closed && !data.alreadyVoted) {
        saveVote(data.pollId, optId);
      }
      const picked = data.votedOption || getSavedVote(data.pollId);
      renderOptions(data, picked, true);
    } catch (e) {
      btn.classList.remove('is-voting');
      grid.querySelectorAll('.mcd-poll-opt').forEach((b) => { b.disabled = false; });
      statusEl.textContent = 'SIGNAL HICCUP — TAP AGAIN TO VOTE.';
    }
  });

  loadPoll();
})();

/* === V297: BUILT-IN EN | GR LANGUAGE TOGGLE (HEADERS STAY ENGLISH, BODY SWAPS TO GREEK) === */
(function () {
  const STORAGE_KEY = 'mcd_lang';

  // Edit any Greek line below — keep the quotes intact and save!
  const GR_MAP = {
    // Poll Subtitles & Cutoff
    '.mcd-pw-kicker': 'ΕΣΥ ΔΙΑΛΕΓΕΙΣ ΤΟ APE TAPE ΤΗΣ ΔΕΥ 28/12',
    '.mcd-pw-drawer-kicker': 'ΕΣΥ ΔΙΑΛΕΓΕΙΣ ΤΟ APE TAPE ΤΗΣ ΔΕΥ 28/12 ✦',
    '#mcd-poll-cutoff': 'ΛΗΞΗ: ΚΥΡ 27/12 18:00',
    '#mcd-poll-cutoff-mob': 'ΛΗΞΗ: ΚΥΡ 27/12 18:00',
    '.mcd-poll-opt[data-opt="last-call"] .mcd-poll-sub': 'ΦΙΝΑΛΕ 2026 • ΔΥΝΑΤΟ ROCKABILLY & R&R',
    '.mcd-poll-opt[data-opt="chrome-asphalt"] .mcd-poll-sub': 'HOT ROD, ΚΟΝΤΡΕΣ & ΕΠΑΝΑΣΤΑΤΙΚΟ ROCKABILLY',
    '.mcd-poll-opt[data-opt="tears-blues"] .mcd-poll-sub': 'DOO-WOP, BLUES ΤΟΥ ΔΡΟΜΟΥ & STROLLS',
    '.mcd-poll-opt[data-opt="leather-slap"] .mcd-poll-sub': '80s NEO-ROCKABILLY & ΜΟΝΤΕΡΝΑ STOMPERS',

    // Ape Tape Crate Details (Header stays English)
    '#mcd-crate-prompt': 'ΠΑΤΑ ΤΟ ΕΞΩΦΥΛΛΟ ΓΙΑ ΖΟΥΜ • ΠΑΤΑ ΤΟ 45ΑΡΙ',
    '.mcd-crate-latest-badge': '✦ ΝΕΑ ΚΑΣΕΤΑ',
    '#mcd-lb-play': '▶︎ ΦΟΡΤΩΣΕ ΣΤΟ DECK',
    '.mcd-merch-pill': 'ΠΡΩΤΗ ΚΥΚΛΟΦΟΡΙΑ • ΕΡΧΕΤΑΙ',
    '.mcd-merch-copy': 'Δοκιμάζουμε την πρώτη παρτίδα — βαριά t-shirts, tote bags, κούπες & κεντητά ραφτά. Ανοίγουμε μόλις εγκρίνουμε τα δείγματα.',
    '#mcd-merch-dibs': 'ΘΕΣ ΠΡΩΤΟΣ ΝΕΑ; ΣΤΕΙΛΕ ΜΗΝΥΜΑ →',
    '.mcd-merch-foot': 'MCD ✦ EST. 2026 • ΑΘΗΝΑ — ΠΡΩΤΗ ΠΑΡΤΙΔΑ',
    '.mcd-gig-stub-line': '<span class="mcd-star-red">✦</span> 2ΩΡΕΣ ΥΠΟΓΕΙΕΣ ΚΑΣΕΤΕΣ • ΧΩΡΙΣ ΑΛΓΟΡΙΘΜΟΥΣ • ΜΟΝΟ ΒΙΝΥΛΙΟ <span class="mcd-star-red">✦</span>',
    '.mcd-card--gig .mcd-card-note': 'ΑΥΘΕΝΤΙΚΟ ROCK & ROLL • ΧΩΡΙΣ ΣΥΝΔΡΟΜΕΣ • ΜΟΝΟ ΗΧΟΣ ΚΑΣΕΤΑΣ',

    // Zine Intro & 6 Grid Descriptions (Headers stay English)
    '.mcd-zine-intro .mcd-card-text': 'Μεταμεσονύχτια ουρλιαχτά, αφίσες live, Teddy Boy gear & σημειώσεις υπογείου. Τα Ape Tapes παίζουν ήδη — το 24/7 stream & το πλήρες zine έρχονται Άνοιξη 2027.<span class="mcd-zine-skull"> 💀</span>',
    '.mcd-grid-2 > :nth-child(1) .mcd-mini-desc': 'Σημειώσεις από το υπόγειο, αφιερώματα, συνεντεύξεις & χαμένες κασέτες',
    '.mcd-grid-2 > :nth-child(2) .mcd-mini-desc': 'All-nighters, live μπάντες, πάρτι & φεστιβάλ σε όλη την Ελλάδα.',
    '.mcd-grid-2 > :nth-child(3) .mcd-mini-desc': 'Παλιά άρθρα, live, mixtapes & εκπομπές — ψάξε στο αρχείο',
    '.mcd-grid-2 > :nth-child(4) .mcd-mini-desc': 'Ραφτά, t-shirts, καπέλα & μελάνι — η καβάτζα των Mad Cats',
    '.mcd-grid-2 > :nth-child(5) .mcd-mini-desc': '4 θέματα, λήξη Κυρ 27/12 — ψήφισε τώρα',
    '.mcd-grid-2 > :nth-child(6) .mcd-mini-desc': 'Αφιερώσεις, κουβέντα & ουρλιαχτά — το στέκι των αυθεντικών rock & roll animals',

    // Support / Backroom Form Body (Headers stay English)
    '.mcd-support-text': 'Το σήμα του υπογείου καίει γράσο, καπνό & μεταχειρισμένες κασέτες. Μπάντες, DJs, γραφιάδες & rockers — έχετε κομμάτι, live ή ιδέα; Στείλτε μήνυμα κάτω, μπείτε στην παρέα ή ρίξτε ένα κέρμα στο jukebox.',
    '.mcd-submit-btn': 'ΦΥΓΑΜΕ 💀',
    '.mcd-form-note': 'χωρίς spam, χωρίς λίστες, μόνο υπόγειο σήμα. διαβάζω κάθε μήνυμα.',

    // QR Subtext, Ko-fi Subtext & Footer
    '.mcd-qr-sub': 'ΣΚΑΝΑΡΕ ΓΙΑ ΝΑ ΠΙΑΣΕΙΣ ΤΟ ΥΠΟΓΕΙΟ ΣΗΜΑ',
    '.mcd-qr-micro': 'ΧΩΡΙΣ APP · ΑΠΛΑ ΠΑΤΑ PLAY',
    '.mcd-kofi-sub': 'ΣΤΗΡΙΞΕ ΤΟ MAD CATS DEN ΣΤΟ KO-FI',
    '.mcd-footer-line2-a': 'ΧΑΜΗΛΟ ΤΑΒΑΝΙ • ΤΕΡΜΑ ΕΝΤΑΣΗ',
  };

  // Gig bio paragraphs in Greek (use <br><br> for line breaks)
  const GR_BIO_HTML =
    'Οι 3HC είναι μια ελληνική rockabilly μπάντα με ωμό, εκρηκτικό rock \'n\' roll που μπλέκει blues, country και vintage επιρροές.<br><br>' +
    'Φτιαγμένοι το 2024 από έμπειρους μουσικούς της εγχώριας σκηνής, βγάζουν δυνατό live ήχο και αυθεντικό rockabilly νεύρο.<br><br>' +
    'Οι πρόσφατες live studio ηχογραφήσεις τους αποτυπώνουν ακριβώς αυτό που είναι στη σκηνή — δεμένοι, δυναμικοί και γεμάτοι ενέργεια.';

  // Form input placeholders in Greek
  const GR_PLACEHOLDERS = {
    'input[name="email"]': 'ΤΟ EMAIL ΣΟΥ — ΘΑ ΣΟΥ ΑΠΑΝΤΗΣΩ.',
    'textarea[name="message"]': 'ΕΧΕΙΣ ΚΟΜΜΑΤΙ, LIVE Ή ΘΕΣ ΝΑ ΚΑΝΟΥΜΕ ΦΑΣΑΡΙΑ; ΓΡΑΨΤΟ ΕΔΩ...',
  };

  const EN_CACHE = {};
  const EN_PH_CACHE = {};
  let EN_BIO_CACHE = null;

  function cacheEnglish() {
    Object.keys(GR_MAP).forEach((sel) => {
      const el = document.querySelector(sel);
      if (el && !(sel in EN_CACHE)) {
        EN_CACHE[sel] = el.innerHTML;
      }
    });
    Object.keys(GR_PLACEHOLDERS).forEach((sel) => {
      const el = document.querySelector(sel);
      if (el && !(sel in EN_PH_CACHE)) {
        EN_PH_CACHE[sel] = el.getAttribute('placeholder') || '';
      }
    });
    const bioEl = document.getElementById('mcd-gig-bio');
    if (bioEl && EN_BIO_CACHE === null) {
      EN_BIO_CACHE = bioEl.innerHTML;
    }
  }

  function translateDynamicPollText(lang) {
    const cta = document.getElementById('mcd-poll-cta');
    if (cta) {
      const t = cta.textContent.trim();
      const mapToGr = { 'VOTE NOW!': 'ΨΗΦΙΣΕ!', 'CLOSE': 'ΚΛΕΙΣΕ', 'LOCKED IN': 'ΚΛΕΙΔΩΣΕ', 'RESULTS': 'ΑΠΟΤΕΛΕΣΜΑΤΑ' };
      const mapToEn = { 'ΨΗΦΙΣΕ!': 'VOTE NOW!', 'ΚΛΕΙΣΕ': 'CLOSE', 'ΚΛΕΙΔΩΣΕ': 'LOCKED IN', 'ΑΠΟΤΕΛΕΣΜΑΤΑ': 'RESULTS' };
      if (lang === 'el' && mapToGr[t]) cta.textContent = mapToGr[t];
      if (lang === 'en' && mapToEn[t]) cta.textContent = mapToEn[t];
    }
    const status = document.getElementById('mcd-poll-status');
    if (status) {
      if (lang === 'el' && status.textContent.includes('TAP A 45')) {
        status.innerHTML = 'ΠΑΤΑ ΕΝΑ 45ΑΡΙ ΓΙΑ ΨΗΦΟ ✦ <br class="mcd-mob-br">ΝΙΚΗΤΗΣ ΚΥΡ 27/12 — ΠΑΙΖΕΙ ΔΕΥ 28/12';
      } else if (lang === 'en' && status.textContent.includes('ΠΑΤΑ ΕΝΑ 45ΑΡΙ')) {
        status.innerHTML = 'TAP A 45 TO PICK ✦ <br class="mcd-mob-br">WINNER LOCKED SUN 27/12 — PLAYS MON 28/12';
      }
    }
  }

  function applyLang(lang) {
    cacheEnglish();
    const isGr = lang === 'el';
    document.documentElement.setAttribute('lang', isGr ? 'el' : 'en');

    Object.keys(GR_MAP).forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      el.innerHTML = isGr ? GR_MAP[sel] : (EN_CACHE[sel] ?? el.innerHTML);
    });

    Object.keys(GR_PLACEHOLDERS).forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      el.setAttribute('placeholder', isGr ? GR_PLACEHOLDERS[sel] : (EN_PH_CACHE[sel] ?? ''));
    });

    const bioEl = document.getElementById('mcd-gig-bio');
    if (bioEl) {
      bioEl.innerHTML = isGr ? GR_BIO_HTML : (EN_BIO_CACHE ?? bioEl.innerHTML);
    }

    translateDynamicPollText(lang);

    const btn = document.getElementById('mcd-lang-toggle');
    if (btn) {
      btn.querySelectorAll('.mcd-lang-opt').forEach((opt) => {
        opt.classList.toggle('is-active', opt.dataset.lang === lang);
      });
    }

    try { localStorage.setItem(STORAGE_KEY, lang); } catch (_) {}
  }

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('mcd-lang-toggle');
    if (!btn) return;

    let saved = 'en';
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v === 'el' || v === 'en') saved = v;
    } catch (_) {}

    setTimeout(() => applyLang(saved), 0);

    let bubbleTimer = null;
    function setCatBubble(show) {
      const bubble = document.getElementById('mcd-cat-bubble');
      if (!bubble) return;
      if (bubbleTimer) {
        clearTimeout(bubbleTimer);
        bubbleTimer = null;
      }
      if (show) {
        bubble.classList.add('is-visible');
        bubble.setAttribute('aria-hidden', 'false');
        bubbleTimer = setTimeout(() => {
          bubble.classList.remove('is-visible');
          bubble.setAttribute('aria-hidden', 'true');
        }, 11000);
      } else {
        bubble.classList.remove('is-visible');
        bubble.setAttribute('aria-hidden', 'true');
      }
    }

    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('lang') === 'el' ? 'el' : 'en';
      const next = current === 'el' ? 'en' : 'el';
      applyLang(next);
      setCatBubble(next === 'el');
    });
  });
})();