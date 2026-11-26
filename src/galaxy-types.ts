export type Explorer={id:string;name:string;team:number;x:number;z:number;target:{x:number;z:number};bank:number;bag:number;shield:boolean;boosts:number;boostUntil:number;opened:number;seq:number;notice:string;connected:boolean};
export type GalaxyRoom={prizes?:{badges:string[];gold:number};code:string;id:string;revision:number;status:'lobby'|'playing'|'paused'|'finished';host:boolean;me:string|null;remaining:number;elapsed:number;serverNow:number;players:Explorer[];chests:{id:number;x:number;z:number;readyIn:number}[];teams:{team:number;color:string;score:number}[]};
export const teamNames=['Jade','Amethyst','Amber','Azure'];
export const teamColors=['#61e8bd','#b59aff','#ffb36a','#71caff'];
