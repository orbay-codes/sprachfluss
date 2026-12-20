# Sprachfluss

An adaptive German study app that runs locally. Practice listening, speaking, reading and writing at different levels, review mistakes and vocabulary, and track progress in SQLite. The built-in exercises need no account, API key, bundler or npm install.

## Run locally

Requires [Node.js 24 LTS](https://nodejs.org/) or later. Open a terminal in the extracted ZIP or cloned repository and run:

```sh
npm start
```

Open [http://127.0.0.1:8765](http://127.0.0.1:8765) if a browser does not open automatically. Click **Start session**, or start under **Skill levels**. Press Ctrl+C in the terminal or use **Settings → Stop local server** to stop. Opening `public/index.html` directly does not start the app.

On Windows, you can instead double-click **Start-Sprachfluss.cmd**. The launcher checks for a locally installed Codex Node runtime, then Node on PATH. The app opens the system default browser unless you supply `SPRACH_BROWSER` as the executable path. Use `SPRACH_NO_OPEN=1` or run `node server.mjs` to skip automatic browser launch. Audio support depends on browser voices and microphone permissions; a current Chromium browser is a good starting point.

## Appearance

Use the moon or sun next to the logo to switch themes without leaving your current exercise. In **Settings → Appearance**, choose **Light**, **Dark** or **System**. The default is **System**, which follows your device as its theme changes. The choice is saved in this browser even while offline. It stays separate from your study data.

## Screenshots

Screenshots were taken from a fresh local profile, without sign-in or personal progress.

![Sprachfluss Today dashboard and daily study plan](docs/screenshots/today.png)

![Skill levels and placement controls](docs/screenshots/skill-levels.png)

## Architecture

```text
Browser UI (vanilla JavaScript modules)
  ├─ Built-in scenarios, study scheduler and per-skill placement
  ├─ Service worker (static files only) + browser-local offline progress
  └─ Same-origin JSON requests → Node.js loopback server
                                   ├─ SQLite: progress + revision checks
                                   └─ Optional server-side ChatGPT connection
```

- `public/engine.js` schedules study and vocabulary review; `public/course.js`, `public/placement.js`, `public/scenarios.js` and `public/lessons.js` provide placement and lesson content.
- `public/app.js` renders the UI; `public/recovery.js` and `public/sw.js` support offline recovery. A revision check pauses conflicting saves rather than overwriting work from a second tab.
- `server.mjs` serves the UI on loopback and stores progress in `userdata/study.sqlite`. `auth.mjs` handles the optional sign-in and tutor calls. `public/piper.js` and `public/voice.js` run speech models in workers. `speech.mjs` downloads and verifies Piper assets.

## When the server stops

Keep studying in the same browser. Sprachfluss saves a local copy of study data, including drafts, placement choices and tutor conversations, on this device. It excludes sign-in credentials. With browser storage and service workers enabled, you can reopen the built-in exercises at the same address after the first successful load. Use **Skill levels** and **Resume** to return to a placement round. Audio recordings remain temporary. AI features need the server.

Run **Start-Sprachfluss.cmd** again from the original folder. Pending work syncs automatically in the original browser, normally within 30 seconds. **Retry** checks immediately. If the launcher opens another browser, keep using the original tab until it syncs. Avoid clearing site data or using private browsing for offline study. If the app says a change is unsaved, keep the tab open and export progress.

If another tab saved a different version, the app pauses before overwriting it. Choose **Export progress** to keep your current copy before using **Load latest** to discard pending edits and open the server's copy.

## Upgrade and placement

To update an existing copy, stop the old server. Back up the userdata directory, then extract the updated program into the same folder. The ZIP excludes userdata. The app adds new profile fields when needed. Existing flashcards, history and study times are preserved. Older JSON exports can also be restored in Settings.

Open **Skill levels**. Each skill can be tested, retaken, or set manually. Suggested defaults are B1 listening, B1 speaking, B2 reading and B1 writing. They are provisional. A check starts at B1. Two out of three correct answers or self-assessment criteria lead to the next round. A missed B1 round leads to A2, a missed B2 or C1 round retains the previous pass. A2 is the floor. Checks reuse fixed tasks, so a quick retake can overestimate performance.

The targets follow the ideas in the [Council of Europe self-assessment grid](https://rm.coe.int/16802fc0b1#page=15). B1 centers on clear, familiar situations and connected explanations. B2 adds competing viewpoints, more complex reasoning, and defending a position. These short tasks are study aids. They have not been calibrated against an official language exam. Speaking and writing depend on honest self-ratings.

Each standard scenario contains three listening clips with dictation, six speaking turns, two reading passages, two writing tasks and ten key phrases. Texts scale with the level set for each skill. Progress is saved between steps. Reopen the same topic and skill to continue. A weekly check uses a shorter sample. Study time is a target, not a guaranteed scenario length.

**Progression** uses the latest eligible result for each of the three most recently practiced distinct built-in topics for that skill. Score at least 80% in each over at least two calendar days to advance one level, up to C1. Three scores below 55% over the same period prompt a suggestion to step down. Use Set manually or retake a check to lower the level. Manual changes reset that skill’s evidence. Weekly checks, AI lessons, imported clips and assisted rounds do not promote. Starting the questions without playing the full clip, revealing a transcript before completing dictation or using a sample before an attempt counts as assisted. Playback initiation is tracked, not proof of attention.

Listening uses 80% question accuracy and 20% dictation match per clip. Reading uses question accuracy. Speaking and writing use three criteria per step. Rounded step scores are averaged for a full scenario score. Time allocation and difficulty progression are independent settings.

## Study routine

| Time | Listening | Speaking | Reading | Writing |
| --- | --- | --- | --- | --- |
| Light | 10 min | 8 min | 5 min | 7 min |
| Standard | 30 min | 25 min | 15 min | 20 min |
| Intensive | 60 min | 50 min | 30 min | 40 min |

The default is 90 minutes. Twelve original scenarios rotate daily. Each one has four tasks. The next exercise targets the skill with the smallest fraction of its time completed. You can do several short rounds toward a target, change the goal, or pick a specific lesson under Practice. The timer pauses in hidden tabs and after 90 seconds of inactivity unless recording, dictation or speech playback is active. The AI Tutor counts as speaking practice.

* **Listening** — Listen once without text, answer a question and transcribe a sentence. Replay individual sentences. Use Show transcript to check your understanding. Practice also accepts your own local media file and matching transcript.
* **Speaking** — Record, listen back and compare your answer with a model phrase. Dictate or type text to get feedback. Recording alone does not provide a transcript or pronunciation score.
* **Reading** — Answer a comprehension question and recall a key phrase. Select words to save cards. Supply the meaning if the word is outside the built-in glossary.
* **Writing** — Respond to the situation and compare your answer with the example. Offline feedback checks seven grammar patterns. Connect ChatGPT for broader corrections.
* **Vocabulary** — Mark the contexts in which you know a phrase. Again makes it due today. Good advances one step and Easy advances two. Review intervals are 1, 3, 7, 14, 30, 60 and 120 days.
* **Mistakes** — Retry a missed answer, compare your correction, and mark it resolved. Previous mistakes can guide generated lessons.
* **Progress** — The weekly check-in covers four skills. Speaking and writing use three self-rated criteria. Reading and listening use answer checks. Scores are practice indicators, not certified CEFR levels.

The adaptive plan compares up to 12 scores per skill over the preceding 14 days. When two skill averages differ by at least 15 percentage points, it shifts up to 2, 5 or 10 minutes from the stronger skill to the weaker one for the next day. Turn this off in Settings for a fixed schedule.

## Audio

Choose Thorsten (default) or Kerstin in a listening exercise or under **Settings**. Select **Test voice** to preview. The first Piper voice downloads about 93 MB, including the shared runtime. The second adds about 63 MB. Playback runs locally and can work offline while the files remain cached. Slowing playback preserves pitch. Browser voices and Original (Meta MMS) remain available. Browser dictation may require internet access and microphone permission.

See [Third-party notices](THIRD_PARTY_NOTICES.md). The optional original voice uses [Meta MMS German](https://huggingface.co/facebook/mms-tts-deu) under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), converted to [quantized ONNX by Xenova](https://huggingface.co/Xenova/mms-tts-deu), with [Transformers.js 2.17.2](https://www.npmjs.com/package/@xenova/transformers). Runtime and model downloads come from jsDelivr and Hugging Face. They are not bundled in the ZIP.

## Optional ChatGPT connection

Choose **Settings → Sign in with ChatGPT**. Review the permissions in the browser. Account eligibility, enabled models and usage limits are controlled by OpenAI. After sign-in, load available models or start a chat. To test, open AI Tutor, choose Job interview and type “Stellen Sie mir bitte die erste Frage.” Use Practice → New AI lesson to generate a four-part lesson on your own topic. Generated material can contain mistakes.

This local implementation uses the [documented loopback flow](https://developers.openai.com/siwc/token-sharing-open-source) with PKCE and a verified ID token. Credential storage uses Windows current-user protection when available. If Windows cannot protect the login, the session is kept only in the running process. Use Disconnect to clear it. If remote revocation fails, review your connected apps in ChatGPT settings. No standard API billing fallback is configured. The app does not import your ChatGPT history or a browser login.

## Privacy and backup

The server listens on 127.0.0.1 only. Use this on a trusted personal computer. Your answers, flashcards, settings and chat history are stored in userdata/study.sqlite and in this browser’s local storage. Study content is not encrypted. Signing in does not upload the database. AI actions send relevant text, recent corrections, level and conversation context to OpenAI. Browser speech services may process voice or text remotely. Manual recordings stay in browser memory until you leave the exercise.

Choose **Settings → Export progress** before moving or replacing the folder. The JSON file contains your learning data and conversations but excludes sign-in credentials. Restore only a trusted export of your own. The backup replaces current progress. Keep one active study tab to avoid save conflicts.

## Development

Run `npm test` for automated checks. The integration suite includes a Windows-only mocked sign-in and credential storage test; no live account is used. To isolate a run, set `SPRACH_PORT` to an unused port and `SPRACH_DATA` to an empty writable directory. Never commit `userdata/`, exported study progress or local credentials.

## AI-assisted development

This personal project was developed with AI assistance. The built-in content and level estimates are practice aids, not validated exam materials. Optional AI tutor output may be inaccurate and should be checked independently.

