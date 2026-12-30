import fs from 'fs';import * as at from '@coderline/alphatab';const st=new at.Settings();
const s=at.importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(fs.readFileSync(process.argv[2])),st);fs.writeFileSync('out.gp',new at.exporter.Gp7Exporter().export(s,st));
