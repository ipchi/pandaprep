import {useLayoutEffect,useState} from 'react';
import {BadgeCheck,Check,X,LockKeyhole,Ticket,Coins} from 'lucide-react';
import {Button} from './components';
import {api,useStore} from './store';
import type {Profile} from './data';
import NameBadge,{nameBadges} from './NameBadge';
import './NameBadgePicker.css';

export default function NameBadgePicker(){
 const {profile,setProfile,perform,busy,toast}=useStore(),[draft,setDraft]=useState<string|null>(profile?.nameBadge||null),[promo,setPromo]=useState(''),[promoError,setPromoError]=useState('');
 useLayoutEffect(()=>{setDraft(profile?.nameBadge||null)},[profile?.nameBadge]);
 if(!profile)return null;
 const owned=new Set([...(profile.nameBadgeOwned||[]),...(profile.nameBadge?[profile.nameBadge]:[])]),selected=nameBadges.find(badge=>badge.id===draft),changed=draft!==(profile.nameBadge||null),available=Math.max(0,profile.xp-(profile.nameBadgeSpent||0)),canSelect=!draft||owned.has(draft);
 return <section className="card settings-card name-badge-settings" aria-labelledby="name-badge-heading">
  <div className="settings-heading"><BadgeCheck size={25}/><div><span className="name-badge-eyebrow">O‘Z USLUBINGNI TANLA</span><h2 id="name-badge-heading">Ism nishonlari</h2><p>{nameBadges.length} ta harakatlanuvchi tanlov. Nishon ismingiz yoki username’ingizning o‘ng tomonida ko‘rinadi.</p></div><span className="neutral-pill"><Coins size={15}/> 5 000 Coin / nishon</span></div>
  <div className="free-badge-preview"><div><small>PROFILINGIZDAGI KO‘RINISH</small><strong className="user-name-with-badge"><span className="user-name-text">{profile.name}</span><NameBadge key={draft} badge={draft}/></strong></div><div className="free-badge-preview-label"><strong>{selected?.name||'Nishonsiz'}</strong><span>{selected?.description||'Faqat ismingiz ko‘rinadi'}</span><span>Harid uchun mavjud: {available.toLocaleString()} Coin</span></div></div>
  <div className="name-badge-picker" role="radiogroup" aria-label="Profil nishonini tanlang">
   <label className={`name-badge-option ${draft===null?'selected':''}`} data-badge-option="none"><input type="radio" name="profile-name-badge" value="none" checked={draft===null} disabled={busy} onChange={()=>setDraft(null)}/><span className="name-badge-option-art name-badge-none"><X size={27}/></span><strong>Nishonsiz</strong><small>Oddiy ko‘rinish</small>{draft===null&&<Check className="name-badge-selection" size={16}/>}</label>
   {nameBadges.map(badge=>{const unlocked=owned.has(badge.id);return <label className={`name-badge-option ${draft===badge.id?'selected':''}`} data-badge-option={badge.id} key={badge.id}><input type="radio" name="profile-name-badge" value={badge.id} aria-label={badge.name} checked={draft===badge.id} disabled={busy} onChange={()=>setDraft(badge.id)}/><span className="name-badge-option-art"><NameBadge badge={badge.id}/></span><strong>{badge.name}</strong><small>{unlocked?'Ochilgan · tanlash mumkin':<><LockKeyhole size={11}/> 5 000 Coin</>}</small>{draft===badge.id&&<Check className="name-badge-selection" size={16}/>}</label>})}
  </div>
  <div className="name-badge-picker-actions"><p>Yangi nishon 5 000 Coin turadi. Tanlangan nishon profilingizda ismingizning o‘ng tomonida chiqadi.</p><Button disabled={busy||!changed||!canSelect} onClick={()=>void perform(async()=>{if(draft&&!owned.has(draft)){const purchased=await api<Profile>('profile/badges/purchase',{id:draft});setProfile(purchased);toast('Nishon uchun 5 000 Coin sarflandi.');return}setProfile(await api<Profile>('profile',{nameBadge:draft}));toast(draft?'Nishoningiz saqlandi.':'Nishon olib tashlandi.')})}><Check size={17}/>{draft&&!owned.has(draft)?'5 000 Coin ga olish':'Nishonni saqlash'}</Button></div>
  <form className="badge-promo-form" onSubmit={event=>{event.preventDefault();if(busy)return;void perform(async()=>{setPromoError('');const unlocked=await api<Profile>('profile/badges/redeem',{code:promo});setProfile(unlocked);setDraft(profile.nameBadge||null);setPromo('');toast(`${nameBadges.length} ta nishon ochildi.`)}) .then(result=>{if(!result)setPromoError('Kod xato yoki oldin ishlatilgan.')})}}><label htmlFor="badge-promo-code"><Ticket size={18}/> Nishon promokodi</label><div><input id="badge-promo-code" autoComplete="one-time-code" value={promo} onChange={event=>{setPromo(event.target.value);setPromoError('')}} placeholder="Promokodni kiriting" maxLength={50}/><Button type="submit" disabled={busy||!promo}>Tekshirish</Button></div>{profile.nameBadgePromoRedeemedAt&&<small>Promokod ishlatildi — barcha nishonlar ochiq.</small>}{promoError&&<small role="alert">{promoError}</small>}</form>
  <p className="name-badge-credit"><a href="https://lottiefiles.com/free-animation/meditating-panda-UiX2hR15yl" target="_blank" rel="noreferrer">Panda animatsiyasi: Ahmed Butt / LottieFiles</a></p>
 </section>;
}
