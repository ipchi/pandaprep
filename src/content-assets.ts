import {useSyncExternalStore} from 'react';
let grant='';
const listeners=new Set<()=>void>();
const subscribe=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener)}};
export function useContentGrant(){return useSyncExternalStore(subscribe,()=>grant,()=> '')}
export function setContentGrant(value:string){if(value===grant)return;grant=value;for(const listener of listeners)listener()}
export function protectedAssetUrl(path:string){return path.startsWith('/books/')?(grant?'/api/content/file'+path+'?grant='+encodeURIComponent(grant):''):path}
