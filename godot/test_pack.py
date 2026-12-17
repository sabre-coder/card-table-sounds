"""Check the generated archive without requiring a Godot installation."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re
import runpy
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

spec = runpy.run_path(str(Path(__file__).with_name("build.py")))
CUES = spec["CUES"]
ROOT = spec["ROOT"]


class SoundPack(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw = spec["build"]()

    def test_rebuild(self):
        self.assertEqual(self.raw, spec["build"]())
        self.assertEqual(self.raw, (ROOT / "dist" / spec["NAME"]).read_bytes())
        self.assertEqual(sha256(self.raw).hexdigest() + "  " + spec["NAME"] + "\n",
                         (ROOT / "dist/GODOT-SHA256SUMS").read_text())

    def test_copy_whole_folder_or_one_group(self):
        allowed = {"CardTable/" + name for name in ["LICENSE", "CREDIT.txt", "AUDIO-LICENCE.md", "README.txt"]}
        for cue in CUES:
            allowed.add(f"CardTable/{cue}/{cue}.tres")
            allowed.update(f"CardTable/{cue}/{cue}-0{i}.wav" for i in range(1, 6))
        with ZipFile(BytesIO(self.raw)) as z, TemporaryDirectory() as root:
            self.assertEqual(set(z.namelist()), allowed)
            self.assertEqual(len(z.namelist()), len(allowed))
            for item in z.infolist():
                self.assertEqual(item.external_attr >> 16, 0o100644)
            self.assertEqual(z.read("CardTable/CREDIT.txt").decode(), spec["CREDIT"])
            for notice in ("LICENSE", "AUDIO-LICENCE.md"):
                self.assertEqual(z.read("CardTable/"+notice), (ROOT / notice).read_bytes())
            z.extractall(root)
            for cue in CUES:
                group = Path(root, "CardTable", cue)
                moved = Path(root, "Game assets", "Foley", "テスト", "sound " + cue)
                moved.parent.mkdir(exist_ok=True, parents=True)
                for folder in (group, moved):
                    if folder == moved:
                        group.rename(moved)
                    resource = (folder / (cue + ".tres")).read_text()
                    paths = re.findall(' path="([^"]+)"', resource)
                    self.assertEqual(paths, [f"{cue}-0{n}.wav" for n in range(1, 6)])
                    for name in paths:
                        self.assertEqual((folder / name).read_bytes(), (ROOT / "docs/audio" / name).read_bytes())

    def test_reject_broken_resources(self):
        with ZipFile(BytesIO(self.raw)) as z:
            draw = z.read("CardTable/draw/draw.tres").decode()
        files = [f"draw-0{n}.wav" for n in range(1, 6)]
        for before, after in [
            ('path="draw', 'path="../draw'), ("draw-01.wav", "draw-05.wav"),
            ("1_clip", "2_clip"), ("5_clip", "unknown"), ("streams_count = 5", "streams_count = 6"),
            ("playback_mode = 0", "playback_mode = 1"), ("stream_0/weight = 1.0", "stream_0/weight = 0.0"),
            ("AudioStreamWAV", "AudioStreamMP3"), ("[resource]", "[resource]\nextra = null"),
            ("stream_4/stream", "stream_3/stream"),
        ]:
            with self.subTest(change=after), self.assertRaises((ValueError, KeyError)):
                spec["check_resource"](draw.replace(before, after, 1), files)


if __name__ == "__main__":
    unittest.main()
