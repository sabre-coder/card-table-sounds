"""Pick card game WAVs or build one audio sprite. Local files only."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import wave

BASE=Path(__file__).resolve().parent.parent/'assets'
RATE=48000
GAP=RATE//10

def selected(ids, count):
    library=json.loads((BASE/'pack.json').read_text(encoding='utf8'))['sounds']
    by_id={row['id']:row for row in library}
    for action in dict.fromkeys(ids):
        if action not in by_id:
            raise ValueError(f'Unknown action {action!r}. Choose from {", ".join(by_id)}.')
        takes=by_id[action]['takes'][:count]
        if len(takes)!=count:
            raise ValueError('Not enough takes in this installation')
        for i,take in enumerate(takes,1):
            if not action.isascii() or not action.isalpha():
                raise ValueError('Bad action name')
            key=f'{action}-{i:02d}'
            name=key+'.wav'
            source=BASE/'audio'/name
            if source.resolve().parent!=(BASE/'audio').resolve():
                raise ValueError('Bad WAV path')
            wav=source.read_bytes()
            if hashlib.sha256(wav).hexdigest()!=take['sha256']:
                raise ValueError('Mismatched file '+name)
            with wave.open(io.BytesIO(wav),'rb') as f:
                if tuple(f.getparams())[:4]!=(1,2,RATE,take['samples']):
                    raise ValueError('Unexpected format in '+name)
                frames=f.readframes(f.getnframes())
                if len(frames)!=2*take['samples']:
                    raise ValueError('Incomplete WAV '+name)
            entry=dict(id=action,file=name,samples=take['samples'],
                       duration=take['samples']/RATE,sha256=take['sha256'])
            yield key,entry,wav,frames

def build(actions,count,sprite):
    cues=list(selected(actions,count))
    credit=(BASE/'CREDITS.txt').read_text(encoding='utf-8')
    data={}
    if sprite:
        stream=io.BytesIO()
        markers={}
        sample=0
        with wave.open(stream,'wb') as f:
            f.setparams((1,2,RATE,0,'NONE','not compressed'))
            for i,(key,take,_,frames) in enumerate(cues):
                if i:
                    f.writeframesraw(b'\0\0'*GAP)
                    sample+=GAP
                end=sample+take['samples']
                markers[key]=dict(start=sample/RATE,end=end/RATE,loop=False)
                f.writeframesraw(frames)
                sample=end
        data['cards.wav']=stream.getvalue()
        manifest=dict(resources=['cards.wav'],spritemap=markers,
                      sampleRate=RATE,sha256=hashlib.sha256(data['cards.wav']).hexdigest())
        credit+='\nSelected WAVs joined into one audio sprite with silent gaps.\n'
    else:
        data={row['file']:wav for _,row,wav,_ in cues}
        manifest=dict(sampleRate=RATE,takes=[row for _,row,_,_ in cues])
    data['sounds.json']=(json.dumps(manifest,indent=2)+'\n').encode()
    data['CREDITS.txt']=credit.encode()
    return data,len(cues)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination',type=Path,help='New output folder')
    parser.add_argument('ids',nargs='+',help='e.g. draw select play')
    parser.add_argument('--takes',type=int,choices=range(1,6),default=5)
    parser.add_argument('--sprite',action='store_true',help='One combined WAV and a timed spritemap')
    args=parser.parse_args()
    try:
        files,n=build(args.ids,args.takes,args.sprite)
        args.destination.mkdir(exist_ok=False)
        for name,data in files.items():
            with (args.destination/name).open('xb') as f:
                f.write(data)
    except (OSError,ValueError,KeyError,wave.Error) as error:
        parser.error(str(error))
    print(f'Exported {n} sounds to {args.destination}. Include the audio credit from CREDITS.txt.')

if __name__=='__main__':
    main()
