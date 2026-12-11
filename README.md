# Read Easier

Read Easier is a free Chrome extension that changes the page you are reading. It offers adjustable colors, typography, a pointer guide, and read aloud. You can apply it to a whole web page or focus on text you select. The original links, images, and page structure remain in place.

**Download:** [Read Easier website](https://read-easier.mysticchalet8.chatgpt.site/) � [ZIP file](https://read-easier.mysticchalet8.chatgpt.site/read-easier-extension.zip)

## Who it is for

Read Easier is intended for people with dyslexia and anyone who finds dense web text hard to read, follow, or stay focused on. It may also help people who prefer larger text, more spacing, different color contrast, or listening while reading. Reading preferences vary, so the controls are adjustable. It is a reading aid, not a diagnosis or treatment.

## What it does

| Feature | How it works |
| --- | --- |
| Whole page | Applies your chosen colors and text settings directly to readable content on the current website. |
| Selected text | Styles the text blocks touched by your selection. Read aloud speaks the exact selected words. |
| Colors | Choose Paper, Sky, Sage, Blush, or Night. |
| Typography | Switch between Arial, Verdana, and Georgia; adjust text size, letter spacing, and line spacing. |
| Pointer guide | A highlighted horizontal band follows your pointer to help you keep your place. |
| Read aloud | Chrome speaks the page or selected passage while the current passage is highlighted. Play, pause, resume, and stop from the small toolbar on the page. |
| Language and voice | Automatic mode follows the page's language tags. You can choose from local languages and voices reported by Chrome and adjust speech speed. Available voices depend on the device. |
| Reset | Removes Read Easier's styling from the current page. |

Read aloud **does not translate** text. For example, Hindi, Marathi, Spanish, and French speech depends on whether the device has a suitable voice installed and whether the page or manual language choice is correct.

## Install in desktop Chrome

This extension is distributed as a ZIP because it is not on the Chrome Web Store.

1. Download the [ZIP](https://read-easier.mysticchalet8.chatgpt.site/read-easier-extension.zip) and extract it.
2. Open the extracted folder. Check that `manifest.json` is **directly inside** it, next to `popup.html` and `reader.js`.
3. In desktop Chrome, open `chrome://extensions` and turn on **Developer mode**.
4. Click **Load unpacked** and select the folder that contains `manifest.json`. Do not select the ZIP or a parent folder.
5. Pin **Read Easier** from Chrome's Extensions menu if you want easy access. Refresh web pages that were already open.

To update a manual installation, replace the files in the extracted folder with a new download, click **Reload** on the extension's card, and refresh open pages. Keep the extracted folder on your device; Chrome loads the extension from that location.

You can also clone this repository and select its root folder in **Load unpacked**.

## Use it

1. Open a regular web page and click the Read Easier icon.
2. Choose **Whole page**, or highlight some text on the page and choose **Selected text**.
3. Change the colors, font, spacing, guide, language, voice, or speech speed in the popup. Your preferences are saved locally and update an active page.
4. Use the small toolbar on the page for read aloud, pause, stop, or reset. **Reset this page** is also in the popup.

## How it works

- `manifest.json` registers the popup, content script, icons, and background service worker.
- `popup.html`, `popup.css`, and `popup.js` provide the controls and save preferences with `chrome.storage.local`.
- `reader.js` runs on regular HTTP and HTTPS pages, applies styles in place, tracks selected text, draws the pointer guide, and highlights the current spoken passage.
- `background.js` manages Chrome's text-to-speech queue through `chrome.tts`.

The extension requests **storage** for local settings and **tts** for read aloud. It has no server, analytics, or network requests of its own. Read aloud passes text to Chrome's speech API; Chrome's automatic voice may use a provider with its own data handling. See the [privacy policy](https://read-easier.mysticchalet8.chatgpt.site/privacy.html).

## Limits

- It works on regular websites in desktop Chrome. Chrome does not let extensions change internal pages such as `chrome://` or the Chrome Web Store.
- Some custom site elements may keep their original typography, and whole-page colors can change the appearance of navigation or cards.
- Speech highlighting follows passages or selected blocks, not individual words.
- Automatic language choice uses page markup; it does not detect language from the words themselves.
- Installation and updates are manual until the extension is published in an extension store.
