import {useCallback,useEffect,useRef,useState} from 'react';
import {characterConfig,positiveCharacters} from './characterConfig';
import type {CharacterId,ReactionEvent} from './characterConfig';

export type CharacterReactionState={id:number;characterId:CharacterId;event:ReactionEvent;message:string};

export function useCharacterReaction(){
 const [reaction,setReaction]=useState<CharacterReactionState|null>(null);
 const nextId=useRef(0),lastCharacter=useRef<CharacterId|null>(null),lastMessage=useRef<Record<string,number>>({}),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const dismiss=useCallback(()=>{if(timer.current)clearTimeout(timer.current);timer.current=undefined;setReaction(null)},[]);
 const show=useCallback((event:ReactionEvent,won=true,preferredCharacterId?:CharacterId)=>{
  const failure=event==='wrong_answer'||event==='timeout'||event==='skipped'||event==='multiple_failures'||(event==='result'&&!won);
  const pool=failure?['nubi' as CharacterId]:positiveCharacters;
  if(preferredCharacterId){
   const character=characterConfig[preferredCharacterId];
   const messages=event==='thinking'?character.thinkingMessages:(event==='correct_answer'||(event==='result'&&won))?character.correctMessages:character.messages;
   const previous=lastMessage.current[preferredCharacterId];
   let index=Math.floor(Math.random()*messages.length);
   if(messages.length>1&&index===previous)index=(index+1)%messages.length;
   lastMessage.current[preferredCharacterId]=index;lastCharacter.current=preferredCharacterId;
   if(timer.current)clearTimeout(timer.current);
   const id=++nextId.current;setReaction({id,characterId:preferredCharacterId,event,message:messages[index]});
   if(event!=='correct_answer'&&event!=='wrong_answer'&&event!=='thinking')timer.current=setTimeout(()=>{setReaction(current=>current?.id===id?null:current);timer.current=undefined},3600);
   return;
  }
  const available=pool.length>1?pool.filter(id=>id!==lastCharacter.current):pool;
  const characterId=available[Math.floor(Math.random()*available.length)]||pool[0];
  const character=characterConfig[characterId],previous=lastMessage.current[characterId],messages=event==='thinking'?character.thinkingMessages:(event==='correct_answer'||(event==='result'&&won))?character.correctMessages:character.messages;
  let index=Math.floor(Math.random()*messages.length);
  if(messages.length>1&&index===previous)index=(index+1)%messages.length;
  lastMessage.current[characterId]=index;lastCharacter.current=characterId;
  if(timer.current)clearTimeout(timer.current);
  const id=++nextId.current;setReaction({id,characterId,event,message:messages[index]});
  if(event!=='correct_answer'&&event!=='wrong_answer'&&event!=='thinking')timer.current=setTimeout(()=>{setReaction(current=>current?.id===id?null:current);timer.current=undefined},3600);
 },[]);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current)},[]);
 return {reaction,show,dismiss};
}
