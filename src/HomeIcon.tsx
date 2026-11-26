import {homeAssets} from './home-assets';
export type HomeIconName=Exclude<keyof typeof homeAssets,'pandaLearning'|'pandaChampion'|'arenaVs'|'arenaShadowing'|'arenaListening'>;
export default function HomeIcon({name}:{name:HomeIconName}){
 return <img className={'mh2-icon mh2-icon-'+name} src={homeAssets[name]+'?v=original-3d-2'} alt="" aria-hidden="true" width={44} height={44} decoding="async" draggable={false}/>;
}
