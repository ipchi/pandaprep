export type SpeakingLanguage = 'en' | 'ar';
export type CallState = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'ended';
export type Correction = {original:string;corrected:string;explanation:string};
export type CallSession = {id:string;language:SpeakingLanguage;status:'pending'|'active'|'ended';startedAt:number|null;endsAt:number|null;reason?:string;clientId?:string;ownerClientId?:string};
export type CallMessage = {id:string;role:'user'|'assistant';text:string;correction?:Correction};
export type CallResult = {session?:CallSession|null;serverNow?:number;configured?:boolean;missing?:string[];transcript?:string;reply?:{text:string;audio:string;mimeType:string;correction?:Correction|null};repeat?:boolean;duplicate?:boolean;error?:string;code?:string};
