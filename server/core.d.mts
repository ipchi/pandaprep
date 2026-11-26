export function makeApi(db:{get:(key:string)=>Promise<unknown>;change:(key:string,fn:(value:unknown)=>unknown,initial?:unknown)=>Promise<unknown>}):(request:Request)=>Promise<Response>;
