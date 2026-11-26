import {ArrowRight,Sparkles} from 'lucide-react';
import type {PracticeSubject} from './practice-types';
import './InteractivePractice.css';
export function InteractiveEntry({subject}:{subject:PracticeSubject}){return <a href={'#interactive/'+subject} className="ip-entry"><span className="ip-entry-icon"><Sparkles size={25}/></span><div><small>PANDA LAB · INTERAKTIV MASHQLAR</small><h3>{subject==='sat'?'Tingla. Chiz. Kashf et.':'Tingla. Gapir. Hikoya yarat.'}</h3><p>{subject==='sat'?'Grafiklar, matematik doska va yechim detektivi.':'Suhbat, diktant, grammatika va so‘zlarni amalda o‘rgan.'}</p></div><span className="ip-entry-action">Laboratoriyani ochish <ArrowRight size={20}/></span></a>}
