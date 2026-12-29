#!/usr/bin/env python3
"""Records the Arabic in the course's one male voice.
   python3 tools/voice.py                       records every word, sentence and grammar term that has no recording yet
   python3 tools/voice.py --again "هَذَا بَيْتٌ"    records that text again
   python3 tools/voice.py --use FILE.mp3 "بَيْتٌ"  uses your own recording for that text (for example, your own voice)
   Then run  python3 tools/build.py
   Needs ffmpeg and:  pip install piper-tts numpy
   The voice is Piper's ar_JO-kareem, downloaded the first time. The text must have all its vowel marks, because they decide how it is said."""
import hashlib, json, os, re, subprocess, sys, tarfile, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
import parse, phon
INDEX = os.path.join(HERE, 'voice-index.json'); CACHE = os.path.expanduser('~/.cache/arabic-pictures-voice')
URL = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-ar_JO-kareem-medium.tar.bz2'
def model():
    f = os.path.join(CACHE, 'vits-piper-ar_JO-kareem-medium', 'ar_JO-kareem-medium.onnx')
    if not os.path.exists(f):
        os.makedirs(CACHE, exist_ok=True); t = os.path.join(CACHE, 'k.tar.bz2'); print('Downloading the voice'); urllib.request.urlretrieve(URL, t)
        with tarfile.open(t) as z: z.extractall(CACHE, filter='data')
    try: from piper_tts import PiperVoice
    except ImportError: from piper import PiperVoice
    return PiperVoice.load(f)
def record(v, text, speed=1.22, noise=.4, width=.5):
    import numpy as np
    ids = v.phonemes_to_ids(list(phon.ipa(text)))
    a = np.asarray(v.session.run(None, {'input': np.array([ids], 'int64'), 'input_lengths': np.array([len(ids)], 'int64'), 'scales': np.array([noise, speed, width], 'float32')})[0], 'float32').ravel()
    i = np.where(abs(a) > abs(a).max() * .012)[0]; a = a[max(0, i[0] - 1300):i[-1] + 2600]
    a = np.concatenate([np.zeros(1100, 'float32'), a, np.zeros(1700, 'float32')])
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', '22050', '-ac', '1', '-i', '-', '-af', 'highpass=f=65,treble=g=2:f=3800,dynaudnorm=f=250:g=5:p=0.85:m=6,alimiter=limit=0.93', '-c:a', 'libmp3lame', '-b:a', '40k', '-f', 'mp3', '-'], input=a.tobytes(), capture_output=True, check=True).stdout
def keep(index, text, mp3):
    n = hashlib.sha1(mp3).hexdigest()[:10]; open(os.path.join(ROOT, 'audio', n + '.mp3'), 'wb').write(mp3); index[text] = n
if __name__ == '__main__':
    index = json.load(open(INDEX, encoding='utf-8')) if os.path.exists(INDEX) else {}; arg = sys.argv[1:]; os.makedirs(os.path.join(ROOT, 'audio'), exist_ok=True)
    if arg[:1] == ['--use']: keep(index, arg[2], open(arg[1], 'rb').read())
    else:
        texts = [arg[1]] if arg[:1] == ['--again'] else [t for t in parse.texts() if t not in index]
        v = model() if texts else None
        for k, t in enumerate(texts):
            keep(index, t, record(v, t))
            if len(texts) < 30 or k % 100 == 0: print('Recorded', k + 1, 'of', len(texts), t, flush=True)
    json.dump(index, open(INDEX, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True); print('Now run: python3 tools/build.py')
