"""Exercise the self-contained Card Table Sounds skill as a fresh installation."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import wave

ROOT=Path(__file__).resolve().parents[1]
SKILL=ROOT/'skills'/'card-table-sounds'

class ExportTests(unittest.TestCase):
    def setUp(self):
        space=tempfile.TemporaryDirectory()
        self.addCleanup(space.cleanup)
        self.home=Path(space.name)
        self.tool=shutil.copytree(SKILL,self.home/'card-table-sounds')
        self.dest=self.home/'in game'

    def invoke(self,*args,fail=False):
        proc=subprocess.run([sys.executable,'-I','-B',str(self.tool/'scripts'/'pick.py'),str(self.dest),*args],
                            cwd=self.home,capture_output=True,text=True)
        self.assertEqual(proc.returncode,2 if fail else 0,proc.stderr)
        return proc

    def test_selection(self):
        self.invoke('draw','select','draw','play','score','--takes','3')
        doc=json.loads((self.dest/'sounds.json').read_text())
        self.assertEqual(len(doc['takes']),12)
        self.assertEqual(len(list(self.dest.glob('*.wav'))),12)
        for take in doc['takes']:
            data=(self.dest/take['file']).read_bytes()
            self.assertEqual(hashlib.sha256(data).hexdigest(),take['sha256'])
            self.assertEqual((ROOT/'docs'/'audio'/take['file']).read_bytes(),data)
        self.assertIn('CC BY 4.0',(self.dest/'CREDITS.txt').read_text())

    def test_all_files_match(self):
        doc=json.loads((ROOT/'docs'/'pack.json').read_text())
        self.invoke(*(item['id'] for item in doc['sounds']))
        self.assertEqual(len(list(self.dest.glob('*.wav'))),80)
        for path in (ROOT/'docs'/'audio').glob('*.wav'):
            self.assertEqual(path.read_bytes(),(self.dest/path.name).read_bytes())

    def test_sprite_exact_boundaries(self):
        self.invoke('draw','reject','win','--sprite','--takes','4')
        meta=json.loads((self.dest/'sounds.json').read_text())
        self.assertEqual(len(meta['spritemap']),12)
        self.assertEqual(meta['resources'],['cards.wav'])
        self.assertIn('sprite',(self.dest/'CREDITS.txt').read_text())
        with wave.open(str(self.dest/'cards.wav'),'rb') as wav:
            rate=wav.getframerate()
            self.assertEqual(rate,48000)
            for i,(key,mark) in enumerate(meta['spritemap'].items()):
                if i:self.assertEqual(wav.readframes(rate//10),b'\x00\x00'*(rate//10))
                self.assertEqual(wav.tell(),round(mark['start']*rate))
                with wave.open(str(ROOT/'docs'/'audio'/(key+'.wav')),'rb') as original:
                    size=original.getnframes()
                    self.assertEqual(wav.readframes(size),original.readframes(size))
                self.assertEqual(wav.tell(),round(mark['end']*rate))
            self.assertEqual(wav.tell(),wav.getnframes())

    def test_overwrite(self):
        self.dest.mkdir()
        keep=self.dest/'sounds.json'
        keep.write_text('preserve')
        self.invoke('draw',fail=True)
        self.assertEqual(keep.read_text(),'preserve')
        self.assertEqual(list(self.dest.iterdir()),[keep])

    def test_bad_args(self):
        for args in [('draw','invented'),('../abc',),('win','--takes','0'),('pass','--takes','6')]:
            self.invoke(*args,fail=True)
            self.assertFalse(self.dest.exists())

    def test_bad_hash(self):
        (self.tool/'assets'/'audio'/'draw-05.wav').write_bytes(b'tampered')
        self.invoke('play','draw',fail=True)
        self.assertFalse(self.dest.exists())

if __name__=='__main__':
    unittest.main()
