export type FeedbackClip={id:string;name:string;file:string;source:string};
const clip=(id:string,name:string,file:string,slug:string):FeedbackClip=>({id,name,file,source:`https://www.myinstants.com/ru/instant/${slug}/`});

// Fixed selection of short game/system effects, instruments and simple reactions.
// Never load arbitrary clips from the trending feed: it also contains profanity.
export const feedbackClips={
 correct:[
  clip('apple-pay','Apple Pay','applepay.mp3','apple-pay-45496'),
  clip('anime-wow','Anime Wow','anime-wow-sound-effect.mp3','anime-wow'),
  clip('applause','Applause','applause-4.mp3','applause'),
  clip('camera','Camera shutter','zvuk-fotoapparata.mp3','zvuk-fotoapparata-61186'),
  clip('iq','1,000,000,000 IQ','1-000-000-000-iq.mp3','1-000-000-000-iq-4296'),
  clip('rizz','Rizz instrumental','rizz-sound-effect.mp3','rizz-sound-effect-54189'),
  clip('mario-coin','Mario coin','mario_coin_sound_1.mp3','mario-coin'),
  clip('tada','TADA','taddddaaaaa_1.mp3','tada'),
  clip('mario-1up','Mario 1 up','mario-1-up.mp3','mario-1-up'),
  clip('level-up','Level Up','m_fixed_9.mp3','level-up'),
  clip('sonic-ring','Sonic ring','26f8b9_sonic_ring_sound_effect.mp3','sonic-ring'),
  clip('cash-register','Cash Register','audiojoiner120623175716.mp3','cash-register'),
  clip('success','Success','rodeojim.mp3','success')
 ],
 wrong:[
  clip('vine-boom','Vine Boom','vine-boom.mp3','vine-boom-sound-70972'),
  clip('chicken','Chicken on tree','chicken-on-tree-screaming.mp3','chicken-on-tree-screaming-53890'),
  clip('among-us','Among Us role reveal','among-us-role-reveal-sound.mp3','among-us-role-reveal-sound-34956'),
  clip('shocked','Shocked effect','shocked-sound-effect.mp3','shocked-sound-37548'),
  clip('sad-violin','Sad Violin','tf_nemesis.mp3','sad-violin-the-meme-one'),
  clip('error','Error effects','error_CDOxCYm.mp3','error-soundss-25534'),
  clip('thud','Instagram thud','vine-boom-sound-effect_KT89XIq.mp3','instagram-thud-55328'),
  clip('meow','Meow','m-e-o-w.mp3','m-e-o-w-82698'),
  clip('sad-trombone','Sad Trombone','sadtrombone.swf.mp3','sad-trombone'),
  clip('roblox-oof','Roblox Oof','roblox-death-sound.mp3','roblox-death-sound'),
  clip('windows-error','Windows XP Error','erro.mp3','windows-xp-error'),
  clip('duck','Duck quack','024-duck-quack.mp3','duck-quack'),
  clip('crickets','Crickets','crickets.swf.mp3','crickets'),
  clip('record-scratch','Record Scratch','record-scratch.mp3','record-scratch'),
  clip('bonk','Bonk','scout_specialcompleted03.mp3','bonk'),
  clip('losing-horn','The Price is Right Losing Horn','the-price-is-right-losing-horn.mp3','the-price-is-right-losing-horn')
 ]
} satisfies Record<'correct'|'wrong',FeedbackClip[]>;

export const clipUrl=(clip:FeedbackClip)=>`https://www.myinstants.com/media/sounds/${clip.file}`;
export const wrongStreakSoundUrl='https://www.myinstants.com/media/sounds/are-you-out-of-your-mind-greenscreen-change-quality-and-end-wont-cut-off.mp3';
