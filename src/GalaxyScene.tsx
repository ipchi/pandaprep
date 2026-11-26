import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import type {GalaxyRoom} from './galaxy-types';
import {teamColors} from './galaxy-types';
const islands=[{x:0,z:0,r:6,color:0x438982},{x:-13,z:0,r:5,color:0x685b9e},{x:13,z:0,r:5,color:0xb28759},{x:0,z:-13,r:5,color:0x4c8eac}];
const chestPositions=[[-15,-2],[-12,3],[15,-2],[12,3],[-2,-15],[3,-12]];
export default function GalaxyScene({room,onMove}:{room:GalaxyRoom|null;onMove:(x:number,z:number)=>void}){
 const mount=useRef<HTMLDivElement>(null),latest=useRef(room),move=useRef(onMove),[error,setError]=useState('');latest.current=room;move.current=onMove;
 useEffect(()=>{
  const host=mount.current!;let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}catch{setError('3D uchun WebGL kerak. Brauzerda grafik tezlashtirishni yoqing.');return}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;host.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','3D xarita. Orol yoki ko‘prikni bosib yuring.');
  const scene=new T.Scene();scene.fog=new T.FogExp2(0x101626,.009);const camera=new T.PerspectiveCamera(42,1,.1,200);
  scene.add(new T.HemisphereLight(0xc6e8ff,0x423063,2.8));const sun=new T.DirectionalLight(0xffedce,3.8);sun.position.set(-12,30,15);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25});scene.add(sun);
  const materials=new Map<number,T.MeshStandardMaterial>();
  function mat(color:number){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.7}));return materials.get(color)!}
  function mesh(g:T.BufferGeometry,color:number,x:number,y:number,z:number,parent:T.Object3D=scene){const m=new T.Mesh(g,mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
  function sphere(color:number,x:number,y:number,z:number,r:number,parent:T.Object3D){return mesh(new T.SphereGeometry(r,16,12),color,x,y,z,parent)}
  function label(text:string,color:string){const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d')!;ctx.fillStyle='#101626dd';ctx.beginPath();ctx.roundRect(3,5,250,54,18);ctx.fill();ctx.fillStyle=color;ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.fillText(text.slice(0,20),128,40);const tex=new T.CanvasTexture(c),m=new T.SpriteMaterial({map:tex,depthTest:false});const s=new T.Sprite(m);s.scale.set(3.2,.8,1);s.renderOrder=10;return s}
  for(const [n,i] of islands.entries()){
   mesh(new T.CylinderGeometry(i.r,i.r*.75,1.7,7),0x2b314e,i.x,-1,i.z);mesh(new T.CylinderGeometry(i.r,i.r,.3,48),i.color,i.x,-.12,i.z);mesh(new T.ConeGeometry(i.r*.75,4,7),0x232b45,i.x,-3.3,i.z).rotation.z=Math.PI;
   const name=label(['PORTAL / BANK','AMETHYST GROVE','AMBER RIDGE','AZURE RUINS'][n],'#e3eaf5');name.position.set(i.x,.8,i.z-i.r+1);scene.add(name);
   for(let j=0;j<7;j++){const a=j*2.4+n,x=i.x+Math.cos(a)*(i.r-.7),z=i.z+Math.sin(a)*(i.r-.7);if(Math.abs(x)<1.5||Math.abs(z)<1.5)continue;mesh(new T.CylinderGeometry(.16,.22,1.1,5),0x3f3b55,x,.4,z);mesh(new T.ConeGeometry(.75,1.8,5),n===1?0x9a82c8:n===2?0xd9af76:0x65b69e,x,1.6,z)}
  }
  for(const x of [-7,-8,-9,7,8,9])mesh(new T.BoxGeometry(.87,.25,2.5),0xd3b98d,x,.01,0);for(const z of [-7,-8,-9])mesh(new T.BoxGeometry(2.5,.25,.87),0xd3b98d,0,.01,z);
  const portal=mesh(new T.TorusGeometry(1.45,.18,12,40),0x82fff0,0,1.6,-.5);const light=new T.PointLight(0x58ffd7,15,8);light.position.set(0,2,0);scene.add(light);
  const chests=chestPositions.map(([x,z])=>{const g=new T.Group();g.position.set(x,0,z);scene.add(g);mesh(new T.BoxGeometry(1.2,.7,.9),0xba733c,0,.45,0,g);const lid=mesh(new T.BoxGeometry(1.3,.25,1),0xe5bd61,0,.95,0,g);mesh(new T.BoxGeometry(.2,.4,.98),0xffe9a1,0,.65,0,g);return {g,lid}});
  const guards=islands.slice(1).map(()=>{const g=new T.Group();scene.add(g);sphere(0xe96186,0,.8,0,.6,g);for(const x of [-.2,.2]){sphere(0xffffff,x,1,.48,.16,g);sphere(0x141629,x,1,.61,.07,g)}mesh(new T.TorusGeometry(.8,.05,6,24),0xffb9cf,0,.55,0,g).rotation.x=Math.PI/2;return g});
  const stars=new T.BufferGeometry(),points=[];for(let n=0;n<240;n++)points.push(Math.sin(n*34.2)*60,Math.cos(n*11.7)*30-5,Math.cos(n*7.13)*60);stars.setAttribute('position',new T.Float32BufferAttribute(points,3));scene.add(new T.Points(stars,new T.PointsMaterial({color:0xa2c1ec,size:.09})));
  const avatars=new Map<string,{g:T.Group;ring:T.Mesh}>();
  function panda(id:string,name:string,team:number){const g=new T.Group(),c=new T.Color(teamColors[team]).getHex();scene.add(g);sphere(0xf4eee4,0,.65,0,.48,g);sphere(0xffffff,0,1.3,0,.55,g);for(const side of [-1,1]){sphere(0x202338,side*.4,1.72,0,.23,g);const eye=sphere(0x202338,side*.22,1.37,.45,.18,g);eye.scale.set(.8,1.2,.5);sphere(0xffffff,side*.22,1.4,.54,.065,g);sphere(0x202338,side*.3,.2,.12,.22,g)}sphere(0x202338,0,1.15,.55,.1,g);mesh(new T.TorusGeometry(.38,.12,8,20),c,0,.96,0,g).rotation.x=Math.PI/2;const ring=mesh(new T.TorusGeometry(.75,.045,6,24),c,0,.12,0,g);ring.rotation.x=Math.PI/2;const tag=label(name,teamColors[team]);tag.position.set(0,2.3,0);g.add(tag);const p={g,ring};avatars.set(id,p);return p}
  panda('preview','PANDA EXPLORER',0).g.position.set(0,0,2);
  const target=mesh(new T.TorusGeometry(.35,.04,6,20),0xffffff,0,.1,0);target.rotation.x=Math.PI/2;target.visible=false;
  const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3();const pointer=(e:PointerEvent)=>{const r=host.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);if(ray.ray.intersectPlane(plane,point))move.current(point.x,point.z)};renderer.domElement.addEventListener('pointerdown',pointer);
  const resize=()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.position.set(0,camera.aspect<1?58:37,camera.aspect<1?48:35);camera.lookAt(0,0,-4);camera.updateProjectionMatrix()};const observer=new ResizeObserver(resize);observer.observe(host);resize();
  let last=0;renderer.setAnimationLoop(ms=>{const dt=Math.min(.1,(ms-last)/1000);last=ms;const room=latest.current,t=room?.elapsed||ms/2000;avatars.get('preview')!.g.visible=!room||room.players.length===0;
   for(const p of room?.players||[]){const a=avatars.get(p.id)||panda(p.id,p.name,p.team),distance=Math.hypot(p.x-a.g.position.x,p.z-a.g.position.z);a.g.position.x=T.MathUtils.lerp(a.g.position.x,p.x,Math.min(1,dt*8));a.g.position.z=T.MathUtils.lerp(a.g.position.z,p.z,Math.min(1,dt*8));a.g.position.y=distance>.1?Math.abs(Math.sin(ms/100))*.12:0;if(distance>.1)a.g.rotation.y=Math.atan2(p.x-a.g.position.x,p.z-a.g.position.z);a.ring.visible=p.shield||p.id===room?.me;if(p.id===room?.me){target.visible=room.status==='playing';target.position.set(p.target.x,.15,p.target.z)}}
   for(const [id,a] of avatars)if(id!=='preview')a.g.visible=!!room?.players.some(p=>p.id===id);
   chests.forEach((c,i)=>{const opened=(room?.chests[i]?.readyIn||0)>0;c.lid.rotation.x=opened?-.65:0;c.g.scale.setScalar(opened?.8:1);c.lid.position.y=opened?1.15:.95});guards.forEach((g,n)=>{const i=islands[n+1];g.position.set(i.x+Math.cos(t*(n+1)*.45)*2.8,.1+Math.sin(ms/400+n)*.1,i.z+Math.sin(t*(n+1)*.45)*2.8)});portal.rotation.z=ms/1800;renderer.render(scene,camera);
  });
  return()=>{renderer.setAnimationLoop(null);observer.disconnect();renderer.domElement.removeEventListener('pointerdown',pointer);scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Sprite){if('geometry'in o)o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{if('map'in m)(m.map as T.Texture|null)?.dispose();m.dispose()})}});renderer.dispose();renderer.domElement.remove()};
 },[]);
 return <div className="pg-world" ref={mount}>{error&&<div className="pg-webgl-error" role="alert">{error}</div>}</div>
}
