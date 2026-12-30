import fs from 'fs';import path from 'path';import * as at from '@coderline/alphatab';
const dir=process.argv[2],st=new at.Settings();
const F=['fret','string','isTieDestination','isHammerPullOrigin','isPalmMute','isLetRing','isStaccato','isGhost','isDead','harmonicType','bendType','slideInType','slideOutType','vibrato','leftHandFinger','accentuated','trillValue'];
const notes=s=>{const o=[];for(const t of s.tracks)for(const sf of t.staves)for(const b of sf.bars)for(const v of b.voices)for(const be of v.beats)for(const n of be.notes)o.push([be.duration,be.dots,be.absolutePlaybackStart,n.realValue,...F.map(k=>n[k]),(n.bendPoints||[]).map(p=>+p.offset.toFixed(4)+':'+p.value).join()].join('|'));return o};
let ok=0,n=0,rtOk=0,midiOk=0,ms=[],fail=[],diff=[],shared=0;
for(const f of fs.readdirSync(dir).filter(f=>/\.(gp|gp3|gp4|gp5|gpx)$/i.test(f))){n++;const p=path.join(dir,f);let s;
 try{const t=performance.now();s=at.importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(fs.readFileSync(p)),st);ms.push([performance.now()-t,f]);ok++}catch(e){fail.push(f+': '+String(e.message).slice(0,90));continue}
 const ch=s.tracks.map(t=>t.playbackInfo.primaryChannel);if(new Set(ch).size<ch.length)shared++;
 try{const mf=new at.midi.MidiFile();new at.midi.MidiFileGenerator(s,st,new at.midi.AlphaSynthMidiFileHandler(mf)).generate();midiOk++}catch(e){fail.push('MIDI '+f+': '+e.message)}
 try{const a=notes(s);const b=new at.exporter.Gp7Exporter().export(s,st);const s2=at.importer.ScoreLoader.loadScoreFromBytes(b,st);const c=notes(s2);const d=a.filter((x,i)=>x!==c[i]).length+Math.abs(a.length-c.length);if(d===0)rtOk++;else{const i=a.findIndex((x,i)=>x!==c[i]);const A=(a[i]||'').split('|'),C=(c[i]||'').split('|');const N=['dur','dots','start','pitch',...F,'bend'];diff.push(`${f} ${d}/${a.length} `+N.filter((_,j)=>A[j]!==C[j]).map(k=>k+':'+A[N.indexOf(k)]+'>'+C[N.indexOf(k)]).join(' ').slice(0,120))}}catch(e){fail.push('EXP '+f+': '+String(e.message).slice(0,90))}}
ms.sort((a,b)=>b[0]-a[0]);
console.log(`== ${path.basename(dir)}: import ${ok}/${n} midi ${midiOk} roundtripGp7 ${rtOk} canalesCompartidos ${shared} peor ${ms[0]?.[0].toFixed(0)}ms ${ms[0]?.[1]}`);
fail.forEach(x=>console.log('  FAIL',x));diff.forEach(x=>console.log('  DIFF',x));
