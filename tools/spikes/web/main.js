import * as at from '@coderline/alphatab';
window.at=at;window.log=[];const t0=performance.now();
const api=window.api=new at.AlphaTabApi(document.getElementById('at'),{core:{file:'/canon.gp5',fontDirectory:'/font/'},display:{layoutMode:at.LayoutMode.Page},player:{playerMode:at.PlayerMode.EnabledSynthesizer,soundFont:'/soundfont/default.sf3',scrollElement:document.getElementById('vp')}});
const l=(k,v)=>log.push([Math.round(performance.now()-t0),k,v]);
api.scoreLoaded.on(s=>l('scoreLoaded',s.tracks.length));api.renderFinished.on(()=>l('renderFinished'));api.postRenderFinished.on(()=>l('postRender'));
api.soundFontLoaded.on(()=>l('soundFont'));api.playerReady.on(()=>l('playerReady'));api.error.on(e=>l('ERROR',e.message));
window.beats=[];api.activeBeatsChanged.on(e=>beats.push([Math.round(performance.now()),e.activeBeats.map(b=>b.voice.bar.staff.track.index+':'+b.notes.map(n=>n.string+'/'+n.fret+'='+n.realValue).join('+'))]));
window.pos=[];api.playerPositionChanged.on(e=>pos.push([Math.round(performance.now()),Math.round(e.currentTime),e.currentTick,e.isSeek]));
