type Session={learnerId:string;expiresAt:number;revoked?:boolean;credentialVersion?:number;deviceId?:string};
type Context={learnerId:string;account:unknown;session?:Session};
type Db={get:(key:string)=>Promise<any>;change:(key:string,fn:(value:any)=>any,initial?:any)=>Promise<any>};
export const PASSWORD_SECURITY_KEY:string;
export function validPassword(value:unknown):boolean;
export function makePasswordSecurity(db:Db,options?:{now?:()=>number;verifyReauthentication?:(credential:string,context:{nonce:string;learnerId:string})=>Promise<boolean>;sendReset?:(delivery:{email:string;token:string;expiresAt:number;learnerId:string})=>Promise<void>}):{
 handle:(request:Request,context?:Context|null)=>Promise<Response|null>;
 isPublic:(path:string)=>boolean;
 validateSession:(session:Session)=>Promise<boolean>;
 getAccount:(learnerId:string)=>Promise<{name:string;email:string|null;username:string;method:string}|null>;
 getVersion:(learnerId:string)=>Promise<number>;
 claimGoogleIdentity:(learnerId:string,sub:string)=>Promise<boolean>;
 hasCredential:(learnerId:string)=>Promise<boolean>;
};
