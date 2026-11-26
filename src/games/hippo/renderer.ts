import {COINS,GAPS,HAZARDS,PLATFORMS,TERMINALS,WORLD,clamp} from './world.mjs';
import type {HippoRoom,HippoSettings,HippoPlayer} from './types';
const colors=['#c8f169','#38bdf8','#ec4899','#f4b65b'];
export function mountHippoScene(canvas:HTMLCanvasElement,getRoom:()=>HippoRoom|null,getSettings:()=>HippoSettings){
 const ctx=canvas.getContext('2d');if(!ctx)return()=>{};
 const c=ctx,hippo=new Image();hippo.src='/games/i-hate-hippo/hippo.webp';
 let frame=0,last=0,camera=0,initialized=false,w=1000,h=600;const positions=new Map<string,{x:number;y:number}>();
 const resize=()=>{const box=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,getSettings().quality==='low'?1:2);canvas.width=Math.round(box.width*ratio);canvas.height=Math.round(box.height*ratio);w=box.width/box.height*600;h=600;};
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
 function round(x:number,y:number,width:number,height:number,r:number,fill:string,stroke?:string){c.beginPath();c.roundRect(x,y,width,height,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}}
 function text(s:string,x:number,y:number,size:number,color:string,align:CanvasTextAlign='left'){c.fillStyle=color;c.font=`700 ${size}px 'Trebuchet MS',sans-serif`;c.textAlign=align;c.fillText(s,x,y);}
 function ellipse(x:number,y:number,rx:number,ry:number,color:string){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
 function explorer(p:HippoPlayer,x:number,y:number,t:number,reduced:boolean){
  const moving=Math.abs(p.vx)>20&&p.grounded,swing=moving&&!reduced?Math.sin(t*.018)*8:0,bob=moving&&!reduced?Math.abs(Math.cos(t*.018))*2:0;
  if(p.lives<=0)return;
  c.save();c.translate(x+16,y+52);if(p.facing<0)c.scale(-1,1);c.translate(0,-bob);
  if(p.invulnerableUntil>(getRoom()?.serverTime||0)){c.strokeStyle='#f5f2ea';c.lineWidth=2;c.setLineDash([4,4]);c.beginPath();c.ellipse(0,-28,26,37,0,0,Math.PI*2);c.stroke();c.setLineDash([]);}
  if(p.shieldUntil>(getRoom()?.serverTime||0)){ellipse(0,-29,30,38,'#38bdf82b');c.strokeStyle='#38bdf8';c.lineWidth=2;c.stroke();}
  round(-18,-34,11,23,4,'#7761b0','#151b36');
  round(-12-swing*.3,-17,9,17+swing*.25,3,'#dfece5','#152139');round(3+swing*.3,-17,9,17-swing*.25,3,'#dfece5','#152139');
  round(-14-swing*.3,-5,13,6,2,'#6477ab');round(3+swing*.3,-5,13,6,2,'#6477ab');
  const g=c.createLinearGradient(-13,-36,16,-10);g.addColorStop(0,'#e3fbf1');g.addColorStop(1,'#589daf');round(-13,-35,28,22,7,g as unknown as string,'#152139');
  round(-4,-31,10,10,2,colors[p.color]);
  round(12,-31,8,20,4,'#c2e7e0','#152139');ellipse(16,-12,5,5,'#efc7a8');
  round(-18,-62,39,32,13,'#e4f0e6','#1b2840');round(-9,-57,29,20,7,'#10243e','#6a92a6');round(-5,-54,15,3,1,'#7be2f2');ellipse(12,-46,2,2,colors[p.color]);round(-22,-51,8,14,3,colors[p.color],'#152139');
  c.restore();
 }
 function draw(t:number){
  const dt=Math.min(.05,(t-last)/1000||.016);last=t;const r=getRoom(),settings=getSettings(),reduced=settings.reducedMotion;
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);c.clearRect(0,0,w,h);
  const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#080b18');bg.addColorStop(.65,'#191c3c');bg.addColorStop(1,'#0a1022');c.fillStyle=bg;c.fillRect(0,0,w,h);
  const mine=r?.players.find(p=>p.id===r.me),desired=clamp((mine?.x||150)-w*.45,0,WORLD.width-w);
  if(!initialized){camera=desired;initialized=true;}camera+= (desired-camera)*(reduced?1:Math.min(1,dt*7));
  // Four independent depth layers; geometry is decorative outside the bright platform layer.
  for(let layer=0;layer<3;layer++){
   const spacing=layer===0?290:420,offset=(camera*(.12+layer*.18))%spacing;
   for(let x=-spacing;x<w+spacing;x+=spacing){const xx=x-offset,y=120+layer*45;
    round(xx,y,155,390,7,layer===0?'#11162c':layer===1?'#171d37':'#1c2440');
    round(xx+15,y+20,120,120,4,layer===0?'#172039':'#202c4b');
    for(let j=0;j<3;j++){round(xx+27+j*32,y+34,8,63,3,j===1?'#57448b':'#2b3e5a');}
    round(xx+72,y+168,10,128,3,'#2a3450');
   }
  }
  const glow=c.createRadialGradient(w*.7,260,0,w*.7,260,w*.7);glow.addColorStop(0,'#8b5cf61b');glow.addColorStop(1,'#8b5cf600');c.fillStyle=glow;c.fillRect(0,0,w,h);
  if(settings.quality==='high')for(let i=0;i<26;i++){const x=((i*137-camera*.3)%w+w)%w,y=90+(i*79)%350;ellipse(x,y+(!reduced?Math.sin(t*.0005+i)*8:0),1.2,1.2,i%3?'#576089':'#8e75c2');}
  c.save();c.translate(-camera,0);
  // Reactor floor with luminous walkable edge, bolts and inset panels.
  const floors:number[][]=[];let start=0;for(const [a,b]of GAPS){floors.push([start,a]);start=b;}floors.push([start,WORLD.width]);
  for(const [a,b]of floors){round(a,490,b-a,110,0,'#101b2e');round(a,490,b-a,7,0,'#657889');round(a,497,b-a,3,0,'#30405a');for(let x=a+14;x<b;x+=100){round(x,512,78,52,4,'#17243b','#26354c');round(x+8,522,4,4,2,'#586780');round(x+62,552,4,4,2,'#586780');}}
  for(const [a,b]of GAPS){const g=c.createLinearGradient(0,490,0,600);g.addColorStop(0,'#ec48991a');g.addColorStop(1,'#ec48996b');c.fillStyle=g;c.fillRect(a,490,b-a,110);text('DANGER',a+8,574,11,'#ec8fbc');}
  for(const p of PLATFORMS){round(p.x,p.y,p.w,18,4,'#354660','#6a7e92');round(p.x+4,p.y,p.w-8,3,1,'#8b85ba');round(p.x+18,p.y+18,7,490-p.y-18,0,'#263149');}
  for(const hazard of HAZARDS){for(let x=hazard.x;x<hazard.x+hazard.w;x+=17){c.beginPath();c.moveTo(x,490);c.lineTo(x+8,469);c.lineTo(x+17,490);c.fillStyle='#f45b69';c.fill();}round(hazard.x,491,hazard.w,3,0,'#ec4899');}
  for(let i=0;i<COINS.length;i++){if(mine?.coins.includes(i))continue;const x=COINS[i],y=435+(!reduced?Math.sin(t*.003+i)*5:0);c.save();c.translate(x,y);c.rotate(Math.PI/4);round(-6,-6,12,12,2,'#c8f169','#e5ffae');c.restore();}
  for(let i=0;i<TERMINALS.length;i++){
   const x=TERMINALS[i],near=mine&&Math.abs(mine.x-x)<110;
   c.fillStyle=near?'#38bdf812':'#38bdf806';c.fillRect(x-95,320,190,170);
   round(x-21,420,42,68,5,'#243751','#4e7187');round(x-28,393,56,44,5,'#1d3044','#38bdf8');round(x-21,400,42,27,3,'#0c2436');text('ƒx',x,420,20,'#a1f1ff','center');
   ellipse(x,478,4,4,'#c8f169');text(String(i+1).padStart(2,'0'),x,379,12,'#81bbd2','center');
   if(near){text('E · SOLVE / YECHISH',x,350,12,'#bceeff','center');text('SAFE ZONE',x,333,10,'#8fa8b9','center');}
  }
  // Exit reactor and final arena.
  round(5380,290,130,200,12,'#192b42','#6c8c9a');round(5394,304,102,186,8,'#112837');round(5406,315,78,174,5,'#c8f112');text('EXIT',5445,277,21,'#c8f169','center');
  if(r){
   const boss=r.hippo,stunned=boss.state==='STUNNED',defeated=['DEFEATED','ESCAPE'].includes(boss.state),prepare=boss.state==='ATTACK_PREPARE';
   let bx=boss.x,by=490;if(defeated&&boss.state==='ESCAPE')bx-=reduced?0:Math.max(0,(r.serverTime-(r.finishedAt||r.serverTime))*.4);
   ellipse(bx+30,489,100,12,'#05091070');
   const bounce=!reduced&&boss.state==='CHASE'?Math.sin(t*.014)*5:stunned?(!reduced?Math.sin(t*.004)*3:0):0;
   c.save();c.translate(bx+30,by-95+bounce);if(boss.facing<0)c.scale(-1,1);if(defeated&&boss.state==='DEFEATED')c.rotate(-.26);if(prepare)c.scale(1.1,.9);
   if(hippo.complete&&hippo.naturalWidth)c.drawImage(hippo,-120,-130,240,240);else{ellipse(0,-10,94,68,'#7858b5');ellipse(70,-8,62,40,'#b391da');ellipse(48,-55,8,11,'#f5e297');ellipse(53,-55,4,7,'#171629');round(-55,25,31,52,10,'#7858b5');round(38,25,31,52,10,'#8b6dc3');}
   c.restore();
   if(prepare){round(bx-70,275,200,40,7,'#f45b69');text('! ATTACK INCOMING',bx+30,301,14,'#fff4ed','center');}
   if(stunned||defeated){for(let i=0;i<3;i++)text('✦',bx-20+i*40,287+(!reduced?Math.sin(t*.005+i)*7:0),24,'#f5db87','center');}
   text(stunned?'FROZEN':boss.state==='CONFUSED'?'HMM…':'EXPERIMENT 065',bx+30,315,11,stunned?'#85e3fc':'#c3adf0','center');
   for(const p of r.players){
    let pos=positions.get(p.id);if(!pos){pos={x:p.x,y:p.y};positions.set(p.id,pos);}const blend=reduced?1:Math.min(1,dt*19);pos.x+=(p.x-pos.x)*blend;pos.y+=(p.y-pos.y)*blend;
    ellipse(pos.x+16,490,22,5,'#05081070');explorer(p,pos.x,pos.y,t,reduced);
    text(p.name.slice(0,18),pos.x+16,pos.y-24,12,p.id===r.me?'#f5f2ea':colors[p.color],'center');if(!p.connected)text('RECONNECTING',pos.x+16,pos.y-40,9,'#f4b65b','center');
   }
  }
  c.restore();
  // Foreground structural shadows frame the playable area without hiding hazards.
  const vignette=c.createLinearGradient(0,0,0,h);vignette.addColorStop(0,'#060a1499');vignette.addColorStop(.22,'#060a1400');vignette.addColorStop(.83,'#060a1400');vignette.addColorStop(1,'#05091555');c.fillStyle=vignette;c.fillRect(0,0,w,h);
  text('SECTOR 01 / THE ESCAPE',24,35,13,'#8c94b1');text('LABORATORY 065',w-24,35,11,'#626e92','right');
  frame=requestAnimationFrame(draw);
 }
 frame=requestAnimationFrame(draw);
 return()=>{cancelAnimationFrame(frame);observer.disconnect();positions.clear();hippo.src='';};
}
