#!/usr/bin/env python3
"""Records the Arabic in the course's one male voice.
   python3 tools/voice.py                       records every word, sentence and grammar term that has no recording yet
   python3 tools/voice.py --again "هَذَا بَيْتٌ"    records that text again, with a longer last vowel
   python3 tools/voice.py --use FILE.mp3 "بَيْتٌ"  uses your own recording for that text (for example, your own voice)
   Then run  python3 tools/build.py
   Needs ffmpeg and:  pip install onnx onnxruntime numpy
   The voice is the second man in nipponjo's Arabic voices (FastPitch and HiFi-GAN), downloaded the first time (about 250 MB).
   It may be used for non-commercial purposes only: https://github.com/nipponjo/tts_arabic
   The text must have all its vowel marks, because they decide how it is said."""
import hashlib, json, os, re, subprocess, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
import parse, phon
INDEX = os.path.join(HERE, 'voice-index.json'); CACHE = os.path.expanduser('~/.cache/arabic-pictures-voice')
URL = 'https://huggingface.co/nipponjo/tts-arabic-onnx/resolve/main/'
NAMES = '_pad_ _eos_ _sil_ _dbl_ _+_ . , ? ! < b t ^ j H x d * r z s $ S D T Z E g f q k l m n h w y v a u i aa uu ii'.split()
SPEED = .72          # smaller is slower
def model():
    import onnx, onnxruntime as ort
    from onnx import helper, TensorProto
    p = lambda n: os.path.join(CACHE, n + '.onnx'); os.makedirs(CACHE, exist_ok=True)
    for n in ('fp_ms', 'hifigan', 'denoiser'):
        if not os.path.exists(p(n)): print('Downloading the voice:', n); urllib.request.urlretrieve(URL + n + '.onnx', p(n) + '.part'); os.replace(p(n) + '.part', p(n))
    if not os.path.exists(p('sounds')): # the same model, with the length and the pitch of every single sound open to change
        m = onnx.load(p('fp_ms')); g = m.graph
        for i in g.input:
            if i.name == 'pace': i.CopyFrom(helper.make_tensor_value_info('pace', TensorProto.FLOAT, ['batch', 'token']))
            if i.name == 'pitch_add': i.CopyFrom(helper.make_tensor_value_info('pitch_add', TensorProto.FLOAT, ['batch', 'one', 'token']))
        g.output.append(helper.make_tensor_value_info('/Cast_4_output_0', TensorProto.INT64, ['batch', 'token'])); onnx.save(m, p('sounds'))
    return {n: ort.InferenceSession(p(n), providers=['CPUExecutionProvider']) for n in ('sounds', 'hifigan', 'denoiser')}
def record(v, text, last=1.3):
    import numpy as np
    k = phon.spoken(text); end = len(k)
    while k[end - 1] in '.?!,': end -= 1
    # At a stop this voice would swallow the last vowel. So it is made to go on to another word, which is cut off again
    tok = k[:end] + ['_+_', '<', 'a', '_+_', '_eos_']; vowels = [i for i in range(end) if k[i] in phon.VOWELS]
    pace = np.full((1, len(tok)), SPEED, 'float32'); pace[0, vowels[-1]] = SPEED / last
    for i in range(1, end - 1): # a full ay and aw
        if k[i] in ('w', 'y') and k[i - 1] == 'a' and k[i + 1] not in phon.VOWELS: pace[0, i] = SPEED / 2.2; pace[0, i - 1] = SPEED
    for i in range(1, end - 1): # a clear y in qiyam
        if k[i] in ('w', 'y') and k[i - 1] in ('i', 'u') and k[i + 1] in phon.VOWELS: pace[0, i] = SPEED / 3; pace[0, i - 1] = SPEED / 1.3
    pitch = np.zeros((1, 1, len(tok)), 'float32'); a, b = vowels[-3] if len(vowels) > 2 else vowels[0], vowels[-1]
    if not (text.endswith('؟') and re.match('(هَلْ|هَلِ|أَ(?!يْنَ))', text)): # the tune falls at the end, but not in a yes-or-no question
        for i in range(a, end): pitch[0, 0, i] = -.7 * min(1, (i - a + 1) / (b - a + 1))
    mel, frames = v['sounds'].run(None, {'token_ids': np.array([[NAMES.index(x) for x in tok]], 'int64'), 'pace': pace, 'speaker': np.array([1], 'int32'), 'pitch_mul': np.array([1.], 'float32'), 'pitch_add': pitch})
    mel = mel.astype('float32')[:, :, :int(frames[0][:end].sum()) + 3]
    w = v['hifigan'].run(None, {'input': mel})[0][0, 0]
    w = v['denoiser'].run(None, {'audio': w[None].astype('float32'), 'strength': np.array(.005, 'float64')})[0][0].astype('float32')
    w = w / abs(w).max() * .8; n = int(22050 * .03); w[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; m = int(22050 * .006); w[:m] *= np.linspace(0, 1, m)
    e = np.sqrt((w[:len(w) // 220 * 220].reshape(-1, 220) ** 2).mean(1) + 1e-12); level = np.sqrt((e[e > e.max() * .1] ** 2).mean()) # every recording equally loud
    w = np.concatenate([np.zeros(1102, 'float32'), w * min(10 ** (-20.5 / 20) / level, .89 / abs(w).max()), np.zeros(2205, 'float32')]).astype('float32')
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', '22050', '-ac', '1', '-i', '-', '-af', 'highpass=f=60', '-c:a', 'libmp3lame', '-b:a', '48k', '-f', 'mp3', '-'], input=w.tobytes(), capture_output=True, check=True).stdout
def keep(index, text, mp3):
    n = hashlib.sha1(mp3).hexdigest()[:10]; open(os.path.join(ROOT, 'audio', n + '.mp3'), 'wb').write(mp3); index[text] = n
def find(text): # the course's own spelling of it: the marks on a letter can be typed in either order, and the full stop left out
    order = lambda s: re.sub('([\u064b-\u0650\u0652])(\u0651)', r'\2\1', s).strip(' .')
    for t in parse.texts():
        if order(t) == order(text): return t
    sys.exit('That text is not in the course. Copy it, with its vowel marks, from the lesson files: ' + text)
if __name__ == '__main__':
    index = json.load(open(INDEX, encoding='utf-8')) if os.path.exists(INDEX) else {}; arg = sys.argv[1:]; os.makedirs(os.path.join(ROOT, 'audio'), exist_ok=True)
    if arg[:1] == ['--use']: keep(index, find(arg[2]), open(arg[1], 'rb').read())
    else:
        again = arg[:1] == ['--again']; texts = [find(arg[1])] if again else [t for t in parse.texts() if t not in index]
        v = model() if texts else None
        for k, t in enumerate(texts):
            keep(index, t, record(v, t, 1.6 if again else 1.3))
            if len(texts) < 30 or k % 100 == 0: print('Recorded', k + 1, 'of', len(texts), t, flush=True)
    json.dump(index, open(INDEX, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True); print('Now run: python3 tools/build.py')
