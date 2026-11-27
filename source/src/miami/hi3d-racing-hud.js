import {engineTone} from './hi3d-boost-state.js';

const polar=(r,a)=>[150+r*Math.cos(a),132+r*Math.sin(a)];
const ticks=Array.from({length:43},(_,i)=>{
 const a=(135+i*270/42)*Math.PI/180,[x1,y1]=polar(i%6===0?112:115,a),[x2,y2]=polar(120,a);
 return `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" class="${i>=36?'rpm-tick hot':'rpm-tick'}" stroke-opacity="${i%6===0?.9:.3}"/>`;
}).join('');
const numbers=Array.from({length:8},(_,i)=>{const[x,y]=polar(130,(135+i*270/7)*Math.PI/180);return `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" class="rpm-number">${i}</text>`}).join('');
export const RACING_HUD_MARKUP=`
 <div class="race-dial" aria-label="车辆仪表">
  <svg class="rpm-dial" viewBox="0 0 300 260" aria-hidden="true">
   <defs><linearGradient id="rpm-color" x1="0" x2="1"><stop stop-color="#d9fbff"/><stop offset=".7" stop-color="#a3dfeb"/><stop offset="1" stop-color="#f775ba"/></linearGradient></defs>
   <path class="rpm-back" d="M76.46 205.54 A104 104 0 1 1 223.54 205.54"/>
   <path id="rpm-fill" class="rpm-fill" pathLength="100" d="M76.46 205.54 A104 104 0 1 1 223.54 205.54"/>
   ${ticks}${numbers}
  </svg>
  <div class="race-speed"><span class="hud-label">SPEED</span><strong id="speed">0</strong><span class="speed-unit">KM/H</span></div>
  <div class="race-gear"><b id="hud-gear">1</b><span>GEAR</span></div>
  <span class="rpm-caption">RPM × 1000</span>
  <span id="hud-drive-state">AUTOMATIC</span>
 </div>
 <div class="hud-nitro"><b>N₂O</b><div id="boost-track" role="progressbar" aria-label="氮气余量" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i id="boost-fill"></i></div><span id="boost-label">READY</span></div>
 <p id="engine-state" class="hud-accessible" aria-live="off">引擎运行</p>
 <div class="hud-help"><span><kbd>SHIFT</kbd> 氮气</span><span><kbd>E</kbd> 停车下车</span></div>`;

export function createRacingHud(element){
 const $=s=>element.querySelector(s),fill=$('#rpm-fill'),gear=$('#hud-gear'),speed=$('#speed'),status=$('#hud-drive-state');let rpm=1050,activeBefore=false,helpUntil=0;
 function update(dt,{active=false,running=false,speed:velocity=0,throttle=false,boosting=false,braking=false,paused=false}={}){
  if(active&&!activeBefore)helpUntil=performance.now()+5500;activeBefore=active;
  const tone=engineTone({speed:velocity,throttle,boosting,running});
  if(!paused)rpm+=(tone.rpm-rpm)*(1-Math.exp(-Math.max(0,dt)*8));
  const ratio=Math.min(1,Math.max(0,rpm/7000));fill.style.strokeDashoffset=String(100-ratio*100);
  gear.textContent=running?String(tone.gear):'N';speed.textContent=String(Math.round(Math.abs(velocity)*3.6));
  status.textContent=boosting?'NITRO ACTIVE':velocity<-.1?'REVERSE':braking?'BRAKING':'AUTOMATIC';
  element.classList.toggle('is-redline',rpm>5900);element.classList.toggle('is-braking',braking);element.classList.toggle('show-help',active&&performance.now()<helpUntil);
  element.dataset.gear=gear.textContent;element.dataset.rpm=String(Math.round(rpm));
 }
 return {update,get rpm(){return rpm}};
}
