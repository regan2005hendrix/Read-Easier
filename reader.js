(() => {
  if (window.__readEasierLoaded) return;
  window.__readEasierLoaded = true;

  const DEFAULTS = { font:'sans', theme:'paper', size:19, spacing:.25, lineHeight:1.6, guide:true, rate:1, language:'auto', voiceName:'' };
  const FONTS = { sans:'Arial, sans-serif', verdana:'Verdana, sans-serif', serif:'Georgia, serif' };
  const COLORS = {
    paper:['#faf7ee','#26312c','#e8ddbd'], sky:['#e8f2fc','#1d3249','#bad7f0'],
    sage:['#e8f2e9','#213b2a','#bcd8bf'], blush:['#f9ebed','#432c33','#edc8cf'],
    night:['#202936','#f2f5fa','#526883']
  };
  const TEXT = 'p, li, blockquote, figcaption, td, th, summary, label, button, input, textarea, select, a';
  const HEADINGS = 'h1, h2, h3, h4, h5, h6';
  const SPEECH = 'h1, h2, h3, h4, h5, h6, p, li, blockquote, figcaption';
  let settings = { ...DEFAULTS }, mode = 'off', selected = [], selectedText = '';
  let selectionSnapshot = null, styleEl = null, toolbar = null, guide = null, speechNodes = [];
  let playback = 'stopped';

  const tidy = text => (text || '').replace(/\s+/g, ' ').trim();
  const langOf = el => el?.closest?.('[lang]')?.lang || document.documentElement.lang || '';
  function visible(el) {
    if (!el?.isConnected || el.closest('#read-easier-toolbar, [aria-hidden="true"], [hidden], script, style, noscript')) return false;
    if (el.closest('input, textarea, [contenteditable="true"]')) return false;
    const css = getComputedStyle(el);
    return css.display !== 'none' && css.visibility !== 'hidden' && !!el.getClientRects().length;
  }
  function captureSelection() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount || !selection.toString().trim()) return;
    const range = selection.getRangeAt(0);
    if (toolbar?.contains(range.commonAncestorContainer)) return;
    selectionSnapshot = { range:range.cloneRange(), text:selection.toString().trim() };
  }
  document.addEventListener('selectionchange', captureSelection);
  document.addEventListener('mouseup', captureSelection);
  document.addEventListener('keyup', captureSelection);

  function chosenSelection() {
    captureSelection();
    const snapshot = selectionSnapshot;
    if (!snapshot?.range?.commonAncestorContainer?.isConnected) return null;
    const nodes = [...document.querySelectorAll(`${HEADINGS}, ${TEXT}`)]
      .filter(el => visible(el) && tidy(el.innerText || el.textContent) && snapshot.range.intersectsNode(el))
      .filter(el => !el.closest('svg, [class*="icon" i], [class*="material" i]'));
    // Keep the nearest text elements so a paragraph and its links are not styled twice.
    const blocks = nodes.filter(el => !nodes.some(parent => parent !== el && parent.contains(el) && ['P','LI','BLOCKQUOTE','H1','H2','H3','H4','H5','H6'].includes(parent.tagName)));
    return blocks.length ? { nodes:blocks, text:snapshot.text } : null;
  }

  function buildCSS() {
    const [bg, ink, border] = COLORS[settings.theme] || COLORS.paper;
    const size = Math.max(16, Math.min(28, Number(settings.size) || 19));
    const space = Math.max(0, Math.min(1.5, Number(settings.spacing) || 0));
    const line = Math.max(1.3, Math.min(2, Number(settings.lineHeight) || 1.6));
    const font = FONTS[settings.font] || FONTS.sans;
    return `
      html[data-re-scope] { --re-bg:${bg}; --re-ink:${ink}; --re-border:${border}; --re-size:${size}px; --re-space:${space}px; --re-line:${line}; --re-font:${font}; }
      html[data-re-scope="page"], html[data-re-scope="page"] body,
      html[data-re-scope="page"] :is(main,article,section,aside,nav,header,footer) { background-color:var(--re-bg)!important; color:var(--re-ink)!important; }
      html[data-re-scope="page"] :is(${TEXT}):not([aria-hidden="true"]):not([class*="icon" i]):not([class*="material" i]) {
        font-family:var(--re-font)!important; letter-spacing:var(--re-space)!important; line-height:var(--re-line)!important;
        color:var(--re-ink)!important; background-color:var(--re-bg)!important;
      }
      html[data-re-scope="page"] :is(p,li,blockquote,figcaption,td,th) { font-size:var(--re-size)!important; }
      html[data-re-scope="page"] :is(button,input,textarea,select,summary,label,nav a,aside a,header a,footer a) { font-size:min(var(--re-size),18px)!important; }
      html[data-re-scope="page"] :is(${HEADINGS}) { font-family:var(--re-font)!important; letter-spacing:var(--re-space)!important; line-height:1.3!important; color:var(--re-ink)!important; }
      html[data-re-scope="selection"] [data-re-selected] { font-family:var(--re-font)!important; font-size:var(--re-size)!important; letter-spacing:var(--re-space)!important; line-height:var(--re-line)!important; color:var(--re-ink)!important; background-color:var(--re-bg)!important; box-shadow:0 0 0 5px var(--re-bg)!important; }
      html[data-re-scope] [data-re-speaking] { outline:3px solid var(--re-border)!important; outline-offset:4px!important; }
    `;
  }
  function applyCSS() {
    if (mode === 'off') return;
    if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'read-easier-styles'; document.documentElement.appendChild(styleEl); }
    styleEl.textContent = buildCSS();
    document.documentElement.dataset.reScope = mode;
  }
  function clearMarks() { for (const el of selected) el.removeAttribute('data-re-selected'); selected = []; }
  function clearSpeech() { for (const el of speechNodes) el.removeAttribute('data-re-speaking'); speechNodes = []; }
  function removeGuide() { guide?.remove(); guide = null; }
  function reset() {
    chrome.runtime.sendMessage({type:'STOP'}).catch(() => {});
    clearMarks(); clearSpeech(); removeGuide();
    styleEl?.remove(); styleEl = null; toolbar?.remove(); toolbar = null;
    document.documentElement.removeAttribute('data-re-scope');
    mode = 'off'; selectedText = '';
    return {ok:true};
  }
  function makeGuide() {
    if (guide || !settings.guide || mode === 'off') return;
    guide = document.createElement('div');
    guide.setAttribute('aria-hidden','true');
    guide.style.cssText = 'position:fixed;left:0;width:100vw;height:2.4em;z-index:2147483645;pointer-events:none;display:none;border-top:2px solid #d09036;border-bottom:2px solid #d09036;background:#e9c87830';
    document.documentElement.appendChild(guide);
  }
  document.addEventListener('pointermove', event => {
    if (!guide || toolbar?.contains(event.target)) return;
    guide.style.display = 'block';
    guide.style.top = `${event.clientY - guide.offsetHeight / 2}px`;
  });
  document.addEventListener('pointerleave', () => { if (guide) guide.style.display = 'none'; });

  function makeToolbar() {
    if (toolbar) return;
    toolbar = document.createElement('div');
    toolbar.id = 'read-easier-toolbar';
    toolbar.style.cssText = 'all:initial;position:fixed;right:18px;bottom:18px;z-index:2147483646';
    const root = toolbar.attachShadow({mode:'open'});
    root.innerHTML = `<style>
      *{box-sizing:border-box}.bar{display:flex;align-items:center;gap:5px;padding:6px;background:#fff;color:#1d2936;border:1px solid #aeb7c1;border-radius:9px;box-shadow:0 6px 22px #0002;font:12px Arial,sans-serif}
      .label{padding:0 8px;font-weight:700;white-space:nowrap}button{border:0;border-radius:5px;padding:8px 10px;background:transparent;color:#1d2936;font:600 12px Arial,sans-serif;cursor:pointer}
      button:hover{background:#e8f2fc}button:focus-visible{outline:2px solid #255bba}button:disabled{opacity:.45;cursor:default}
      #play{background:#254e87;color:white}#play:hover{background:#193c6c}.status{position:absolute;right:0;bottom:100%;padding:4px 7px;margin-bottom:5px;background:#1d2936;color:white;border-radius:4px;white-space:nowrap;font:11px Arial,sans-serif}
      @media(max-width:560px){.label{display:none}.bar{gap:1px;padding:4px}}
    </style><div class="bar" role="toolbar" aria-label="Read Easier">
      <span class="label">Read Easier</span><button id="play" type="button">Read aloud</button><button id="pause" type="button" disabled>Pause</button><button id="stop" type="button">Stop</button><button id="close" type="button" aria-label="Reset page">Reset</button>
    </div><span class="status" role="status" aria-live="polite" hidden></span>`;
    root.getElementById('play').onclick = speak;
    root.getElementById('pause').onclick = () => chrome.runtime.sendMessage({type:playback === 'paused' ? 'RESUME' : 'PAUSE'}).catch(() => {});
    root.getElementById('stop').onclick = () => chrome.runtime.sendMessage({type:'STOP'}).catch(() => {});
    root.getElementById('close').onclick = reset;
    document.documentElement.appendChild(toolbar);
  }
  function chunks(text, limit=650) {
    const out=[]; let part='';
    for (const word of tidy(text).split(' ')) {
      if (part && part.length + word.length + 1 > limit) { out.push(part); part=''; }
      part += (part?' ':'') + word;
    }
    if (part) out.push(part);
    return out;
  }
  function speechItems() {
    if (mode === 'selection') return chunks(selectedText).map(text => ({text,nodes:selected,lang:langOf(selected[0])}));
    const root = document.querySelector('article, main, [role="main"]') || document.body;
    const seen=new Set(), out=[];
    for (const el of root.querySelectorAll(SPEECH)) {
      if (!visible(el) || el.closest('nav,header,footer,aside,form')) continue;
      const text=tidy(el.innerText || el.textContent);
      if (text.length<3 || seen.has(text)) continue;
      seen.add(text);
      for (const part of chunks(text)) out.push({text:part,nodes:[el],lang:langOf(el)});
      if (out.length>=200) break;
    }
    return out.slice(0,200);
  }
  function speak() {
    const items=speechItems();
    if (!items.length) { setStatus('No readable text found'); return; }
    speechNodes=[]; currentItems=items;
    chrome.runtime.sendMessage({
      type:'SPEAK',
      blocks:items.map(x=>({text:x.text,lang:settings.language === 'auto' ? x.lang : settings.language})),
      rate:settings.rate, voiceName:settings.language === 'auto' ? '' : settings.voiceName
    }).catch(() => setStatus('Speech could not start'));
  }
  let currentItems=[];
  function setStatus(text) {
    const node=toolbar?.shadowRoot?.querySelector('.status');
    if (!node) return;
    node.textContent=text; node.hidden=!text;
  }
  function onPlayback(message) {
    playback=message.state;
    clearSpeech();
    const pause=toolbar?.shadowRoot?.getElementById('pause');
    if (pause) { pause.disabled=!['speaking','paused'].includes(playback); pause.textContent=playback==='paused'?'Resume':'Pause'; }
    if (message.index>=0 && currentItems[message.index]) {
      speechNodes=currentItems[message.index].nodes.filter(el=>el.isConnected);
      speechNodes.forEach(el=>el.setAttribute('data-re-speaking',''));
      speechNodes[0]?.scrollIntoView({block:'center',behavior:'smooth'});
    }
    setStatus(message.error || (playback==='paused'?'Paused':playback==='speaking'?'Reading aloud':''));
  }
  function activatePage() {
    chrome.runtime.sendMessage({type:'STOP'}).catch(() => {});
    clearSpeech();
    clearMarks(); selectedText=''; mode='page'; applyCSS(); makeToolbar(); makeGuide();
    return {ok:true};
  }
  function activateSelection() {
    const choice=chosenSelection();
    if (!choice) return {ok:false,error:'Select text on the page first.'};
    chrome.runtime.sendMessage({type:'STOP'}).catch(() => {});
    clearSpeech();
    clearMarks(); selected=choice.nodes; selectedText=choice.text;
    selected.forEach(el=>el.setAttribute('data-re-selected',''));
    mode='selection'; applyCSS(); makeToolbar(); makeGuide();
    return {ok:true};
  }
  chrome.storage.local.get({settings:DEFAULTS}).then(({settings:saved})=>{
    settings={...DEFAULTS,...saved};applyCSS();
    if (!settings.guide) removeGuide(); else makeGuide();
  });
  chrome.storage.onChanged.addListener((changes,area)=>{
    if (area!=='local'||!changes.settings) return;
    settings={...DEFAULTS,...changes.settings.newValue};applyCSS();
    if (!settings.guide) removeGuide(); else makeGuide();
  });
  chrome.runtime.onMessage.addListener((message,_sender,reply)=>{
    if (message.type==='APPLY_PAGE') reply(activatePage());
    else if (message.type==='APPLY_SELECTION') reply(activateSelection());
    else if (message.type==='RESET') reply(reset());
    else if (message.type==='PLAYBACK') onPlayback(message);
  });
})();
