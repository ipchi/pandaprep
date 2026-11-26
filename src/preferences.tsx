import {createContext,useCallback,useContext,useEffect,useState} from 'react';
import type {ReactNode} from 'react';
import {setTranslationLanguage} from './i18n';

export type Language='uz'|'ru'|'en';
export type LearningLanguage='sat'|'en'|'ar';
export type Theme='light'|'dark';
export type Preferences={language:Language;theme:Theme;learningLanguage:LearningLanguage};
function initial():Preferences{try{const saved=JSON.parse(localStorage.getItem('pandaprep-preferences')||'{}');return {language:['uz','ru','en'].includes(saved.language)?saved.language:'uz',theme:saved.theme==='dark'?'dark':'light',learningLanguage:['sat','en','ar'].includes(saved.learningLanguage)?saved.learningLanguage:'sat'}}catch{return {language:'uz',theme:'light',learningLanguage:'sat'}}}
const Context=createContext<{preferences:Preferences;setPreferences:(value:Partial<Preferences>)=>void}|null>(null);
export function PreferencesProvider({children}:{children:ReactNode}){
 const [preferences,set]=useState<Preferences>(initial);
 setTranslationLanguage(preferences.language);
 const setPreferences=useCallback((value:Partial<Preferences>)=>set(current=>({...current,...value})),[]);
 useEffect(()=>{document.documentElement.dataset.theme=preferences.theme;document.documentElement.lang=preferences.language;document.documentElement.dir='ltr';document.documentElement.style.colorScheme=preferences.theme;document.querySelector('meta[name="theme-color"]')?.setAttribute('content',preferences.theme==='dark'?'#15121e':'#3159D9');try{localStorage.setItem('pandaprep-preferences',JSON.stringify(preferences))}catch{}},[preferences]);
 useEffect(()=>{const changed=(event:StorageEvent)=>{if(event.key==='pandaprep-preferences')set(initial())};window.addEventListener('storage',changed);return()=>window.removeEventListener('storage',changed)},[]);
 return <Context.Provider value={{preferences,setPreferences}}>{children}</Context.Provider>;
}
export function usePreferences(){const value=useContext(Context);if(!value)throw new Error('PreferencesProvider required');return value}
