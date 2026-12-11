let playback = null;
let generation = 0;

function notify(tabId, message) {
  chrome.tabs.sendMessage(tabId, message).catch(() => {});
}

function stop() {
  generation += 1;
  const previous = playback;
  playback = null;
  chrome.tts.stop();
  if (previous) notify(previous.tabId, { type: 'PLAYBACK', state: 'stopped', index: -1 });
}

function speakNext(token) {
  if (!playback || token !== generation) return;
  const { tabId, blocks, rate, voiceName } = playback;
  if (playback.index >= blocks.length) {
    playback = null;
    notify(tabId, { type: 'PLAYBACK', state: 'finished', index: -1 });
    return;
  }

  const index = playback.index;
  const block = blocks[index];
  const options = {
    rate,
    onEvent(event) {
      if (token !== generation || !playback) return;
      if (event.type === 'start') {
        notify(tabId, { type: 'PLAYBACK', state: 'speaking', index });
      } else if (event.type === 'end') {
        playback.index += 1;
        speakNext(token);
      } else if (event.type === 'error' || event.type === 'interrupted' || event.type === 'cancelled') {
        playback = null;
        notify(tabId, { type: 'PLAYBACK', state: 'stopped', index: -1,
          error: event.errorMessage || (event.type === 'error' ? 'Speech could not start.' : '') });
      }
    }
  };
  if (block.lang) options.lang = block.lang;
  if (voiceName) options.voiceName = voiceName;
  chrome.tts.speak(block.text, options, () => {
    if (chrome.runtime.lastError && token === generation) {
      playback = null;
      notify(tabId, { type: 'PLAYBACK', state: 'stopped', index: -1,
        error: chrome.runtime.lastError.message });
    }
  });
}

chrome.runtime.onMessage.addListener((message, sender) => {
  const tabId = sender.tab?.id;
  if (!tabId) return;

  if (message.type === 'SPEAK') {
    stop();
    const blocks = Array.isArray(message.blocks) ?
      message.blocks.map(block => typeof block === 'string' ? {text:block,lang:''} : block)
        .filter(block => block && typeof block.text === 'string' && block.text.trim())
        .slice(0, 200)
        .map(block => ({text:block.text,lang:typeof block.lang === 'string' && block.lang.length < 36 ? block.lang : ''})) : [];
    if (!blocks.length) return;
    const rate = Number(message.rate);
    const voiceName = typeof message.voiceName === 'string' ? message.voiceName.slice(0, 200) : '';
    playback = { tabId, blocks, voiceName, rate: Number.isFinite(rate) ? Math.max(0.6, Math.min(1.6, rate)) : 1, index: 0 };
    speakNext(generation);
  } else if (message.type === 'PAUSE' && playback?.tabId === tabId) {
    chrome.tts.pause();
    notify(tabId, { type: 'PLAYBACK', state: 'paused', index: playback.index });
  } else if (message.type === 'RESUME' && playback?.tabId === tabId) {
    chrome.tts.resume();
    notify(tabId, { type: 'PLAYBACK', state: 'speaking', index: playback.index });
  } else if (message.type === 'STOP' && playback?.tabId === tabId) {
    stop();
  }
});

chrome.tabs.onRemoved.addListener(tabId => {
  if (playback?.tabId === tabId) stop();
});
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (playback?.tabId === tabId && changeInfo.status === 'loading') stop();
});
