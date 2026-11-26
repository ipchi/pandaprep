export type TeachingCard={version:1;type:string;id:string;title:string;text?:string;steps?:string[];formula?:string;exerciseId?:string;question?:string;options?:string[];rows?:string[][];difficulty?:string;value?:number};
export const cardTypes:string[];
export function validCard(c:unknown):c is TeachingCard;
export function stableMarkdown(text:string,streaming:boolean):string;
