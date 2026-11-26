import manifest from './book-pages.json' with {type:'json'};
export const pandaBook=manifest;
export const bookPage=number=>manifest.pages.find(p=>p.number===number);
export function normalizeBookSelection(value){
 if(!value||value.id!==manifest.id)throw new Error('Kitobni tanlang.');
 const {page,from,to}=value;
 if(!Number.isInteger(page)||!bookPage(page))throw new Error('Kitobdagi bet raqamini to‘g‘ri kiriting.');
 if(bookPage(page).blank)throw new Error('PDF’dagi bu bet bo‘sh. Misollar bor boshqa betni tanlang.');
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||to<from||to>100||to-from>=50)throw new Error('Misol oralig‘i noto‘g‘ri. Masalan: 20 dan 24 gacha (ko‘pi bilan 50 ta).');
 return {id:manifest.id,page,from,to};
}
export function bookExercises(book){return Array.from({length:book.to-book.from+1},(_,i)=>book.from+i);}
export function bookLabel(book){return `${book.page}-bet · ${book.from===book.to?book.from+'-misol':book.from+'–'+book.to+'-misollar'}`;}
