// Shared deterministic geometry and physics. Question generation and scoring stay on the server.
export const WORLD={width:5600,height:600,floor:490,playerWidth:32,playerHeight:52};
export const GAPS=[[1090,1200],[2780,2900],[3930,4050]];
export const PLATFORMS=[{x:840,y:387,w:180},{x:1040,y:325,w:210},{x:1660,y:380,w:230},{x:2590,y:380,w:200},{x:2790,y:320,w:180},{x:3500,y:380,w:190},{x:3850,y:325,w:260},{x:4630,y:385,w:210}];
export const TERMINALS=[540,1450,2320,3260,4320,5170];
export const HAZARDS=[{x:1820,w:60},{x:3600,w:60},{x:4780,w:65}];
export const COINS=[320,760,960,1290,1700,2070,2610,3030,3530,4140,4660,4930];
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const mathVictory=(correct,total,minimum=20)=>total>=minimum&&total>0&&correct*100>=total*65;
export function movePlayer(p,dt,now){
 const oldY=p.y,input=now-p.inputAt<450?p.input:{axis:0,jump:false};
 const speed=now<p.speedUntil?415:280,target=input.axis*speed;
 p.vx+=clamp(target-p.vx,-1900*dt,1900*dt);
 if(input.jump&&p.grounded&&!p.jumpHeld){p.vy=-620;p.grounded=false;}
 p.jumpHeld=!!input.jump;p.vy=Math.min(900,p.vy+1750*dt);
 p.x=clamp(p.x+p.vx*dt,22,WORLD.width-50);p.y+=p.vy*dt;p.grounded=false;
 const feet=p.y+WORLD.playerHeight,oldFeet=oldY+WORLD.playerHeight;
 const surfaces=[...PLATFORMS,...(!GAPS.some(([a,b])=>p.x+16>a&&p.x+16<b)?[{x:0,y:WORLD.floor,w:WORLD.width}]:[])];
 if(p.vy>=0)for(const s of surfaces){if(p.x+WORLD.playerWidth>s.x&&p.x<s.x+s.w&&oldFeet<=s.y+2&&feet>=s.y){p.y=s.y-WORLD.playerHeight;p.vy=0;p.grounded=true;}}
 if(Math.abs(p.vx)>10)p.facing=Math.sign(p.vx);
}
