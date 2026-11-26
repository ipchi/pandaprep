import {useEffect, useRef, useState} from 'react';
import type {CSSProperties, FormEvent} from 'react';
import {ArrowLeft, AudioLines, BookOpen, Check, ChevronRight, CircleAlert, Clock3, Headphones, LoaderCircle, MessageCircle, Mic, MicOff, PhoneOff, Send, ShieldCheck, Sparkles, Subtitles, Volume2, X} from 'lucide-react';
import {navigate} from './store';
import {usePandaCall} from './speaking/usePandaCall';
import {speakingRequest} from './speaking/transport';
import {speakingCopy, speakingLanguages} from './speaking/languages';
import type {SpeakingLanguage} from './speaking/languages';
import './AISpeakingTeacher.css';

const waveWeights = [.28, .46, .72, .52, .93, .64, 1, .72, .47, .82, .55, .34, .6, .39, .25];

function VoiceMeter({level, active, muted}: {level: number; active: boolean; muted: boolean}) {
  const measured = Math.max(0, Math.min(1, Number.isFinite(level) ? level : 0));
  return <span className={`panda-call-wave ${active && !muted ? 'is-active' : ''}`} aria-hidden="true">
    {waveWeights.map((weight, index) => <i key={index} style={{height: `${3 + (active && !muted ? measured * weight * 25 : 0)}px`}}/>)}
  </span>;
}

function sessionClock(seconds: number) {
  const safe = Math.max(0, Math.min(600, Math.ceil(seconds)));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

export default function AISpeakingTeacher({language}: {language: SpeakingLanguage}) {
  const copy = speakingCopy[language];
  const config = speakingLanguages[language];
  const call = usePandaCall(language);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoEpoch = useRef(0);
  const transcriptEnd = useRef<HTMLDivElement>(null);
  const [subtitles, setSubtitles] = useState(true);
  const [panelOpen, setPanelOpen] = useState(() => window.innerWidth >= 1050);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [videoNeedsTap, setVideoNeedsTap] = useState(false);
  const [mediaLoaded, setMediaLoaded] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const previewAudio = useRef<HTMLAudioElement|null>(null);
  const live = ['listening', 'thinking', 'speaking'].includes(call.state);
  const connecting = call.state === 'connecting';
  const ended = call.state === 'ended';
  const isSpeaking = call.state === 'speaking' && !call.pendingAudio;
  const showSpokenSubtitle = subtitles && (call.state === 'speaking' || call.pendingAudio);
  const lastAssistant = [...call.transcript].reverse().find(message => message.role === 'assistant');
  const lastMessage = call.transcript.at(-1);
  const stateText = call.state === 'connecting' ? copy.stateConnecting : call.state === 'speaking' ? copy.stateSpeaking : call.state === 'thinking' ? copy.stateThinking : call.state === 'listening' ? call.muted ? copy.stateMuted : copy.stateListening : ended ? copy.stateEnded : copy.ready;
  const reason = call.endingReason || call.session?.reason || '';
  const timeout = /time|expir|limit/.test(reason);
  const abuse = /abuse|safety|inappropriate|moderation/.test(reason);
  const interrupted = ended && !timeout && !abuse && !!call.error;
  const endTitle = abuse ? copy.abuseTitle : timeout ? copy.timeUpTitle : interrupted ? copy.unavailableTitle : copy.endedTitle;
  const endDescription = abuse ? copy.abuse : timeout ? copy.timeUp : interrupted ? copy.unavailable : copy.ended;
  const warning = live && call.remaining <= 10 ? copy.secondsLeft : live && call.remaining <= 60 ? copy.minuteLeft : '';
  const canSend = live && !sending && call.state !== 'thinking';

  useEffect(() => () => {
    const audio=previewAudio.current;
    audio?.pause();
    if (audio?.src) URL.revokeObjectURL(audio.src);
    previewAudio.current = null;
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (dialog && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    const viewport = window.visualViewport;
    const fitViewport = () => {
      if (!dialog || !viewport || viewport.scale !== 1) return;
      dialog.style.height = `${viewport.height}px`;
      dialog.style.top = `${viewport.offsetTop}px`;
      dialog.style.bottom = 'auto';
    };
    fitViewport();
    viewport?.addEventListener('resize', fitViewport);
    viewport?.addEventListener('scroll', fitViewport);
    return () => {
      viewport?.removeEventListener('resize', fitViewport);
      viewport?.removeEventListener('scroll', fitViewport);
      document.body.style.overflow = previousOverflow;
      dialog?.close?.();
    };
  }, []);

  // Opening Panda from the Speaking Club is the start action: request the
  // microphone and begin the greeting immediately instead of requiring a
  // second click inside the dialog.
  useEffect(() => {
    const timer = window.setTimeout(() => { void call.start(); }, 0);
    return () => window.clearTimeout(timer);
  }, [call.start]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    videoEpoch.current++;
    let current = true;
    if ((isSpeaking || previewing) && mediaLoaded) {
      void video.play().then(() => {if (current) setVideoNeedsTap(false);}).catch(() => {if (current) setVideoNeedsTap(true);});
    } else {
      video.pause();
      setVideoNeedsTap(false);
    }
    return () => {current = false; video.pause();};
  }, [call.state, isSpeaking, previewing, mediaLoaded]);

  useEffect(() => {
    if (panelOpen) transcriptEnd.current?.scrollIntoView({block: 'end', behavior: 'instant'});
  }, [call.transcript, panelOpen]);

  function goBack() {
    call.end();
    navigate(`interactive/${language}/club`);
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !canSend) return;
    setSending(true);
    try {
      await call.sendText(text);
      setDraft('');
    } finally {setSending(false);}
  }

  async function resumePlayback() {
    const epoch = videoEpoch.current;
    if (videoRef.current && isSpeaking && videoNeedsTap) {
      void videoRef.current.play().then(() => {if (videoEpoch.current === epoch) setVideoNeedsTap(false);}).catch(() => {if (videoEpoch.current === epoch) setVideoNeedsTap(true);});
    }
    // The actual audio playback state controls the video. A delayed permission
    // result must never restart the mouth animation after a hang-up.
    await call.resumeAudio();
  }

  async function previewGreeting() {
    if (previewing) return;
    // Start the muted video directly from the user's click so browser autoplay
    // policy cannot prevent Panda's visual greeting.
    const greetingVideo=videoRef.current;
    if (greetingVideo) { try { await greetingVideo.play(); } catch {} }
    const waitingAudio=previewAudio.current;
    if (waitingAudio?.src && waitingAudio.paused && waitingAudio.currentTime===0) {
      setPreviewing(true);setPreviewError('');
      try {await waitingAudio.play();return} catch {setPreviewing(false);setPreviewError(copy.audioBlocked)}
    }
    if (waitingAudio?.src) URL.revokeObjectURL(waitingAudio.src);
    waitingAudio?.pause();
    setPreviewing(true);setPreviewError('');
    try {
      const result=await Promise.race([
        speakingRequest({action:'preview',language}),
        new Promise<never>((_,reject)=>window.setTimeout(()=>reject(new Error('preview-timeout')),2500)),
      ]);
      if (!result.reply?.audio) throw new Error(copy.previewError);
      const bytes=Uint8Array.from(atob(result.reply.audio),character=>character.charCodeAt(0));
      const audio=new Audio(URL.createObjectURL(new Blob([bytes],{type:result.reply.mimeType||'audio/wav'})));
      audio.preload='auto';
      previewAudio.current=audio;
      audio.onended=()=>{URL.revokeObjectURL(audio.src);if(previewAudio.current===audio)previewAudio.current=null;setPreviewing(false);greetingVideo?.pause()};
      try {await audio.play()} catch {setPreviewing(false);setPreviewError(copy.audioBlocked)}
    } catch {
      // The greeting must remain usable when the remote AI key/server is down.
      // This path needs no microphone and speaks locally on the user's device.
      const synth=window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance==='undefined') {setPreviewing(false);setPreviewError(copy.previewError);return}
      synth.cancel();
      const utterance=new SpeechSynthesisUtterance(language==='ar'?'مرحبًا! أنا باندا، معلّمك الذكي.':'Hello! I am Panda, your AI English teacher.');
      utterance.lang=language==='ar'?'ar-SA':'en-US';
      const voices=synth.getVoices();
      utterance.voice=voices.find(voice=>voice.lang.toLowerCase().startsWith(language==='ar'?'ar':'en')&&/male|david|alex|mark|google us english/i.test(voice.name))||voices.find(voice=>voice.lang.toLowerCase().startsWith(language==='ar'?'ar':'en'))||null;
      utterance.rate=.82;utterance.pitch=.88;
      utterance.onend=()=>{setPreviewing(false);greetingVideo?.pause()};utterance.onerror=()=>{setPreviewing(false);greetingVideo?.pause();setPreviewError(copy.previewError)};
      synth.speak(utterance);
    }
  }

  return <dialog ref={dialogRef} className={`panda-call ${panelOpen ? 'has-panel' : ''} is-${call.state}`} dir={config.dir} lang={language} aria-label={copy.club} onCancel={event => {event.preventDefault(); goBack();}}>
    <div className="panda-call-shell">
      <div className="panda-call-ambient" aria-hidden="true">
        <div className="panda-call-ambient-orbit orbit-one"/><div className="panda-call-ambient-orbit orbit-two"/>
        <img src="/tutor/panda-teacher-poster.jpg" alt=""/><span className="ambient-chip chip-word">Aa</span><span className="ambient-chip chip-arabic">ع</span><span className="ambient-chip chip-spark">✦</span><span className="ambient-chip chip-label">PANDA LAB</span>
      </div>
      <header className="panda-call-header">
        <div className="panda-call-brand-group">
          <button type="button" className="panda-call-icon panda-call-back" aria-label={copy.back} title={copy.back} onClick={goBack}><ArrowLeft size={20}/></button>
          <div className="panda-call-brand" dir="ltr"><img src="/logo.png" alt="" width="37" height="37"/><span>Panda<span>Prep</span><small>{copy.club}</small></span></div>
        </div>
        <div className="panda-call-header-tools">
          <span className="panda-call-language"><span aria-hidden="true">{language === 'ar' ? 'ع' : 'En'}</span>{copy.language}</span>
          <div className={`panda-call-clock ${live && call.remaining <= 60 ? 'is-warning' : ''}`} role="timer" aria-label={copy.timer} aria-live="off"><Clock3 size={16}/><strong dir="ltr">{sessionClock(call.state === 'idle' ? 600 : call.remaining)}</strong></div>
          <button type="button" className={`panda-call-icon panda-call-panel-toggle ${panelOpen ? 'is-selected' : ''}`} aria-label={panelOpen ? copy.hideConversation : copy.showConversation} title={panelOpen ? copy.hideConversation : copy.showConversation} aria-expanded={panelOpen} aria-controls="panda-call-conversation" onClick={() => setPanelOpen(value => !value)}><MessageCircle size={20}/></button>
        </div>
      </header>

      <div className="panda-call-layout">
        <section className="panda-call-studio" aria-label={copy.teacher}>
          <div className="panda-call-studio-heading">
            <div><span className="panda-call-eyebrow"><Sparkles size={12}/>{copy.official}</span><h1>{copy.panda}<span>{copy.teacher}</span></h1></div>
            <span className={`panda-call-state state-${call.state}`} role="status" aria-live="polite">{connecting || call.state === 'thinking' ? <LoaderCircle size={13} className="panda-call-spin"/> : <i/>}{stateText}</span>
          </div>

          <div className="panda-call-video-room">
            <div className="panda-call-video-frame">
              <video ref={videoRef} className="panda-call-video" src="/tutor/panda-teacher.mp4" poster="/tutor/panda-teacher-poster.jpg" muted loop playsInline preload="auto" disablePictureInPicture controlsList="nodownload noremoteplayback" aria-label={copy.videoLabel} onLoadedData={() => setMediaLoaded(true)} onError={() => setVideoError(true)}/>
            </div>
            {videoError && <div className="panda-call-video-error" role="alert"><CircleAlert size={23}/><p>{copy.videoError}</p></div>}
            {(call.pendingAudio || videoNeedsTap) && <button className="panda-call-resume" type="button" onClick={() => void resumePlayback()}><Volume2 size={20}/><span>{copy.audioBlocked}<small>{copy.audioBlockedHint}</small></span></button>}
          </div>

          <div className={`panda-call-subtitle ${showSpokenSubtitle && lastAssistant ? 'has-text' : ''}`} aria-live="off">
            {showSpokenSubtitle && lastAssistant ? <p dir="auto">{lastAssistant.text}</p> : live ? <p className="panda-call-stage-hint">{call.muted ? copy.mutedHint : call.state === 'listening' ? copy.listenHint : call.state === 'thinking' ? copy.thinkingHint : copy.speakingHint}</p> : <p className="panda-call-stage-hint"><ShieldCheck size={14}/>{copy.secure}<span>·</span>{copy.sessionLimit}</p>}
          </div>
          <div className="panda-call-stage-progress" aria-hidden="true" style={{'--session-progress': `${Math.max(0, Math.min(100, call.remaining / 6))}%`} as CSSProperties}><i/></div>
        </section>

        {panelOpen && <aside className="panda-call-panel" id="panda-call-conversation" aria-label={copy.conversation}>
          <header><div><span className="panda-call-panel-symbol"><MessageCircle size={18}/></span><h2>{copy.conversation}<small>{copy.localHistory}</small></h2></div><button type="button" className="panda-call-icon" onClick={() => setPanelOpen(false)} aria-label={copy.closeConversation}><X size={18}/></button></header>
          <div className="panda-call-messages" tabIndex={0} aria-label={copy.conversation}>
            {call.transcript.length === 0 ? <div className="panda-call-panel-empty"><span><BookOpen size={28}/></span><h3>{copy.lesson}</h3><p>{copy.lessonDescription}</p><ul>{copy.lessonTopics.map(topic => <li key={topic}><Check size={14}/>{topic}</li>)}</ul><small>{copy.conversationHint}</small></div> : call.transcript.map(message => <article key={message.id} className={`panda-call-message from-${message.role}`}><span className="panda-call-message-name">{message.role === 'assistant' ? <Sparkles size={11}/> : <Mic size={11}/>} {message.role === 'assistant' ? copy.panda : copy.you}</span><p dir="auto">{message.text}</p>{message.correction && <div className="panda-call-correction"><strong><BookOpen size={12}/>{copy.correction}</strong><span>{copy.original}</span><p dir="auto"><s>{message.correction.original}</s></p><span>{copy.corrected}</span><p dir="auto">{message.correction.corrected}</p><small dir="auto">{message.correction.explanation}</small></div>}</article>)}
            <div ref={transcriptEnd}/>
          </div>
          {live && <form className="panda-call-compose" onSubmit={event => void send(event)}><div><input value={draft} onChange={event => setDraft(event.target.value)} placeholder={copy.typePlaceholder} aria-label={copy.typeLabel} maxLength={2000} disabled={!live || sending} dir="auto"/><button type="submit" aria-label={sending ? copy.sending : copy.send} disabled={!canSend || !draft.trim()}>{sending ? <LoaderCircle size={17} className="panda-call-spin"/> : <Send size={17}/>}</button></div><small>{copy.inputHint}</small></form>}
        </aside>}
      </div>

      <footer className="panda-call-footer">
        {(call.error || call.notice || warning) && <div className={`panda-call-notice ${call.error ? 'is-error' : ''}`} role={call.error ? 'alert' : 'status'}><CircleAlert size={16}/><span>{call.error || warning || call.notice}</span></div>}
        {!live && !connecting ? <div className={`panda-call-welcome ${ended ? 'is-ended' : ''}`}>
          <div className="panda-call-welcome-text">{ended && <span className="panda-call-eyebrow">{copy.endedLabel}</span>}<h2>{ended ? endTitle : copy.welcome}</h2><p>{ended ? endDescription : copy.welcomeDescription}</p></div>
          <div className="panda-call-start-wrap"><button type="button" className="panda-call-start" onClick={() => void call.start()}><Headphones size={20}/>{ended ? copy.restart : copy.start}<ChevronRight size={18}/></button><button type="button" className="panda-call-preview" onClick={() => void previewGreeting()} disabled={previewing}><Volume2 size={16}/>{previewing ? copy.previewing : copy.preview}</button>{previewError && <small className="panda-call-preview-error" role="status">{previewError}</small>}<small>{copy.startNote}</small></div>
        </div> : <div className="panda-call-controls-row">
          <div className="panda-call-microphone-status"><span className={`panda-call-mic-symbol ${live && !call.muted ? 'is-on' : ''}`}>{live && !call.muted ? <Mic size={18}/> : <MicOff size={18}/>}</span><span><strong>{live ? call.muted ? copy.micOff : copy.micOn : copy.micInactive}</strong><VoiceMeter level={call.level} active={live && !call.muted} muted={call.muted}/></span></div>
          <div className="panda-call-main-controls"><button type="button" className={`panda-call-control panda-call-mute ${call.muted ? 'is-muted' : ''}`} aria-label={call.muted ? copy.unmute : copy.mute} title={call.muted ? copy.unmute : copy.mute} aria-pressed={call.muted} disabled={!live} onClick={call.toggleMute}>{call.muted ? <MicOff size={21}/> : <Mic size={21}/>}</button><button type="button" className="panda-call-end" onClick={call.end}><PhoneOff size={20}/><span>{copy.end}</span></button><button type="button" className={`panda-call-control ${subtitles ? 'is-selected' : ''}`} aria-label={subtitles ? copy.subtitlesOn : copy.subtitlesOff} title={subtitles ? copy.subtitlesOn : copy.subtitlesOff} aria-pressed={subtitles} onClick={() => setSubtitles(value => !value)}><Subtitles size={22}/></button></div>
          <div className="panda-call-turn-control">{connecting ? <span><LoaderCircle size={15} className="panda-call-spin"/>{copy.connecting}</span> : call.state === 'speaking' ? <button type="button" onClick={call.interrupt}><AudioLines size={16}/>{copy.interrupt}</button> : call.state === 'listening' && !call.muted ? <button type="button" onClick={call.submitSpeech} aria-label={copy.finishTurnLabel}>{copy.finishTurn}<ChevronRight size={16}/></button> : <span>{stateText}</span>}</div>
        </div>}
        {!live && !connecting && <div className="panda-call-privacy"><ShieldCheck size={14}/><p>{copy.micNotice} <span>{copy.aiNotice}</span></p></div>}
        {live && !panelOpen && lastMessage?.role === 'user' && <p className="panda-call-recent-user" dir="auto"><span>{copy.you}:</span> {lastMessage.text}</p>}
      </footer>
    </div>
  </dialog>;
}
