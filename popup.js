const DEFAULTS = {
  font:'sans', theme:'paper', size:19, spacing:.25, lineHeight:1.6,
  guide:true, rate:1, language:'auto', voiceName:''
};
const status = document.getElementById('status');
const languageInput = document.getElementById('language');
const voiceInput = document.getElementById('voiceName');
let settings = { ...DEFAULTS };
let voices = [];

function save() { chrome.storage.local.set({ settings:{...settings} }); }
function showValues() {
  for (const [id, value] of Object.entries({
    size:`${settings.size} px`, spacing:`${settings.spacing} px`,
    lineHeight:`${settings.lineHeight}`, rate:`${settings.rate}�`
  })) document.getElementById(`${id}-value`).textContent = value;
}
function languageName(code) {
  try {
    const locale = new Intl.Locale(code);
    const language = new Intl.DisplayNames([navigator.language],{type:'language'}).of(locale.language);
    const region = locale.region ? new Intl.DisplayNames([navigator.language],{type:'region'}).of(locale.region) : '';
    return `${language}${region ? ` (${region})` : ''} � ${code}`;
  } catch { return code; }
}
function fillVoices() {
  const langs = [...new Set(voices.map(voice => voice.lang).filter(Boolean))].sort();
  languageInput.replaceChildren(new Option('Automatic (page language)', 'auto'));
  for (const lang of langs) languageInput.add(new Option(languageName(lang), lang));
  if (settings.language !== 'auto' && !langs.includes(settings.language))
    languageInput.add(new Option(`${settings.language} (voice unavailable)`, settings.language));
  languageInput.value = settings.language;

  voiceInput.replaceChildren(new Option('Chrome default', ''));
  if (settings.language !== 'auto') {
    for (const voice of voices.filter(voice => voice.lang === settings.language && voice.voiceName))
      voiceInput.add(new Option(voice.voiceName, voice.voiceName));
  }
  if (![...voiceInput.options].some(option => option.value === settings.voiceName)) settings.voiceName = '';
  voiceInput.value = settings.voiceName;
  voiceInput.disabled = settings.language === 'auto' || voiceInput.options.length === 1;
}
async function loadVoices() {
  try {
    voices = (await chrome.tts.getVoices()).filter(voice => !voice.remote);
    fillVoices();
  } catch {
    status.textContent = 'Chrome could not list voices. Its default voice may still work.';
  }
}
async function sendToPage(type) {
  const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
  if (!tab?.id) throw Error('Open a regular website first.');
  try { return await chrome.tabs.sendMessage(tab.id, {type}); }
  catch { throw Error('Refresh this page, then try again.'); }
}
async function act(type) {
  status.textContent = '';
  try {
    const result = await sendToPage(type);
    if (!result?.ok) throw Error(result?.error || 'Could not apply settings here.');
    window.close();
  } catch (error) { status.textContent = error.message; }
}
document.getElementById('page').onclick = () => act('APPLY_PAGE');
document.getElementById('selection').onclick = () => act('APPLY_SELECTION');
document.getElementById('reset').onclick = () => act('RESET');
languageInput.addEventListener('change', () => {
  settings.language = languageInput.value; settings.voiceName = '';
  fillVoices(); save();
});
voiceInput.addEventListener('change', () => { settings.voiceName = voiceInput.value; save(); });

chrome.storage.local.get({settings:DEFAULTS}).then(({settings:saved}) => {
  settings = {...DEFAULTS,...saved};
  for (const id of ['font','size','spacing','lineHeight','guide','rate']) {
    const input = document.getElementById(id);
    input[input.type === 'checkbox' ? 'checked' : 'value'] = settings[id];
    input.addEventListener('input', () => {
      settings[id] = input.type === 'checkbox' ? input.checked :
        input.type === 'range' ? Number(input.value) : input.value;
      showValues(); save();
    });
  }
  for (const input of document.querySelectorAll('input[name="theme"]')) {
    input.checked = input.value === settings.theme;
    input.addEventListener('change', () => { settings.theme = input.value; save(); });
  }
  showValues();
  fillVoices();
  loadVoices();
});
chrome.tts.onVoicesChanged?.addListener(loadVoices);
