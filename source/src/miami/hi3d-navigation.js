import {DISTRICT} from './hi3d-route.js';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const baseNodes=new Map(DISTRICT.nav.nodes.map(([id,x,z])=>[id,{x,z}]));
function project(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));return {x:a.x+t*dx,z:a.z+t*dz,t}}
function attachment(p){let best;for(const [a,b]of DISTRICT.nav.edges){const q=project(p,baseNodes.get(a),baseNodes.get(b)),d=distance(p,q);if(!best||d<best.distance)best={a,b,q,distance:d}}return best}
// Project onto graph edges, not just nearest intersections; reroutes work halfway down a street.
export function findRoute(start,goal,yaw){
 if(![start.x,start.z,goal.x,goal.z].every(Number.isFinite))return [];
 const A=attachment(start),B=attachment(goal),nodes=new Map(baseNodes),adj=new Map([...nodes.keys()].map(k=>[k,[]]));
 function link(a,b){const w=distance(nodes.get(a),nodes.get(b));adj.get(a).push([b,w]);adj.get(b).push([a,w])}
 for(const [a,b]of DISTRICT.nav.edges)link(a,b);
 for(const [id,a]of [['@start',A],['@goal',B]]){nodes.set(id,a.q);adj.set(id,[]);link(id,a.a);link(id,a.b)}
 if(A.a===B.a&&A.b===B.b)link('@start','@goal');
 const costs=new Map([['@start',0]]),prev=new Map(),open=new Set(['@start']);
 while(open.size){let id=[...open].reduce((a,b)=>costs.get(a)<costs.get(b)?a:b);open.delete(id);if(id==='@goal')break;
  for(const [next,w]of adj.get(id)){const p=nodes.get(id),q=nodes.get(next);const heading=id==='@start'&&Number.isFinite(yaw)&&w>.01?Math.abs(angleDelta(Math.atan2(q.x-p.x,q.z-p.z),yaw))*15:0;const v=costs.get(id)+w+heading;
   if(v<(costs.get(next)??Infinity)){costs.set(next,v);prev.set(next,id);open.add(next)}}
 }
 if(!costs.has('@goal'))return [];
 let id='@goal',path=[];while(id){path.unshift(nodes.get(id));id=prev.get(id)}path.unshift({x:start.x,z:start.z});path.push({x:goal.x,z:goal.z});
 return path.filter((p,i)=>i===0||distance(p,path[i-1])>.15).map(p=>({x:p.x,z:p.z}));
}
export function routeDistance(path){let sum=0;for(let i=1;i<path.length;i++)sum+=distance(path[i-1],path[i]);return sum}
export function routeInstruction(path,yaw){
 if(path.length<2)return '正在定位道路';const total=routeDistance(path);if(total<12)return '目的地就在附近 · 请慢速泊车';
 if(Math.hypot(path[0].x-42,path[0].z+20)<18)return '沿环岛外侧通过 · 保持车道';
 let travelled=0;
 for(let i=1;i<path.length-1;i++){
  travelled+=distance(path[i-1],path[i]);if(travelled<5)continue;
  const a=Math.atan2(path[i].x-path[i-1].x,path[i].z-path[i-1].z),b=Math.atan2(path[i+1].x-path[i].x,path[i+1].z-path[i].z),turn=angleDelta(b,a);
  if(Math.abs(turn)>.5&&travelled<65)return `${Math.round(travelled)} m 后${turn<0?'右转':'左转'}`;
 }
 const first=path.find(p=>distance(p,path[0])>8)||path.at(-1),heading=Math.atan2(first.x-path[0].x,first.z-path[0].z);
 if(Number.isFinite(yaw)&&Math.abs(angleDelta(heading,yaw))>2.3)return '请在前方路口安全掉头';
 return `沿当前道路前行 · 剩余 ${Math.round(total)} m`;
}
