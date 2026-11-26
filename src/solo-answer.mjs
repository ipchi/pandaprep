const numeric=/^\s*[+−-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*\d+(?:\.\d+)?)?\s*$/;
const symbolic=/^[\d⁰¹²³⁴⁵⁶⁷⁸⁹\sxXπ√()+.*\/\^−-]+$/;
const writable=option=>typeof option==='string'&&(numeric.test(option)||(symbolic.test(option)&&/[\dx]/i.test(option)));
// Keep only two classic multiple-choice positions in a ten-question solo Math set.
export function isWrittenQuestion(question,index,mode){return ['solo','mistakes'].includes(mode)&&question?.book?question.book.kind==='number':mode==='solo'&&question?.section==='math'&&index%5!==0&&question.options.length===4&&question.options.every(writable);}
