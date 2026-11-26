import {useEffect} from 'react';
import {characterConfig} from './characterConfig';
import type {CharacterId,ReactionEvent} from './characterConfig';
import {useCharacterReaction} from './useCharacterReaction';
import PopOutAvatar from './PopOutAvatar';
import './CharacterReaction.css';

export function ReactionBubble({characterId,message,event,onClose}:{characterId:keyof typeof characterConfig;message:string;event:ReactionEvent;onClose:()=>void}){
 const character=characterConfig[characterId];
 const image=event==='thinking'?character.thinkingSrc:(event==='wrong_answer'||event==='timeout'||event==='skipped'||event==='multiple_failures')?(character.wrongSrc||character.src):(character.resultSrc||character.src);
 const state=event==='thinking'?'thinking':event==='correct_answer'||event==='result'?'correct':'wrong';
 return <aside className="character-reaction-bubble" role="status" aria-live="polite">
  <button className="character-reaction-close" type="button" onClick={onClose} aria-label="Close reaction">×</button>
  <PopOutAvatar src={image} alt={`${character.name} reaksiyasi`} state={state}/>
  <div className="character-reaction-copy"><strong>{character.name}</strong><span>{message}</span></div>
 </aside>;
}

export default function CharacterReaction({event='result',won=true,characterId}:{event?:ReactionEvent;won?:boolean;characterId?:CharacterId}){
 const {reaction,show,dismiss}=useCharacterReaction();
 useEffect(()=>{show(event,won,characterId);return dismiss},[dismiss,event,show,won,characterId]);
 if(!reaction)return null;
 return <div className="character-reaction" aria-label="Character reaction"><ReactionBubble characterId={reaction.characterId} message={reaction.message} event={reaction.event} onClose={dismiss}/></div>;
}
