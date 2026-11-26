// Geometry is measured only on layout changes, never in an animation loop.
export function pointerGeometry(stage,hand,target){
 const valid=r=>r&&['left','top','width','height'].every(k=>Number.isFinite(r[k]));
 if(!valid(stage)||!valid(hand)||!valid(target)||stage.width<=0||stage.height<=0||hand.width<=0||target.width<=0)return null;
 const from={x:hand.left+hand.width/2-stage.left,y:hand.top+hand.height/2-stage.top};
 const to={x:target.left+target.width/2-stage.left,y:target.top+target.height/2-stage.top};
 const inside=p=>p.x>=0&&p.y>=0&&p.x<=stage.width&&p.y<=stage.height;
 if(!inside(from)||!inside(to))return null;
 return {width:stage.width,height:stage.height,from,to};
}
