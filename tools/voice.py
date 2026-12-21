# Records the coach's lines with Kokoro (Apache-2.0), voice af_heart. Lines already recorded are kept.
# usage: python voice.py lines.json <kokoro folder> <app folder>
# lines.json = { "core": [[text, spoken]], "rest": [[text, spoken]] }
import sys, json, hashlib, subprocess, os
import numpy as np
from kokoro_onnx import Kokoro
j = json.load(open(sys.argv[1], encoding='utf8')); kdir, app = sys.argv[2], sys.argv[3]; out = os.path.join(app, 'voice'); os.makedirs(out, exist_ok=True)
k = Kokoro(f'{kdir}/kokoro-v1.0.onnx', f'{kdir}/voices-v1.0.bin'); vo = {}; ncore = 0; secs = 0
for part in ('core', 'rest'):
    for text, spoken in j[part]:
        f = hashlib.sha1(('af_heart1.05|' + spoken).encode()).hexdigest()[:10] + '.mp3'; vo[text] = f; ncore += part == 'core'; p = os.path.join(out, f)
        if os.path.exists(p) and os.path.getsize(p) > 500: continue
        a, sr = k.create(spoken, voice='af_heart', speed=1.05, lang='en-us'); a = np.asarray(a, dtype=np.float32); a = a * min(4, .89 / max(1e-3, float(np.abs(a).max()))); secs += len(a) / sr
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', p], input=a.tobytes(), check=True)
        if len(vo) % 50 == 0: print(len(vo), round(secs), flush=True)
keep = set(vo.values())
for f in os.listdir(out):
    if f not in keep: os.remove(os.path.join(out, f))
with open(os.path.join(app, 'js', 'data-voice.js'), 'w', encoding='utf8', newline='\n') as o:
    o.write('// Recorded coach lines: text -> file in voice/. Made by tools/voice.py. The first CORE lines are the everyday ones.\nexport const CORE = %d;\nexport const VO = %s;\n' % (ncore, json.dumps(vo, ensure_ascii=False, indent=0)))
print('done', len(vo), 'files', len(keep), 'MB', round(sum(os.path.getsize(os.path.join(out, f)) for f in keep) / 1e6, 1))
