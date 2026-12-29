# Classical Arabic in Pictures

Learn Arabic grammar by seeing, hearing and analysing it: the 56 lessons of *Hidayat al-Nahw* (الهداية في النحو), with pictures, iʿrab and recordings in one male voice.

**Open it:** https://zax1972-rgb.github.io/Learn-Classical-Arabic-Rosetta-Stone-Style/

- **Contents** is the home page. It lists every lesson, in eight parts, with its progress and test score.
- **Each lesson** has seven steps (Pictures, Listening, Reading, Grammar, Iʿrab, Writing and Speaking) and ends with a **test** on its words, rules and iʿrab. The pass mark is 80%.
- **Each lesson page** also has the rules, the words, every example sentence with its full iʿrab, and the book's questions with answers to check.
- **Flashcards** cover the words, sentences, endings, iʿrab and rules of any lesson, and the mistakes from your last test.
- **My scores** is the student's panel: the score for every lesson, split into words and grammar. Several students can share one device, each with their own scores.

## Switch the site on (once)

In this repository on GitHub, open **Settings**, then **Pages**. Under *Build and deployment* choose **Deploy from a branch**, pick **main** and **/ (root)**, and press **Save**. The site appears a minute or two later.

## Use it offline

Press **Download for offline use** on the home page. Do this once on each device; after that every lesson works without the internet.

- **iPhone or iPad:** first tap Share, then **Add to Home Screen**. Open it from there, then press the download button.
- **Computer or USB stick:** **Save it as one file** gives you `Classical-Arabic-in-Pictures.html`, which holds the whole course and opens in any browser.

Progress and scores are kept on the device only, so a teacher cannot see them from another device. To move them, press **Aa**, then **Save a copy**, and load that file on the other device. **My scores** can also be printed or saved as a PDF.

## Where the content comes from

The lesson titles, rules, 390 worked examples, their iʿrab, the exercise sentences and the questions come from the *Hidayat al-Nahw: All 56 Lessons* slides. Added for this app, with the help of AI (Claude): the full vowel marks, the word lists and meanings, the pictures, the answer choices, the English of each iʿrab, the iʿrab of the exercise sentences, and the answers to the questions. A teacher should check these before relying on them.

A few slips in the slides are corrected in the app. They are listed at `SLIPS` in `tools/parse.py`:

| Lesson | Word | The slides say | The app says |
| --- | --- | --- | --- |
| 37 | تقلْ | مجزوم بحذف حرف العلة | مجزوم وعلامة جزمه السكون، وحُذفت الواو لالتقاء الساكنين |
| 41 | أحسِنْ | مبني على الفتح | مبني على الفتح المقدر |
| 44 | خلا (the particle) | مبني على الفتح المقدر | مبني على السكون |
| 47 | إمّا | مبني على الفتح | مبني على السكون |
| 47, 49 | حتى، بلى | السكون المقدر | السكون |
| 53 | أمّا | مبني على الفتح | مبني على السكون |

The app also notes the estimated fatha in عندي, and the passing vowel in words such as مِنَ البيتِ and اكتبِ الدرسَ.

## Change the course

| To change | Do this |
| --- | --- |
| A sentence, word, picture or answer | Edit `tools/content/l1.txt` to `l3.txt` |
| The rules, or the iʿrab of an example | Edit `tools/content/book.json` |
| The meaning shown when a word is tapped | Edit `tools/content/gloss.txt` |
| A picture | Put a square `.webp` in `pics/` and use its name in the lesson file |
| A number, day or place picture | Use its code in the lesson file, such as `num:15`, then run `python3 tools/cards.py` to make it |
| A recording | `python3 tools/voice.py --use my-recording.mp3 "بَيْتٌ"` uses your own recording for that word or sentence |

Then run `python3 tools/voice.py` (records anything new) and `python3 tools/build.py` (checks everything against the book, then writes `course.js`, `files.json` and the one-file copy).

A lesson file looks like this:

```
== 1
W طَالِبٌ=student=schoolboy
S كَتَبَ *الطَّالِبُ الدَّرْسَ=write
S لَنْ ^يَخْرُجَ الْوَلَدُ=!goout
X ذَهَبَ الْوَلَدُ إِلَى *السُّوقِ=The boy went to the market.=go+market :: F;fa;H;j:إلى
```

`W` is a word, `S` an example from the book, `X` an exercise sentence with its iʿrab. A star before a noun, or `^` before a verb, makes its three endings the choices in the Grammar step. `[right|wrong|wrong]` gives the choices outright. The picture codes, such as `write@past` or `man*3`, are listed at the top of `pics.js`.

## Credits

- Pictures: from the [K2S-Arabic](https://github.com/zax1972-rgb/K2S-Arabic) and [FSTU-Urdu-Rosetta-Stone](https://github.com/zax1972-rgb/FSTU-Urdu-Rosetta-Stone) sites. The new ones were painted to match with Stability AI's [SDXL-Turbo](https://huggingface.co/stabilityai/sdxl-turbo) picture model, which has its own licence: check it before any commercial use
- Lettering on the number and calendar pictures: Baloo 2, Baloo Bhaijaan 2 and Noto Nastaliq Urdu, under the SIL Open Font License
- Voice: the [Piper](https://github.com/OHF-Voice/piper1-gpl) voice `ar_JO-kareem`. Its [model card](https://huggingface.co/rhasspy/piper-voices/blob/main/ar/ar_JO/kareem/medium/MODEL_CARD) does not name a licence: check before any commercial use. The pronunciation rules are in `tools/phon.py`; every ending is read in full, even at a stop, so that the iʿrab can be heard
- Voice of lesson 1 (a trial): the second man in [nipponjo's Arabic voices](https://github.com/nipponjo/tts_arabic) (FastPitch and HiFi-GAN). They were trained partly on speech made with Coqui XTTS-v2, so they are for non-commercial use only. The recordings are listed in `tools/voice-trial.json`: delete that file and run `python3 tools/build.py` to give lesson 1 the course's main voice again
- Fonts: Scheherazade New and Alegreya Sans, under the [SIL Open Font License](fonts/OFL.txt)
