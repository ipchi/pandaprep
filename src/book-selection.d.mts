export type BookWord={text:string;x:number;y:number;width:number;height:number};
export type BookRectangle={x:number;y:number;width:number;height:number};
export function rectangleText(words:BookWord[],rect:BookRectangle):string;
