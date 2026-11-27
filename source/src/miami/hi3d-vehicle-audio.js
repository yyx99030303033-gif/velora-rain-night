import {engineTone} from './hi3d-boost-state.js';

// Local synthesis only: no MP3/media elements, network requests, music, or third-party samples.
export function createVehicleAudio({onStatus=()=>{}}={}){
 let context=null,graph=null,muted=false,unavailable=false,activated=false,hornUntil=0,rpm=1050,lastFrame=null;
 try{muted=localStorage.getItem('velora.audio.muted')==='1'}catch{}
 function foreground(){return !document.hidden&&document.hasFocus()}
 function status(){return {state:context?.state||'locked',muted,activated,unavailable,rpm,gear:lastFrame?.gear||1}}
 function target(p,v,t,tau=.045){p.setTargetAtTime(v,t,tau)}
 function build(ctx){
  const master=ctx.createGain();master.gain.value=0;
  const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=16;limiter.ratio.value=5;limiter.attack.value=.006;limiter.release.value=.14;master.connect(limiter);limiter.connect(ctx.destination);
  const analyser=ctx.createAnalyser();analyser.fftSize=512;master.connect(analyser);
  const record=ctx.createMediaStreamDestination();limiter.connect(record);
  const engine=ctx.createGain();engine.gain.value=0;engine.connect(master);
  const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=360;filter.Q.value=.5;
  const soften=ctx.createBiquadFilter();soften.type='lowpass';soften.frequency.value=700;soften.Q.value=.5;filter.connect(soften);soften.connect(engine);
  const real=new Float32Array(13),imag=new Float32Array(13);for(let i=1;i<13;i++)imag[i]=Math.pow(i,-1.9)*(i%2?.85:.62);
  const wave=ctx.createPeriodicWave(real,imag),oscillators=[];
  for(const [ratio,volume,type]of [[1,.50,'wave'],[.5,.34,'sine'],[1.006,.10,'triangle']]){const o=ctx.createOscillator(),g=ctx.createGain();if(type==='wave')o.setPeriodicWave(wave);else o.type=type;g.gain.value=volume;o.frequency.value=35*ratio;o.connect(g);g.connect(filter);o.start();oscillators.push({o,ratio})}
  const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);let seed=60125;
  for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1}
  const noise=ctx.createBufferSource();noise.buffer=buffer;noise.loop=true;noise.start();
  function noiseBus(type,freq,q=1){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const gain=ctx.createGain();gain.gain.value=0;noise.connect(f);f.connect(gain);gain.connect(master);return {f,gain}}
  const intake=noiseBus('lowpass',360,.5),boost=noiseBus('lowpass',480,.5),tyres=noiseBus('lowpass',900,.5),rain=noiseBus('lowpass',950,.5),wind=noiseBus('lowpass',240,.5),rumble=noiseBus('bandpass',115,.55);
  const horn=ctx.createGain();horn.gain.value=0;horn.connect(master);for(const f of [349.2,440]){const o=ctx.createOscillator();o.type='triangle';o.frequency.value=f;o.connect(horn);o.start()}
  return {master,limiter,analyser,record,engine,filter,oscillators,intake,boost,tyres,rain,wind,rumble,horn};
 }
 async function unlock(){
  if(unavailable||muted||!foreground())return false;
  activated=true;
  try{if(!context){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('浏览器不支持音频');context=new C({latencyHint:'interactive'});graph=build(context)}if(context.state==='suspended')await context.resume();onStatus(status());return context.state==='running'}
  catch{unavailable=true;onStatus(status());return false}
 }
 function silence(){if(!graph)return;const t=context.currentTime;graph.master.gain.cancelScheduledValues(t);graph.master.gain.setValueAtTime(0,t);hornUntil=0}
 function suspend(){silence();if(context?.state==='running')void context.suspend().catch(()=>{});onStatus(status())}
 function resume(){return activated?unlock():Promise.resolve(false)}
 function setMuted(value){muted=!!value;try{localStorage.setItem('velora.audio.muted',muted?'1':'0')}catch{}if(muted)silence();else unlock();onStatus(status());return muted}
 function update(dt,{running=false,speed=0,throttle=false,braking=false,steer=0,boosting=false,paused=false,indoors=false,horn=false}={}){
  const tone=engineTone({speed,throttle,boosting,running});lastFrame=tone;if(!graph)return;
  const t=context.currentTime,live=activated&&foreground()&&!paused&&!muted&&context.state==='running';
  rpm+=(Math.max(1050,tone.rpm)-rpm)*(1-Math.exp(-Math.max(0,dt)*(throttle?10:5)));
  // Low firing fundamental plus sub-bass, with a 24 dB/octave softened upper range.
  const frequency=rpm*2/60;
  for(const {o,ratio}of graph.oscillators)target(o.frequency,frequency*ratio,t,.055);
  target(graph.filter.frequency,240+(throttle?120:0)+rpm*.045,t,.08);
  const load=throttle?.32:.24;
  target(graph.engine.gain,live&&running?load+(boosting?.035:0):0,t,.035);
  target(graph.rumble.gain.gain,live&&running?(throttle?.065:.035):0,t,.06);
  target(graph.rumble.f.frequency,90+rpm*.018,t,.08);
  target(graph.intake.gain.gain,live&&running&&throttle?.014:0,t);
  target(graph.boost.gain.gain,live&&boosting?.045:0,t,.025);
  const scrub=running&&Math.abs(speed)>3?Math.min(1,Math.abs(steer)*Math.abs(speed)*.22+(braking?.5:0)):0;
  target(graph.tyres.gain.gain,live?scrub*.018:0,t);
  target(graph.rain.gain.gain,live?(indoors?.0006:.002):0,t,.12);
  target(graph.wind.gain.gain,live&&running?Math.min(.012,Math.abs(speed)*.0008):0,t);
  target(graph.horn.gain,live&&(horn||t<hornUntil)?.055:0,t,.015);
  if(live)target(graph.master.gain,.65,t,.025);else silence();
 }
 function horn(){if(context)hornUntil=context.currentTime+.28}
 return {unlock,resume,update,silence,suspend,setMuted,toggleMute:()=>setMuted(!muted),horn,get status(){return status()},get context(){return context},get analyser(){return graph?.analyser},get captureStream(){return graph?.record.stream},get lastFrame(){return lastFrame},async dispose(){silence();if(context)await context.close()}};
}
