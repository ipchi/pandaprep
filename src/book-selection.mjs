export function rectangleText(words,rect){
 const selected=words.filter(word=>word.x+word.width/2>=rect.x&&word.x+word.width/2<=rect.x+rect.width&&word.y+word.height/2>=rect.y&&word.y+word.height/2<=rect.y+rect.height);
 // OCR/PDF words already carry reading order, including separate columns.
 return selected.map(word=>word.text).join(' ').replace(/([a-z])-\s+([a-z])/gi,'$1$2').replace(/\s+([,.;:!?])/g,'$1').replace(/\s+/g,' ').trim();
}
