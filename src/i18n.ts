import translations from './translations.json';
import premiumTranslations from './premium-translations.json';
import premiumUz from './premium-uz-translations.json';
export type Language='uz'|'ru'|'en';
let language:Language='uz';
export function setTranslationLanguage(value:Language){language=value}
export function locale(){return language==='uz'?'uz-UZ':language==='ru'?'ru-RU':'en-US'}
export function t(text:string|undefined):string{
 if(text===undefined)return "";
 if(language==='uz')return (premiumUz as Record<string,string>)[text]||text;
 const entry=(translations as Record<string,string[]>)[text]||(premiumTranslations as Record<string,string[]>)[text];
 if(entry)return entry[language==='ru'?0:1];
 const greeting=text.match(/^Salom, (.*)! 👋$/);if(greeting)return `${language==='ru'?'Привет':'Hello'}, ${greeting[1]}! 👋`;
 return text;
}
