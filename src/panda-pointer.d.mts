export type PointerRect={left:number;top:number;width:number;height:number};
export type PointerGeometry={width:number;height:number;from:{x:number;y:number};to:{x:number;y:number}};
export function pointerGeometry(stage:PointerRect,hand:PointerRect,target:PointerRect):PointerGeometry|null;
