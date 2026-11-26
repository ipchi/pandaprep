import type {Animal,Question} from './data';
import type {ReactionEvent} from './Reactions';

export type Standing={id:string;name:string;animal?:Animal;joinOrder:number;score:number;roundPoints:number;rank:number;previousRank?:number;tied:boolean;position:number;correct:number;percent:number;bestStreak:number};
export type RoundOutcome={round:number;options:string[];correctAnswer:number;explanation:string;counts:number[];correct:number;wrong:number;unanswered:number;total:number;percent:number;allAnswered:boolean;standings:Standing[];previousStandings:Standing[];me:{chosen:number|null;correct:boolean;wrongStreak?:number;points:number;rank:number;previousRank:number;maximum:number;basePoints:number;timeAdjustment:number}|null};
export type Learning={weakTopics:{id:string;title:string;correct:number;total:number}[];strongFinish:boolean};
export type RoomPlayer={id:string;isMe:boolean;name:string;animal:Animal;score:number;rank:number;correct:number;answered:boolean;roundCorrect:boolean;percent:number};
export type GoldReward={kind:string;title:string;text:string;icon:string;amount?:number};
export type GoldEvent=GoldReward&{id:string;playerId:string;name:string;at:number};
export type GoldQuestState={eligible:boolean;selected:number|null;event:GoldReward|null;pendingTarget:boolean;deadline:number|null};
export type LiveRoom={revision:number;meId:string|null;learning:Learning|null;auto:boolean;nextAt:number|null;roundResult:RoundOutcome|null;controllerResult?:{chosen:number|null;correct:boolean;points:number;rank:number|null}|null;reactions:ReactionEvent[];code:string;host:boolean;gameMode?:'kahoot'|'gold-quest';controllerMode?:boolean;answerSlots?:number[];changesLeft?:number;goldQuest?:GoldQuestState;goldEvents?:GoldEvent[];status:'lobby'|'question'|'chests'|'reveal'|'finished';round:number;total:number;title:string;deadline:number|null;seconds:number;players:RoomPlayer[];question:Question|null;selected:number|null;serverNow:number};

export function acceptRoomState(previous:LiveRoom|null,incoming:LiveRoom):LiveRoom {
 return previous?.code===incoming.code&&previous.revision>incoming.revision?previous:incoming;
}
export function movementMessage(player:Standing):string {
 const before=player.previousRank??player.rank,climbed=before-player.rank;
 if(climbed>0)return `${climbed} pog‘ona ko‘tarilding!${before>3&&player.rank<=3?' Endi kuchli uchlikdasan!':''}`;
 if(before===player.rank)return 'O‘rningni saqlab qolding!';
 return 'Har bir mashq — keyingi yutuqqa qadam.';
}
