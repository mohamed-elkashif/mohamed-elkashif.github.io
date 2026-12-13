'use strict';

/* ================= استوديو الكاشف — المرحلة ١ =================
   محرك صوت على Web Audio API، كل المعالجة على الجهاز.
   لا سيرفر، لا تتبع، لا إعلانات.
   ============================================================ */

var EQ_FREQS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
var TRACK_COUNT = 4;

var S = {
  ctx: null, master: null, metroGain: null,
  tracks: [], sel: 0,
  bpm: 100, beatsPerBar: 4,
  metroOn: false, beat: 0, nextNote: 0, timer: null,
  playing: false, sources: [], playStart: 0, playDur: 0, raf: null,
  rec: null, recording: false, monitor: false,
  workletReady: false, projectName: 'مشروع ١', projectId: null
};

/* ---------------- helpers ---------------- */
function $(id) { return document.getElementById(id); }
function toast(msg) {
  var t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
}
function fmt(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  var m = Math.floor(sec / 60), s = sec - m * 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

function newTrack(i) {
  return {
    name: 'مسار ' + (i + 1), buffer: null, peaks: null, canvas: null,
    gain: 0.9, pan: 0, mute: false, solo: false, armed: i === 0,
    trimStart: 0, trimEnd: 0,
    fx: { eq: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], bass: 0, echoTime: 0.25, echoFb: 0.25, echoMix: 0, width: 1, limiter: true }
  };
}

/* ---------------- audio context ---------------- */
function ensureCtx() {
  if (S.ctx) {
    if (S.ctx.state === 'suspended') S.ctx.resume();
    return S.ctx;
  }
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { toast('المتصفح ده مش بيدعم Web Audio'); return null; }
  S.ctx = new AC({ latencyHint: 'interactive' });
  S.master = S.ctx.createGain(); S.master.gain.value = 1; S.master.connect(S.ctx.destination);
  S.metroGain = S.ctx.createGain(); S.metroGain.gain.value = 0.8; S.metroGain.connect(S.ctx.destination);
  showLatency();
  return S.ctx;
}
function showLatency() {
  if (!S.ctx) return;
  var base = S.ctx.baseLatency || 0;
  var out = (typeof S.ctx.outputLatency === 'number') ? S.ctx.outputLatency : 0;
  var txt;
  if (out > 0) txt = 'تأخير الخرج على جهازك: ' + Math.round(out * 1000) + ' ms';
  else if (base > 0) txt = 'تأخير المعالجة: ' + Math.round(base * 1000) + ' ms (الخرج مش متاح على المتصفح ده)';
  else txt = 'الجهاز مش بيبلّغ عن التأخير';
  $('latency').textContent = txt + ' · ' + Math.round(S.ctx.sampleRate) + ' Hz';
}

/* ---------------- effect chain (يستخدم للعب والتصدير) ---------------- */
function buildChain(ctx, tr) {
  var input = ctx.createGain();
  input.channelCount = 2; input.channelCountMode = 'explicit'; input.channelInterpretation = 'speakers';
  var node = input;

  if (ctx.createStereoPanner) {
    var pan = ctx.createStereoPanner();
    pan.pan.value = clamp(tr.pan, -1, 1);
    node.connect(pan); node = pan;
  }

  for (var i = 0; i < EQ_FREQS.length; i++) {
    var b = ctx.createBiquadFilter();
    b.type = 'peaking'; b.frequency.value = EQ_FREQS[i]; b.Q.value = 1;
    b.gain.value = tr.fx.eq[i] || 0;
    node.connect(b); node = b;
  }

  var bass = ctx.createBiquadFilter();
  bass.type = 'lowshelf'; bass.frequency.value = 120; bass.gain.value = tr.fx.bass || 0;
  node.connect(bass); node = bass;

  var dry = ctx.createGain(), wet = ctx.createGain(), sum = ctx.createGain();
  var delay = ctx.createDelay(2), fb = ctx.createGain();
  dry.gain.value = 1;
  wet.gain.value = tr.fx.echoMix || 0;
  delay.delayTime.value = clamp(tr.fx.echoTime || 0.25, 0.02, 2);
  fb.gain.value = clamp(tr.fx.echoFb || 0, 0, 0.85);
  node.connect(dry); dry.connect(sum);
  node.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(sum);
  node = sum;

  var width = (typeof tr.fx.width === 'number') ? tr.fx.width : 1;
  var split = ctx.createChannelSplitter(2);
  var mid = ctx.createGain(), side = ctx.createGain();
  var lMid = ctx.createGain(), rMid = ctx.createGain(), lSide = ctx.createGain(), rSide = ctx.createGain();
  lMid.gain.value = 0.5; rMid.gain.value = 0.5;
  lSide.gain.value = 0.5 * width; rSide.gain.value = -0.5 * width;
  var merge = ctx.createChannelMerger(2);
  node.connect(split);
  split.connect(lMid, 0); split.connect(rMid, 1);
  split.connect(lSide, 0); split.connect(rSide, 1);
  lMid.connect(mid); rMid.connect(mid);
  lSide.connect(side); rSide.connect(side);
  mid.connect(merge, 0, 0); side.connect(merge, 0, 0);
  mid.connect(merge, 0, 1); side.connect(merge, 0, 1);
  node = merge;

  if (tr.fx.limiter) {
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -6; comp.knee.value = 0; comp.ratio.value = 20;
    comp.attack.value = 0.003; comp.release.value = 0.25;
    node.connect(comp); node = comp;
  }

  var out = ctx.createGain();
  node.connect(out);
  return { input: input, out: out };
}

function effectiveGain(tr, soloAny) {
  if (tr.mute) return 0;
  if (soloAny && !tr.solo) return 0;
  return clamp(tr.gain, 0, 1.5);
}

function projectDuration() {
  var d = 0;
  for (var i = 0; i < S.tracks.length; i++) {
    var tr = S.tracks[i];
    if (!tr.buffer) continue;
    var len = (tr.trimEnd || 0) - (tr.trimStart || 0);
    if (len > d) d = len;
  }
  return d;
}

/* ---------------- transport ---------------- */
function stopPlayback(silent) {
  S.sources.forEach(function (s) { try { s.stop(); } catch (e) { } try { s.disconnect(); } catch (e) { } });
  S.sources = [];
  S.playing = false;
  if (S.raf) { cancelAnimationFrame(S.raf); S.raf = null; }
  if (!silent) $('time').textContent = fmt(0);
}

function play() {
  if (S.recording) return;
  var ctx = ensureCtx(); if (!ctx) return;
  stopPlayback(true);
  var dur = projectDuration();
  if (dur <= 0) { toast('سجّل حاجة أو دوّس «نغمة تجريبية» الأول'); return; }
  var t0 = ctx.currentTime + 0.08;
  var soloAny = S.tracks.some(function (t) { return t.solo; });
  S.tracks.forEach(function (tr) {
    if (!tr.buffer) return;
    var len = tr.trimEnd - tr.trimStart;
    if (len <= 0.01) return;
    var g = ctx.createGain(); g.gain.value = effectiveGain(tr, soloAny);
    var chain = buildChain(ctx, tr);
    var src = ctx.createBufferSource(); src.buffer = tr.buffer;
    src.connect(g); g.connect(chain.input); chain.out.connect(S.master);
    src.start(t0, tr.trimStart, len);
    S.sources.push(src);
  });
  S.playing = true; S.playStart = t0; S.playDur = dur;
  tickPlayhead();
}

function tickPlayhead() {
  if (!S.playing) return;
  var el = S.ctx.currentTime - S.playStart;
  if (el < 0) el = 0;
  $('time').textContent = fmt(el);
  if (el >= S.playDur) { stopPlayback(true); $('time').textContent = fmt(S.playDur); return; }
  S.raf = requestAnimationFrame(tickPlayhead);
}

/* ---------------- recording ---------------- */
var REC_WORKLET = "class RecProc extends AudioWorkletProcessor{" +
  "process(inputs){var ch=inputs[0]&&inputs[0][0];if(ch){this.port.postMessage(ch.slice(0));}return true;}}" +
  "registerProcessor('rec-proc',RecProc);";

async function startRecording() {
  if (S.recording) return;
  var ctx = ensureCtx(); if (!ctx) return;
  var tr = S.tracks[S.sel];
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast('المتصفح مش بيسمح بالتسجيل. افتح الصفحة في Chrome أو Safari حديث.'); return;
  }
  var stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }
    });
  } catch (err) {
    toast('مرفوض إذن الميكروفون. لازم تسمح للموقع باستخدام المايك.');
    return;
  }
  stopPlayback(true);
  var src = ctx.createMediaStreamSource(stream);
  var chunks = [], node = null, kind = '';
  if (ctx.audioWorklet) {
    try {
      if (!S.workletReady) {
        var url = URL.createObjectURL(new Blob([REC_WORKLET], { type: 'application/javascript' }));
        await ctx.audioWorklet.addModule(url);
        S.workletReady = true;
      }
      node = new AudioWorkletNode(ctx, 'rec-proc');
      node.port.onmessage = function (e) { chunks.push(new Float32Array(e.data)); };
      kind = 'worklet';
    } catch (err) { node = null; }
  }
  if (!node) {
    node = ctx.createScriptProcessor(4096, 1, 1);
    node.onaudioprocess = function (e) { chunks.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
    kind = 'script';
  }
  var sink = ctx.createGain(); sink.gain.value = 0;
  src.connect(node); node.connect(sink); sink.connect(ctx.destination);

  var analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
  src.connect(analyser);
  var buf = new Float32Array(analyser.fftSize);

  var chain = null, monGain = null;
  if (S.monitor) {
    chain = buildChain(ctx, tr);
    monGain = ctx.createGain(); monGain.gain.value = effectiveGain(tr, false);
    src.connect(monGain); monGain.connect(chain.input); chain.out.connect(S.master);
  }

  S.rec = { stream: stream, src: src, node: node, sink: sink, analyser: analyser, chunks: chunks, kind: kind, tr: tr, chain: chain, monGain: monGain };
  S.recording = true;
  $('btnRec').classList.add('on');
  $('btnRec').textContent = '■ إيقاف التسجيل';
  var t0 = ctx.currentTime;
  S.rec.t0 = t0;

  (function meter() {
    if (!S.recording || !S.rec) return;
    analyser.getFloatTimeDomainData(buf);
    var peak = 0;
    for (var i = 0; i < buf.length; i++) { var v = Math.abs(buf[i]); if (v > peak) peak = v; }
    $('meterFill').style.width = Math.min(100, peak * 130) + '%';
    $('time').textContent = fmt(S.ctx.currentTime - t0);
    requestAnimationFrame(meter);
  })();
}

function stopRecording() {
  if (!S.recording || !S.rec) return;
  var r = S.rec;
  S.recording = false; S.rec = null;
  $('btnRec').classList.remove('on');
  $('btnRec').textContent = '● تسجيل';
  $('meterFill').style.width = '0%';
  try { r.node.port && (r.node.port.onmessage = null); } catch (e) { }
  try { r.node.onaudioprocess = null; } catch (e) { }
  try { r.src.disconnect(); r.node.disconnect(); r.sink.disconnect(); } catch (e) { }
  if (r.chain) { try { r.monGain.disconnect(); } catch (e) { } }
  r.stream.getTracks().forEach(function (t) { t.stop(); });

  var total = 0;
  r.chunks.forEach(function (c) { total += c.length; });
  if (total < 2000) { toast('التسجيل قصير جدًا، جرّب تاني'); return; }
  var pcm = new Float32Array(total), off = 0;
  r.chunks.forEach(function (c) { pcm.set(c, off); off += c.length; });

  var buffer = S.ctx.createBuffer(1, total, S.ctx.sampleRate);
  buffer.copyToChannel(pcm, 0);

  var tr = r.tr;
  tr.buffer = buffer;
  tr.trimStart = 0; tr.trimEnd = buffer.duration;
  computePeaks(tr);
  renderTracks();
  toast('تم التسجيل: ' + fmt(buffer.duration));
}

function computePeaks(tr) {
  if (!tr.buffer) { tr.peaks = null; return; }
  var data = tr.buffer.getChannelData(0);
  var buckets = 900, step = Math.floor(data.length / buckets) || 1, peaks = [];
  for (var i = 0; i < buckets; i++) {
    var start = i * step, end = Math.min(data.length, start + step), mx = 0;
    for (var j = start; j < end; j++) { var v = Math.abs(data[j]); if (v > mx) mx = v; }
    peaks.push(mx);
  }
  tr.peaks = peaks;
}

/* ---------------- metronome ---------------- */
function click(time, accent) {
  var ctx = S.ctx;
  var o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'square';
  o.frequency.value = accent ? 1600 : 1040;
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.3, time + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);
  o.connect(g); g.connect(S.metroGain);
  o.start(time); o.stop(time + 0.09);
}
function metroStart() {
  var ctx = ensureCtx(); if (!ctx) return;
  S.metroOn = true; S.beat = 0; S.nextNote = ctx.currentTime + 0.12;
  S.timer = setInterval(metroTick, 25);
  $('btnMetro').textContent = 'إيقاف المترونوم';
  $('btnMetro').classList.add('primary');
}
function metroStop() {
  S.metroOn = false;
  if (S.timer) { clearInterval(S.timer); S.timer = null; }
  $('btnMetro').textContent = 'تشغيل المترونوم';
  $('btnMetro').classList.remove('primary');
  paintBeat(-1);
}
function metroTick() {
  var spb = 60 / S.bpm;
  while (S.nextNote < S.ctx.currentTime + 0.12) {
    var b = S.beat, at = S.nextNote;
    click(at, b % S.beatsPerBar === 0);
    (function (beat) {
      setTimeout(function () { paintBeat(beat); }, Math.max(0, (at - S.ctx.currentTime) * 1000));
    })(b);
    S.beat++; S.nextNote += spb;
  }
}
function paintBeat(b) {
  var bar = $('beatBar'), info = $('barInfo');
  bar.innerHTML = '';
  for (var i = 0; i < S.beatsPerBar; i++) {
    var el = document.createElement('i');
    if (i === 0) el.className = 'accent';
    if (b >= 0 && (b % S.beatsPerBar) === i) el.className += ' on';
    bar.appendChild(el);
  }
  if (b >= 0) info.textContent = 'مازورة ' + (Math.floor(b / S.beatsPerBar) + 1) + ' · نقرة ' + ((b % S.beatsPerBar) + 1);
}

/* ---------------- render UI ---------------- */
function renderTracks() {
  var list = $('trackList');
  list.innerHTML = '';
  S.tracks.forEach(function (tr, i) {
    var d = document.createElement('div');
    d.className = 'track' + (i === S.sel ? ' sel' : '');

    var head = document.createElement('div');
    head.className = 'head';
    var nm = document.createElement('span');
    nm.className = 'name'; nm.textContent = tr.name;
    nm.onclick = function () { S.sel = i; renderTracks(); syncFx(); };
    head.appendChild(nm);

    var arm = document.createElement('button');
    arm.type = 'button'; arm.className = 'chip arm' + (tr.armed ? ' on' : ''); arm.textContent = 'REC';
    arm.onclick = function (e) {
      e.stopPropagation();
      S.tracks.forEach(function (t) { t.armed = false; });
      tr.armed = true; S.sel = i; renderTracks(); syncFx();
    };
    head.appendChild(arm);

    var m = document.createElement('button');
    m.type = 'button'; m.className = 'chip' + (tr.mute ? ' on' : ''); m.textContent = 'M';
    m.onclick = function (e) { e.stopPropagation(); tr.mute = !tr.mute; renderTracks(); };
    head.appendChild(m);

    var s = document.createElement('button');
    s.type = 'button'; s.className = 'chip' + (tr.solo ? ' on' : ''); s.textContent = 'S';
    s.onclick = function (e) { e.stopPropagation(); tr.solo = !tr.solo; renderTracks(); };
    head.appendChild(s);

    var len = document.createElement('span');
    len.className = 'len';
    len.textContent = tr.buffer ? fmt(tr.trimEnd - tr.trimStart) : 'فاضي';
    head.appendChild(len);

    var clr = document.createElement('button');
    clr.type = 'button'; clr.className = 'chip'; clr.textContent = 'مسح';
    clr.onclick = function (e) {
      e.stopPropagation();
      tr.buffer = null; tr.peaks = null; tr.trimStart = 0; tr.trimEnd = 0;
      renderTracks();
    };
    head.appendChild(clr);
    d.appendChild(head);

    var cv = document.createElement('canvas');
    cv.className = 'wave';
    d.appendChild(cv);
    tr.canvas = cv;

    var vol = document.createElement('div');
    vol.className = 'fader';
    vol.innerHTML = '<label>مستوى</label>';
    var vr = document.createElement('input');
    vr.type = 'range'; vr.min = '0'; vr.max = '1.2'; vr.step = '0.01'; vr.value = String(tr.gain);
    var vv = document.createElement('span'); vv.className = 'val'; vv.textContent = Math.round(tr.gain * 100) + '%';
    vr.oninput = function () { tr.gain = parseFloat(vr.value); vv.textContent = Math.round(tr.gain * 100) + '%'; };
    vol.appendChild(vr); vol.appendChild(vv);
    d.appendChild(vol);

    var pn = document.createElement('div');
    pn.className = 'fader';
    pn.innerHTML = '<label>يمين/شمال</label>';
    var pr = document.createElement('input');
    pr.type = 'range'; pr.min = '-1'; pr.max = '1'; pr.step = '0.02'; pr.value = String(tr.pan);
    var pv = document.createElement('span'); pv.className = 'val';
    pv.textContent = tr.pan === 0 ? 'وسط' : (tr.pan < 0 ? 'شمال ' + Math.round(-tr.pan * 100) : 'يمين ' + Math.round(tr.pan * 100));
    pr.oninput = function () {
      tr.pan = parseFloat(pr.value);
      pv.textContent = tr.pan === 0 ? 'وسط' : (tr.pan < 0 ? 'شمال ' + Math.round(-tr.pan * 100) : 'يمين ' + Math.round(tr.pan * 100));
    };
    pn.appendChild(pr); pn.appendChild(pv);
    d.appendChild(pn);

    list.appendChild(d);
    attachWaveDrag(tr);
    setTimeout(function () { drawWave(tr); }, 0);
  });
}

function drawWave(tr) {
  var cv = tr.canvas; if (!cv) return;
  var rect = cv.getBoundingClientRect();
  var dpr = window.devicePixelRatio || 1;
  var w = Math.max(80, Math.round(rect.width)), h = 64;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  var g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#16301A'; g.fillRect(0, 0, w, h);
  if (!tr.peaks || !tr.peaks.length) {
    g.fillStyle = 'rgba(169,196,107,.35)';
    g.font = '11px sans-serif'; g.textAlign = 'center';
    g.fillText('مفيش صوت على المسار ده', w / 2, h / 2 + 4);
    return;
  }
  var dur = tr.buffer.duration || 1;
  var x0 = (tr.trimStart / dur) * w, x1 = (tr.trimEnd / dur) * w;
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.fillRect(0, 0, x0, h); g.fillRect(x1, 0, w - x1, h);

  var n = tr.peaks.length, bw = w / n;
  for (var i = 0; i < n; i++) {
    var x = i * bw, amp = tr.peaks[i] * (h / 2) * 0.92;
    var inTrim = (x >= x0 && x <= x1);
    g.fillStyle = inTrim ? '#A9C46B' : 'rgba(169,196,107,.35)';
    g.fillRect(x, h / 2 - amp, Math.max(1, bw * 0.8), Math.max(1, amp * 2));
  }
  g.fillStyle = '#F4F1E8';
  [x0, x1].forEach(function (x) {
    g.fillRect(x - 1, 0, 2, h);
    g.fillRect(x - 5, h / 2 - 9, 10, 18);
  });
  tr._x0 = x0; tr._x1 = x1; tr._w = w;
}

function attachWaveDrag(tr) {
  var cv = tr.canvas; if (!cv) return;
  var drag = null;
  cv.addEventListener('pointerdown', function (e) {
    if (!tr.buffer) return;
    var r = cv.getBoundingClientRect();
    var x = e.clientX - r.left;
    var d0 = Math.abs(x - (tr._x0 || 0)), d1 = Math.abs(x - (tr._x1 || 0));
    drag = (d0 < 18 && d0 <= d1) ? 'start' : (d1 < 18 ? 'end' : null);
    if (!drag) return;
    cv.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var r = cv.getBoundingClientRect();
    var x = clamp(e.clientX - r.left, 0, r.width);
    var t = (x / r.width) * tr.buffer.duration;
    if (drag === 'start') tr.trimStart = clamp(t, 0, tr.trimEnd - 0.05);
    else tr.trimEnd = clamp(t, tr.trimStart + 0.05, tr.buffer.duration);
    drawWave(tr);
  });
  cv.addEventListener('pointerup', function () { drag = null; renderLengths(); });
  cv.addEventListener('pointercancel', function () { drag = null; });
}

function renderLengths() {
  var nodes = document.querySelectorAll('.track .len');
  nodes.forEach(function (n, i) {
    var tr = S.tracks[i]; if (!tr) return;
    n.textContent = tr.buffer ? fmt(tr.trimEnd - tr.trimStart) : 'فاضي';
  });
}

function buildEq() {
  var grid = $('eqGrid');
  grid.innerHTML = '';
  EQ_FREQS.forEach(function (f, i) {
    var band = document.createElement('div');
    band.className = 'band';
    var lab = document.createElement('span');
    lab.textContent = f >= 1000 ? (f / 1000) + 'k' : String(f);
    var r = document.createElement('input');
    r.type = 'range'; r.min = '-12'; r.max = '12'; r.step = '0.5'; r.value = '0';
    r.dataset.band = String(i);
    var v = document.createElement('span');
    v.className = 'val'; v.textContent = '0';
    r.oninput = function () {
      var tr = S.tracks[S.sel];
      tr.fx.eq[i] = parseFloat(r.value);
      v.textContent = (tr.fx.eq[i] > 0 ? '+' : '') + tr.fx.eq[i];
    };
    band.appendChild(lab); band.appendChild(r); band.appendChild(v);
    grid.appendChild(band);
  });
}

function syncFx() {
  var tr = S.tracks[S.sel];
  $('fxTitle').textContent = tr.name;
  var bands = $('eqGrid').querySelectorAll('input[type=range]');
  bands.forEach(function (r, i) {
    r.value = String(tr.fx.eq[i] || 0);
    r.nextElementSibling.textContent = (tr.fx.eq[i] > 0 ? '+' : '') + (tr.fx.eq[i] || 0);
  });
  $('bass').value = String(tr.fx.bass); $('bassV').textContent = tr.fx.bass + ' dB';
  $('echoMix').value = String(tr.fx.echoMix); $('echoMixV').textContent = Math.round(tr.fx.echoMix * 100) + '%';
  $('echoTime').value = String(tr.fx.echoTime); $('echoTimeV').textContent = Math.round(tr.fx.echoTime * 1000) + ' ms';
  $('echoFb').value = String(tr.fx.echoFb); $('echoFbV').textContent = Math.round(tr.fx.echoFb * 100) + '%';
  $('width').value = String(tr.fx.width); $('widthV').textContent = Math.round(tr.fx.width * 100) + '%';
  $('btnLimiter').textContent = 'الليمتر: ' + (tr.fx.limiter ? 'شغال' : 'مقفول');
  $('bpm').value = String(S.bpm);
  $('beats').value = String(S.beatsPerBar);
  $('metroInfo').textContent = S.bpm + ' BPM · ' + S.beatsPerBar + '/4';
}

/* ---------------- export ---------------- */
async function renderMix() {
  var dur = projectDuration();
  if (dur <= 0) throw new Error('مفيش صوت للتصدير');
  var sr = S.ctx ? S.ctx.sampleRate : 48000;
  var off = new OfflineAudioContext(2, Math.ceil(dur * sr) + 128, sr);
  var master = off.createGain(); master.gain.value = 1; master.connect(off.destination);
  var soloAny = S.tracks.some(function (t) { return t.solo; });
  S.tracks.forEach(function (tr) {
    if (!tr.buffer) return;
    var len = tr.trimEnd - tr.trimStart;
    if (len <= 0.01) return;
    var g = off.createGain(); g.gain.value = effectiveGain(tr, soloAny);
    var chain = buildChain(off, tr);
    var src = off.createBufferSource(); src.buffer = tr.buffer;
    src.connect(g); g.connect(chain.input); chain.out.connect(master);
    src.start(0, tr.trimStart, len);
  });
  return await off.startRendering();
}

function encodeWav(buffer) {
  var ch = buffer.numberOfChannels, len = buffer.length, sr = buffer.sampleRate;
  var bytes = 44 + len * ch * 2;
  var ab = new ArrayBuffer(bytes), view = new DataView(ab);
  function str(off, s) { for (var i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); }
  str(0, 'RIFF'); view.setUint32(4, bytes - 8, true); str(8, 'WAVE');
  str(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, ch, true); view.setUint32(24, sr, true);
  view.setUint32(28, sr * ch * 2, true); view.setUint16(32, ch * 2, true); view.setUint16(34, 16, true);
  str(36, 'data'); view.setUint32(40, len * ch * 2, true);
  var offset = 44;
  var chans = [];
  for (var c = 0; c < ch; c++) chans.push(buffer.getChannelData(c));
  for (var i = 0; i < len; i++) {
    for (var c2 = 0; c2 < ch; c2++) {
      var s = clamp(chans[c2][i], -1, 1);
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

function toInt16(f) {
  var a = new Int16Array(f.length);
  for (var i = 0; i < f.length; i++) {
    var s = clamp(f[i], -1, 1);
    a[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return a;
}

function encodeMp3(buffer, kbps) {
  if (typeof lamejs === 'undefined') throw new Error('مكتبة MP3 مش محمّلة');
  var sr = buffer.sampleRate;
  var L = buffer.getChannelData(0);
  var R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L;
  var enc = new lamejs.Mp3Encoder(2, sr, kbps);
  var block = 1152, out = [];
  for (var i = 0; i < L.length; i += block) {
    var l = toInt16(L.subarray(i, Math.min(L.length, i + block)));
    var r = toInt16(R.subarray(i, Math.min(R.length, i + block)));
    var chunk = enc.encodeBuffer(l, r);
    if (chunk.length) out.push(new Uint8Array(chunk));
  }
  var tail = enc.flush();
  if (tail.length) out.push(new Uint8Array(tail));
  return new Blob(out, { type: 'audio/mpeg' });
}

function download(blob, name) {
  if (window.AndroidBridge && window.AndroidBridge.saveAndShare) {
    try {
      var rd = new FileReader();
      rd.onloadend = function () {
        var b64 = String(rd.result).split(',')[1] || '';
        window.AndroidBridge.saveAndShare(b64, name, blob.type || 'application/octet-stream');
      };
      rd.readAsDataURL(blob);
      return;
    } catch (e) { /* fall back to browser download */ }
  }
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
}

async function exportWav() {
  var st = $('exportStatus');
  try {
    st.textContent = 'جاري التحضير...';
    var buf = await renderMix();
    var blob = encodeWav(buf);
    download(blob, (S.projectName || 'kashif-studio') + '.wav');
    st.textContent = 'تم: ' + (blob.size / 1048576).toFixed(1) + ' ميجا WAV · ' + fmt(buf.duration);
  } catch (e) { st.textContent = 'مشكلة: ' + e.message; }
}

async function exportMp3() {
  var st = $('exportStatus');
  try {
    st.textContent = 'جاري الترميز... ممكن ياخد وقت على الموبايل.';
    var buf = await renderMix();
    await new Promise(function (r) { setTimeout(r, 30); });
    var blob = encodeMp3(buf, parseInt($('kbps').value, 10));
    download(blob, (S.projectName || 'kashif-studio') + '.mp3');
    st.textContent = 'تم: ' + (blob.size / 1048576).toFixed(1) + ' ميجا MP3 · ' + fmt(buf.duration);
  } catch (e) { st.textContent = 'مشكلة: ' + e.message; }
}

/* ---------------- projects (IndexedDB) ---------------- */
function idb() {
  return new Promise(function (res, rej) {
    var r = indexedDB.open('kashif-studio', 1);
    r.onupgradeneeded = function () {
      var db = r.result;
      if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
    };
    r.onsuccess = function () { res(r.result); };
    r.onerror = function () { rej(r.error); };
  });
}
function tx(mode, fn) {
  return idb().then(function (db) {
    return new Promise(function (res, rej) {
      var t = db.transaction('projects', mode), st = t.objectStore('projects');
      var out = fn(st);
      t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); };
      t.onerror = function () { rej(t.error); };
    });
  });
}

function serialize() {
  return {
    id: S.projectId || ('p' + Date.now()),
    name: S.projectName,
    savedAt: Date.now(),
    bpm: S.bpm, beatsPerBar: S.beatsPerBar,
    tracks: S.tracks.map(function (tr) {
      var pcm = null;
      if (tr.buffer) {
        var d = tr.buffer.getChannelData(0);
        pcm = new Float32Array(d.length);
        pcm.set(d);
      }
      return {
        name: tr.name, gain: tr.gain, pan: tr.pan, mute: tr.mute, solo: tr.solo, armed: tr.armed,
        trimStart: tr.trimStart, trimEnd: tr.trimEnd, fx: JSON.parse(JSON.stringify(tr.fx)),
        pcm: pcm, sampleRate: tr.buffer ? tr.buffer.sampleRate : null
      };
    })
  };
}

async function saveProject() {
  ensureCtx();
  var rec = serialize();
  S.projectId = rec.id;
  try {
    await tx('readwrite', function (st) { st.put(rec); });
    toast('تم الحفظ: ' + rec.name);
    listProjects();
  } catch (e) { toast('الحفظ فشل: ' + (e && e.message ? e.message : e)); }
}

async function loadProject(id) {
  ensureCtx();
  var rec = await tx('readonly', function (st) { return st.get(id); });
  if (!rec) return;
  S.projectId = rec.id; S.projectName = rec.name; S.bpm = rec.bpm; S.beatsPerBar = rec.beatsPerBar;
  $('projName').value = rec.name;
  S.tracks = rec.tracks.map(function (t, i) {
    var tr = newTrack(i);
    tr.name = t.name; tr.gain = t.gain; tr.pan = t.pan; tr.mute = t.mute; tr.solo = t.solo;
    tr.armed = t.armed; tr.trimStart = t.trimStart; tr.trimEnd = t.trimEnd; tr.fx = t.fx;
    if (t.pcm && t.pcm.length) {
      var buf = S.ctx.createBuffer(1, t.pcm.length, t.sampleRate || S.ctx.sampleRate);
      buf.copyToChannel(t.pcm instanceof Float32Array ? t.pcm : new Float32Array(t.pcm), 0);
      tr.buffer = buf;
      computePeaks(tr);
    }
    return tr;
  });
  renderTracks(); syncFx();
  toast('تم فتح: ' + rec.name);
}

async function deleteProject(id) {
  await tx('readwrite', function (st) { st.delete(id); });
  listProjects();
}

async function listProjects() {
  var ul = $('projList');
  var all;
  try { all = await tx('readonly', function (st) { return st.getAll(); }); }
  catch (e) { ul.innerHTML = '<li>التخزين المحلي مش متاح في المتصفح ده</li>'; return; }
  all = all || [];
  all.sort(function (a, b) { return b.savedAt - a.savedAt; });
  ul.innerHTML = '';
  if (!all.length) { ul.innerHTML = '<li style="border:none;background:none;color:#6C7561;font-size:12px">مفيش مشاريع محفوظة بعد</li>'; return; }
  all.forEach(function (p) {
    var li = document.createElement('li');
    var box = document.createElement('div');
    var t = document.createElement('div'); t.className = 't'; t.textContent = p.name;
    var d = document.createElement('div'); d.className = 'd';
    var n = p.tracks.filter(function (x) { return x.pcm && x.pcm.length; }).length;
    d.textContent = new Date(p.savedAt).toLocaleString('ar-EG') + ' · ' + n + ' مسار';
    box.appendChild(t); box.appendChild(d);
    li.appendChild(box);
    var acts = document.createElement('div'); acts.className = 'acts';
    var b1 = document.createElement('button'); b1.type = 'button'; b1.className = 'btn small'; b1.textContent = 'فتح';
    b1.onclick = function () { loadProject(p.id); };
    var b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn small ghost'; b2.textContent = 'حذف';
    b2.onclick = function () { deleteProject(p.id); };
    acts.appendChild(b1); acts.appendChild(b2);
    li.appendChild(acts);
    ul.appendChild(li);
  });
}

/* ---------------- demo tone ---------------- */
function makeDemo() {
  var ctx = ensureCtx(); if (!ctx) return;
  var sr = ctx.sampleRate, dur = 4.2;
  var buf = ctx.createBuffer(1, Math.floor(sr * dur), sr);
  var d = buf.getChannelData(0);
  var notes = [220.00, 277.18, 329.63, 440.00, 329.63, 277.18, 220.00, 164.81];
  var step = dur / notes.length;
  for (var i = 0; i < d.length; i++) {
    var t = i / sr;
    var idx = Math.min(notes.length - 1, Math.floor(t / step));
    var local = t - idx * step;
    var env = Math.exp(-local * 4.2);
    var f = notes[idx];
    d[i] = 0.34 * env * (Math.sin(2 * Math.PI * f * local) + 0.35 * Math.sin(2 * Math.PI * 2 * f * local) + 0.12 * Math.sin(2 * Math.PI * 3 * f * local));
  }
  var tr = S.tracks[0];
  tr.buffer = buf; tr.trimStart = 0; tr.trimEnd = dur;
  computePeaks(tr); renderTracks();
  toast('نغمة تجريبية على مسار ١ — دوس تشغيل');
}


/* ---------------- واجهة الاستضافة (غلاف نبض) ----------------
   الغلاف يوفّر window.AndroidBridge.saveAndShare(base64, filename, mime)
   و window.AndroidBridge.platform()، والاستوديو بيستخدمها لو موجودة. */
window.KashifStudio = {
  version: '1.0.0',
  exportWav: function () { return exportWav(); },
  exportMp3: function (kbps) {
    if (kbps) { var el = $('kbps'); if (el) el.value = String(kbps); }
    return exportMp3();
  },
  isRecording: function () { return S.recording; },
  hasBridge: function () { return !!(window.AndroidBridge && window.AndroidBridge.saveAndShare); },
  platform: function () {
    try {
      if (window.AndroidBridge && window.AndroidBridge.platform) return window.AndroidBridge.platform();
    } catch (e) { }
    return 'web';
  }
};

/* ---------------- wiring ---------------- */
function boot() {
  for (var i = 0; i < TRACK_COUNT; i++) S.tracks.push(newTrack(i));
  renderTracks(); buildEq(); syncFx(); paintBeat(-1); listProjects();

  $('btnPlay').onclick = function () { ensureCtx(); play(); };
  $('btnStop').onclick = function () { stopPlayback(); };
  $('btnRec').onclick = function () { S.recording ? stopRecording() : startRecording(); };
  $('btnDemo').onclick = function () { makeDemo(); };

  $('btnMonitor').onclick = function () {
    S.monitor = !S.monitor;
    $('btnMonitor').textContent = 'سماع أثناء التسجيل: ' + (S.monitor ? 'شغال' : 'مقفول');
    $('monitorWarn').hidden = !S.monitor;
  };

  $('bass').oninput = function () { var tr = S.tracks[S.sel]; tr.fx.bass = parseFloat(this.value); $('bassV').textContent = tr.fx.bass + ' dB'; };
  $('echoMix').oninput = function () { var tr = S.tracks[S.sel]; tr.fx.echoMix = parseFloat(this.value); $('echoMixV').textContent = Math.round(tr.fx.echoMix * 100) + '%'; };
  $('echoTime').oninput = function () { var tr = S.tracks[S.sel]; tr.fx.echoTime = parseFloat(this.value); $('echoTimeV').textContent = Math.round(tr.fx.echoTime * 1000) + ' ms'; };
  $('echoFb').oninput = function () { var tr = S.tracks[S.sel]; tr.fx.echoFb = parseFloat(this.value); $('echoFbV').textContent = Math.round(tr.fx.echoFb * 100) + '%'; };
  $('width').oninput = function () { var tr = S.tracks[S.sel]; tr.fx.width = parseFloat(this.value); $('widthV').textContent = Math.round(tr.fx.width * 100) + '%'; };
  $('btnLimiter').onclick = function () {
    var tr = S.tracks[S.sel]; tr.fx.limiter = !tr.fx.limiter;
    this.textContent = 'الليمتر: ' + (tr.fx.limiter ? 'شغال' : 'مقفول');
  };
  $('btnFxReset').onclick = function () {
    var tr = S.tracks[S.sel];
    tr.fx = { eq: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], bass: 0, echoTime: 0.25, echoFb: 0.25, echoMix: 0, width: 1, limiter: true };
    syncFx();
  };

  $('bpm').onchange = function () {
    S.bpm = clamp(parseInt(this.value, 10) || 100, 40, 240);
    this.value = String(S.bpm);
    $('metroInfo').textContent = S.bpm + ' BPM · ' + S.beatsPerBar + '/4';
  };
  $('beats').onchange = function () {
    S.beatsPerBar = parseInt(this.value, 10);
    $('metroInfo').textContent = S.bpm + ' BPM · ' + S.beatsPerBar + '/4';
    paintBeat(-1);
  };
  $('btnMetro').onclick = function () { S.metroOn ? metroStop() : metroStart(); };

  $('btnWav').onclick = exportWav;
  $('btnMp3').onclick = exportMp3;

  $('projName').onchange = function () { S.projectName = this.value || 'مشروع'; };
  $('btnSave').onclick = saveProject;
  $('btnNew').onclick = function () {
    S.projectId = null; S.projectName = 'مشروع ' + (new Date().getHours() + ':' + new Date().getMinutes());
    $('projName').value = S.projectName;
    S.tracks = []; for (var i = 0; i < TRACK_COUNT; i++) S.tracks.push(newTrack(i));
    renderTracks(); syncFx();
    toast('مشروع جديد');
  };

  try {
    window.dispatchEvent(new CustomEvent('kashifstudio:ready', { detail: { version: '1.0.0' } }));
  } catch (e) { }
  window.addEventListener('resize', function () { S.tracks.forEach(drawWave); });
  window.addEventListener('beforeunload', function () { stopPlayback(true); });
}

document.addEventListener('DOMContentLoaded', boot);

/* build: 2026-12-13 21:32 host API */
