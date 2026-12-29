// Stands in for the claude.ai page runtime when the board runs on your own machine, or as a plain web page (no model).
{
  const fail = (code, detail) => Promise.reject({ code, detail });
  const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const sample = () => fail('invalid_request');
  sample.gap = 6000;
  sample.limits = async () => ({ images: { maxCount: 10 } });
  sample.json = async (prompt, { images = [], signal, modelTier } = {}) => {
    let r;
    try { r = await (await fetch('/api/sample', { method: 'POST', headers: { 'content-type': 'application/json' }, signal, body: JSON.stringify({ prompt, role: modelTier === 'complex' ? 'judge' : 'student', images: await Promise.all(images.map(b64)) }) })).json(); }
    catch { return signal?.aborted ? fail('cancelled') : fail('upstream_error', 'server'); }
    if (r.error) return fail('upstream_error', r.error);
    const t = r.text, a = t.indexOf('{'), z = t.lastIndexOf('}');
    try { return JSON.parse(t.slice(a, z + 1)); } catch { return fail('invalid_json'); }
  };

  // Browser speech recognition: Chrome, Edge, Safari. It stops by itself now and then, so restart until told to stop.
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const LANG = { vi: 'vi-VN', en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', pt: 'pt-BR', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN', hi: 'hi-IN' };
  const CODE = { 'not-allowed': 'not_granted', 'service-not-allowed': 'no_service', 'language-not-supported': 'unavailable', 'audio-capture': 'not_granted', network: 'upstream_error' };
  let partial = () => {}, final = () => {}, state = () => {}, rec = null, want = false, reason, live = '', last = '', quiet;
  // Chrome on Android calls every partial result final, with confidence 0.
  const sure = r => r.isFinal && (!/android/i.test(navigator.userAgent) || r[0].confidence > 0);
  const dictation = {
    onPartial: f => { partial = f; }, onFinal: f => { final = f; }, onState: f => { state = f; },
    start: ({ language } = {}) => new Promise((ok, no) => {
      rec = new Rec(); rec.lang = LANG[language] || language || navigator.language; rec.continuous = rec.interimResults = true; want = true; reason = 'stopped'; let up = false;
      state({ state: 'starting' });
      rec.onstart = () => { up = true; state({ state: 'listening' }); ok(); };
      rec.onresult = e => {
        live = ''; clearTimeout(quiet);
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i], text = r[0].transcript;
          if (!sure(r)) live += text; else if (text !== last) final({ text: last = text }); // Android can send the same final twice
        }
        // Safari keeps a sentence open until it is told to stop, so close it after a pause; onend starts again.
        if (live) { last = ''; quiet = setTimeout(() => rec.stop(), 3000); }
        partial({ text: live });
      };
      rec.onerror = e => { if (CODE[e.error]) { want = false; reason = CODE[e.error]; } };
      rec.onend = () => { clearTimeout(quiet); if (live) final({ text: live }); live = last = ''; if (want) return setTimeout(() => { if (want) rec.start(); else state({ state: 'idle', reason }); }, 200); state({ state: 'idle', reason }); if (!up) no({ code: reason }); done(); };
      rec.start();
    }),
    stop: () => new Promise(ok => { want = false; done = ok; state({ state: 'finishing' }); rec.stop(); setTimeout(ok, 1500); }),
  };
  let done = () => {};
  // On an iPhone or iPad the share sheet is what puts a video in Photos or in another app.
  const downloads = { save: async ({ filename, data }) => {
    const f = new File([data], filename, { type: data.type });
    if (/iP|Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] });
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  } };
  window.claude = { use: async n => ({ sample: window.FEYNMAN_WEB ? null : sample, dictation: Rec ? dictation : null, downloads })[n] ?? null };
}
