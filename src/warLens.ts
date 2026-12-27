import * as T from 'three'
import {Fighter} from './warMotion.ts'

const {sin,cos,atan2,abs,exp,max,min}=Math
// Optional spectator camera in the two disposable trial battles. Follow a
// stable identity across troop losses without modifying the pilot or orders.
export function warLens(){
 let chosen:Fighter|null=null,war='',pending=false,pick=0,angle=0,age=0,reach=0,axis=1
 const point=new T.Vector3(),delta=new T.Vector3(),eye=new T.Vector3(),center=new T.Vector3()
 const desired=['chase','seal','dodge','fall']
 const verbs={chase:'御剑追击',cruise:'回旋',slash:'出剑',seal:'结印',dodge:'侧闪',fall:'受击坠落'}
 function stop(){chosen=null;pending=false;pick=0;war=''}
 function select(rows:Fighter[][]){
  const wanted=desired[pick%desired.length]
  let best=-Infinity,next:Fighter|null=null
  for(const row of rows)for(const a of row){
   if(!a.visible||chosen===a)continue
   const rival=rows[1-a.side][a.mark],paired=rival?.visible&&rival.index===a.index
   let score=a.seed
   if(a.mode===wanted){
    const setup=wanted==='chase'?.84:wanted==='seal'?.15:0
    score+=12-abs(a.progress-setup)*11
    if(a.volley&&wanted==='seal')score+=3
   }else if(a.mode==='chase')score+=3-3*abs(a.progress-.79)
   if(paired)score+=1
   if(score>best){best=score;next=a}
  }
  chosen=next;pending=false;pick++
  if(!chosen)return
  // Try both flanks, favouring a clear line of sight to the pair.
  let room=-1
  for(const sign of [1,-1]){
   const h=chosen.yaw+sign*1.32
   eye.set(sin(h)*4.8,1.92,cos(h)*4.8).add(chosen)
   let clearance=100
   for(const row of rows)for(const a of row){
    if(!a.visible||a===chosen)continue
    clearance=min(clearance,a.distanceToSquared(eye))
   }
   if(clearance>room){room=clearance;angle=h;axis=sign}
  }
  age=0;reach=0
 }
 function apply(b,rows:Fighter[][],dt:number,camera:T.PerspectiveCamera){
  if(!chosen&&!pending)return
  if(!b||war&&war!==b.id){stop();return}
  war=b.id
  const cut=pending||!chosen?.visible||rows[chosen.side][chosen.index]!==chosen
  if(cut)select(rows)
  const a=chosen
  if(!a){stop();return}
  age+=dt
  const rival=rows[1-a.side][a.mark]
  const pair=rival?.visible&&rival.index===a.index&&a.mode!=='fall'&&a.mode!=='seal'
  const down=a.mode==='fall'?a.progress:0
  const face=a.yaw+axis*(1.32+.31*sin(.74*age))
  const turn=atan2(sin(face-angle),cos(face-angle))
  if(!down)angle+=max(-.88*dt,min(.88*dt,turn*(1-exp(-3.7*dt))))
  const goal=pair?min(1.22,.46*a.distanceTo(rival)):0
  reach=cut?goal:reach+(goal-reach)*(1-exp(-dt*6))
  if(pair||cut)delta.set(sin(a.yaw),0,cos(a.yaw))
  point.copy(a).addScaledVector(delta,reach)
  point.y+=1-.74*down
  if(cut)center.copy(point)
  else center.lerp(point,1-exp(-dt*15))
  // Limit screen-space lag even at a low frame rate or during a dive.
  eye.subVectors(center,point).clampLength(0,.57)
  center.copy(point).add(eye)
  const radius=(3.4+reach*.8+down*2.24)*.42/Math.tan(camera.fov*Math.PI/360)
  camera.position.set(sin(angle)*radius,.86+.53*cos(age*.86)+2.53*down,cos(angle)*radius).add(center)
  camera.lookAt(center);camera.updateMatrixWorld()
 }
 return {stop,apply,pick(){pending=true},
  get active(){return pending||!!chosen},
  get label(){return chosen?(chosen.side?'青方':'赤方')+' · 第 '+(chosen.index+1)+' 名弟子　'+verbs[chosen.mode]:''}}
}
