"""Rebuild offline cues and waveform peaks from the three bundled recordings."""
from pathlib import Path
import array, json, math, os, subprocess, wave
ROOT = Path(__file__).resolve().parents[1]
RHUBARB = Path(os.environ.get('RHUBARB_BIN', ROOT / 'tools/Rhubarb-Lip-Sync-1.14.0-macOS/rhubarb'))
for sample in json.loads((ROOT / 'public/assets/audio/samples_v01.json').read_text()):
    folder = ROOT / 'public' / sample['base'].lstrip('/')
    subprocess.run([str(RHUBARB), '-f', 'json', '-r', 'pocketSphinx', '--extendedShapes', 'GHX', '--threads', '2', '-d', 'transcript.txt', '-o', 'cues.json', 'speech.wav'], cwd=folder, check=True)
    # Keep the analyzer's timeline unchanged; use a portable input filename.
    cues = json.loads((folder / 'cues.json').read_text())
    cues['metadata']['soundFile'] = 'speech.wav'
    (folder / 'cues.json').write_text(json.dumps(cues, indent=2) + '\n')
    with wave.open(str(folder / 'speech.wav')) as wav:
        assert wav.getnchannels() == 1 and wav.getsampwidth() == 2
        frames = array.array('h', wav.readframes(wav.getnframes()))
    size = math.ceil(len(frames) / 800)
    peaks = [[round(min(frames[i:i+size]) / 32768, 5), round(max(frames[i:i+size]) / 32768, 5)] for i in range(0, len(frames), size)]
    (folder / 'waveform.json').write_text(json.dumps({'duration': sample['duration'], 'peaks': peaks}) + '\n')
    print(sample['id'], sample['duration'], 'seconds;', len(cues['mouthCues']), 'cues;', sorted(set(c['value'] for c in cues['mouthCues'])))
