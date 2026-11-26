import type {CSSProperties} from 'react';

type PopOutAvatarProps={src:string;alt:string;state?:'thinking'|'correct'|'wrong';className?:string;style?:CSSProperties};

/** Three-layer mascot treatment: portal behind, transparent GIF in front, rim/shadow in front. */
export default function PopOutAvatar({src,alt,state='thinking',className='',style}:PopOutAvatarProps){
 return <span className={`popout-avatar popout-avatar-${state} ${className}`} style={style} aria-hidden="true">
  <span className="popout-avatar-portal" aria-hidden="true"/>
  <span className="popout-avatar-shadow" aria-hidden="true"/>
  <img src={src} alt={alt} width="220" height="220" loading="eager" decoding="async"/>
  <span className="popout-avatar-foreground" aria-hidden="true"/>
 </span>;
}
