"""Rebuild the WAV bundle, waveform previews and one-file player without a network."""
from array import array
from base64 import b64encode
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipInfo, ZipFile
import hashlib
import json
import sys
import wave

BASE=Path(__file__).resolve().parent
DOCS=BASE/'docs'

def preview(values,size=56):
    peak=max(map(abs,values))
    return [max(1,round(14*(max(map(abs,values[i*len(values)//size:(i+1)*len(values)//size]))/peak)**.59))
            for i in range(size)]

def inspect():
    pack=json.loads((DOCS/'pack.json').read_text())
    files={}
    for sound in pack['sounds']:
        for take in sound['takes']:
            name=take['file']
            path=DOCS/name
            if path.resolve().parent!=(DOCS/'audio').resolve() or path.suffix!='.wav':
                raise ValueError('Unexpected WAV path')
            data=path.read_bytes()
            if hashlib.sha256(data).hexdigest()!=take['sha256']:raise ValueError(name)
            with wave.open(str(path),'rb') as wav:
                expected=(1,2,48000,take['samples'])
                if tuple(wav.getparams())[:4]!=expected:raise ValueError(name)
                levels=array('h',wav.readframes(wav.getnframes()))
                if sys.byteorder!='little':levels.byteswap()
            take['peaks']=preview(levels)
            files[name]=b64encode(data).decode('ascii')
    (DOCS/'pack.json').write_text(json.dumps(pack,indent=2)+'\n')
    return pack,files

def script(data):
    return '<script>'+data.replace('</script','<\\/script')+'</script>'

def archive_item(z,name,data):
    info=ZipInfo('card-table/'+name,(2026,12,17,0,0,0))
    info.compress_type=ZIP_DEFLATED
    info.external_attr=0o100644<<16
    z.writestr(info,data)

def build(out):
    out.mkdir(exist_ok=True)
    pack,files=inspect()
    html=(DOCS/'index.html').read_text()
    html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+(DOCS/'style.css').read_text()+'</style>')
    standalone='window.library='+json.dumps(pack,separators=(',',':'))+';window.files='+json.dumps(files)+';'
    html=html.replace('<script src="card-table.js"></script>',script(standalone)+script((DOCS/'card-table.js').read_text()))
    html=html.replace('<script src="player.js"></script>',script((DOCS/'player.js').read_text()))
    html=html.replace('</body>','<!--\n'+(BASE/'LICENSE').read_text().replace('--','- -')+'-->\n</body>')
    (out/'Card-Table.html').write_text(html)
    with ZipFile(out/'card-table-wav.zip','w') as z:
        for filename in sorted(files):
            archive_item(z,filename,(DOCS/filename).read_bytes())
        for name in ['card-table.js','pack.json']:
            archive_item(z,name,(DOCS/name).read_bytes())
        for name in ['LICENSE','AUDIO-LICENCE.md','README.md']:
            archive_item(z,name,(BASE/name).read_bytes())
    sums=[]
    for name in ['card-table-wav.zip','Card-Table.html']:
        path=out/name
        sums.append(hashlib.sha256(path.read_bytes()).hexdigest()+'  '+name)
        print(name,path.stat().st_size)
    (out/'SHA256SUMS').write_text('\n'.join(sums)+'\n')

if __name__=='__main__':
    build(BASE/'dist')
