"""Assemble only data, usage notes and terms. Requires Python 3.9+ and Node 22."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZIP_STORED, ZipFile, ZipInfo
import wave

ROOT = Path(__file__).resolve().parents[1]
CUES = "shuffle deal draw flip select play pass reject collect toss suit score nudge timeout win lose".split()
NAME = "Card-Table-Godot.zip"
CREDIT = ("Card Table by sabre-coder · https://github.com/sabre-coder/card-table-sounds · "
          "CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/\n")


def check(ok, detail):
    if not ok:
        raise ValueError(detail)


def check_resource(content, files):
    """Read the expected subset of the text format independently of the JS writer."""
    lines = content.splitlines()
    check(lines[0] == '[gd_resource type="AudioStreamRandomizer" format=3]', "Wrong type")
    header = lines.index("[resource]")
    references = {}
    for line in lines[1:header]:
        if not line:
            continue
        match = re.fullmatch(r'\[ext_resource type="AudioStreamWAV" path="([a-z]+-0[1-5]\.wav)" id="([a-z0-9_]+)"\]', line)
        check(match, "Unexpected reference")
        path, key = match.groups()
        check(key not in references and path in files, path)
        references[key] = path
    check(len(references) == 5, "Need five external references")
    fields = {}
    for line in lines[header+1:]:
        k, sep, v = line.partition(" = ")
        check(sep and k not in fields, "Invalid or duplicate field")
        fields[k] = v
    check(fields.pop("streams_count") == "5" and fields.pop("playback_mode") == "0", "Playback")
    for index, path in enumerate(files):
        prefix = f"stream_{index}/"
        match = re.fullmatch(r'ExtResource\("([a-z0-9_]+)"\)', fields.pop(prefix + "stream"))
        check(match and references.get(match.group(1)) == path, "Wrong clip")
        check(fields.pop(prefix + "weight") == "1.0", "Weight")
    check(not fields, "Unknown resource fields")


def build():
    pack = json.loads((ROOT / "docs/pack.json").read_text())
    resources = json.loads(subprocess.check_output(["node", "godot/resources.mjs"], cwd=ROOT))
    check([s["id"] for s in pack["sounds"]] == CUES and set(resources) == set(CUES), "Unexpected actions")
    items = {"README.txt": (ROOT / "godot/README.txt").read_bytes(),
             "AUDIO-LICENCE.md": (ROOT / "AUDIO-LICENCE.md").read_bytes(),
             "CREDIT.txt": CREDIT.encode("utf-8"), "LICENSE": (ROOT / "LICENSE").read_bytes()}
    digests = set()
    for action in pack["sounds"]:
        key = action["id"]
        files = []
        for index, take in enumerate(action["takes"], start=1):
            name = f"{key}-{index:02d}.wav"
            check(take["file"] == "audio/" + name, "Unexpected manifest path")
            file = ROOT / "docs/audio" / name
            check(file.is_file() and not file.is_symlink(), name)
            data = file.read_bytes()
            digest = sha256(data).hexdigest()
            check(digest == take["sha256"] and digest not in digests, name)
            digests.add(digest)
            with wave.open(BytesIO(data), "rb") as wav:
                check(wav.getparams()[:4] == (1, 2, 48000, take["samples"]), name)
                check(len(wav.readframes(take["samples"])) == take["samples"] * 2, "Truncated PCM")
            files.append(name)
            items[key + "/" + name] = data
        check_resource(resources[key], files)
        items[f"{key}/{key}.tres"] = resources[key].encode("utf-8")
    check(len(items) == 100 and len(digests) == 80, "Wrong entry count")
    dest = BytesIO()
    with ZipFile(dest, "w", compression=ZIP_STORED) as archive:
        for path, data in sorted(items.items()):
            item = ZipInfo("CardTable/" + path, (2026, 12, 17, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            archive.writestr(item, data)
    raw = dest.getvalue()
    with ZipFile(BytesIO(raw)) as z:
        check(z.testzip() is None and len(z.namelist()) == len(items), "Invalid archive")
        for path, data in items.items():
            check(z.read("CardTable/" + path) == data, path)
    return raw


if __name__ == "__main__":
    data = build()
    out = ROOT / "dist"
    out.mkdir(exist_ok=True)
    (out / NAME).write_bytes(data)
    line = sha256(data).hexdigest() + "  " + NAME + "\n"
    (out / "GODOT-SHA256SUMS").write_text(line, encoding="ascii")
    print("16 randomizers, 80 WAVs, 4 text files ·", len(data), "bytes")
    print(line, end="")
