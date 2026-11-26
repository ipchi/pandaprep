import {access,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
export function privateBookMetadata(){return {name:'private-book-metadata',enforce:'pre',async buildStart(){for(const path of ['public/books','public/private']){try{await access(path)}catch(error){if(error.code==='ENOENT')continue;throw error}throw Error('Move private files outside the public directory: '+path)}},resolveId(source){
 const path=source.split('?')[0];
 if(path.endsWith('/book-exercises.json'))return '\0pandaprep-book-metadata';
 if(path.endsWith('/book-quiz-seeds.mjs'))return '\0pandaprep-book-seeds';
},async load(id){
 if(id==='\0pandaprep-book-seeds')return 'export const bookQuizSeeds={};';
 const virtual=id==='\0pandaprep-book-metadata';
 const path=virtual?resolve('src/book-exercises.json'):id.split('?')[0];
 if(path.replace(/\\/g,'/').endsWith('/src/book-quiz-seeds.mjs'))return 'export const bookQuizSeeds={};';
 if(!path.replace(/\\/g,'/').endsWith('/src/book-exercises.json'))return;
 const source=JSON.parse(await readFile(path,'utf8'));
 const value=JSON.stringify({sourceSha256:source.sourceSha256,questions:source.questions.map(q=>({id:q.id,topic:q.topic,section:q.section,difficulty:q.difficulty,prompt:'',passage:'',options:[],correct:-1,explanation:'',book:{id:q.book.id,page:q.book.page,exercise:q.book.exercise,kind:q.book.kind}}))});
 return virtual?'export default '+value+';':value;
}}}
