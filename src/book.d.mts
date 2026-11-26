export type BookSelection={id:string;page:number;from:number;to:number};
export type BookPage={number:number;pdfPage:number;image:string;width:number;height:number;footerVerified:boolean;blank?:boolean};
export const pandaBook:{id:string;title:string;pageCount:number;pdfPageCount:number;sha256:string;pages:BookPage[]};
export function bookPage(number:number):BookPage|undefined;
export function normalizeBookSelection(value:unknown):BookSelection;
export function bookExercises(book:BookSelection):number[];
export function bookLabel(book:BookSelection):string;
