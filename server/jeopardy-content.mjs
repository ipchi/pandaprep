import {cefrQuestionsByTopic,cefrTopics} from '../src/cefr-grammar/index.mjs';

const q=(id,prompt,answer,explanation='')=>({id,prompt,answer,explanation});
export const jeopardyGames=[
 {id:'sat-math-arena',title:'SAT Math Championship',subject:'Mathematics',language:'English',difficulty:'Mixed',duration:35,categories:[
  {id:'algebra',title:'Algebra',questions:[q('alg-100','If 3x + 5 = 20, what is x?','5','Subtract 5, then divide by 3.'),q('alg-200','What is the slope of y = 2x − 7?','2'),q('alg-300','Solve: x² − 9 = 0.','x = 3 or x = −3'),q('alg-400','If f(x)=2x+1, find f(6).','13'),q('alg-500','A line passes through (2,5) with slope 3. What is its y-intercept?','−1')]},
  {id:'geometry',title:'Geometry',questions:[q('geo-100','How many degrees are in a triangle?','180°'),q('geo-200','Area of a rectangle with length 8 and width 3?','24 square units'),q('geo-300','What is the radius of a circle with diameter 14?','7'),q('geo-400','A right triangle has legs 6 and 8. Find the hypotenuse.','10'),q('geo-500','What is the measure of each interior angle of a regular hexagon?','120°')]},
  {id:'data',title:'Data & Probability',questions:[q('dat-100','What is the mean of 2, 4, and 6?','4'),q('dat-200','A fair coin is flipped once. Probability of heads?','1/2'),q('dat-300','What is the median of 3, 9, 4, 7, 5?','5'),q('dat-400','A $50 item is discounted 20%. Sale price?','$40'),q('dat-500','If a data set has standard deviation 0, what does that mean?','All values are identical')]},
  {id:'functions',title:'Functions',questions:[q('fun-100','What is the domain of a polynomial function?','All real numbers'),q('fun-200','If g(x)=x−4, find g(10).','6'),q('fun-300','What is the vertex of y=(x−2)²+3?','(2, 3)'),q('fun-400','A quantity doubles every hour. What type of growth is this?','Exponential growth'),q('fun-500','For y=|x|, what is the minimum value?','0')]},
  {id:'challenge',title:'Final Challenge',questions:[q('cha-100','What is 25% of 80?','20'),q('cha-200','Simplify 4(2x−3).','8x−12'),q('cha-300','If 5 notebooks cost $15, one notebook costs?','$3'),q('cha-400','What is the positive solution of 2x+6=18?','6'),q('cha-500','A square has area 144. Its perimeter?','48 units')]}
 ]},
 {id:'general-knowledge',title:'World Knowledge Arena',subject:'General Knowledge',language:'English',difficulty:'Mixed',duration:30,categories:[
  {id:'science',title:'Science',questions:[q('sci-100','What planet is known as the Red Planet?','Mars'),q('sci-200','What gas do plants absorb?','Carbon dioxide'),q('sci-300','What is H2O commonly called?','Water'),q('sci-400','What force keeps planets in orbit?','Gravity'),q('sci-500','What is the largest organ of the human body?','Skin')]},
  {id:'history',title:'History',questions:[q('his-100','Which ancient civilization built the pyramids at Giza?','Ancient Egyptians'),q('his-200','How many continents are there?','7'),q('his-300','What is the capital of Uzbekistan?','Tashkent'),q('his-400','Which ocean is the largest?','Pacific Ocean'),q('his-500','What line divides Earth into northern and southern halves?','The Equator')]},
  {id:'english',title:'English',questions:[q('eng-100','Give a synonym for “rapid”.','Fast / quick'),q('eng-200','What is the past tense of “go”?','Went'),q('eng-300','Identify the adjective: “The bright star shines.”','Bright'),q('eng-400','What punctuation ends a direct question?','Question mark'),q('eng-500','What is a comparison using “like” or “as” called?','Simile')]},
  {id:'logic',title:'Logic',questions:[q('log-100','What comes next: 2, 4, 6, 8, …?','10'),q('log-200','If all A are B and all B are C, are all A C?','Yes'),q('log-300','How many sides does a hexagon have?','6'),q('log-400','What is the opposite of “scarce”?','Abundant'),q('log-500','A clock shows 3:00. What is the angle between the hands?','90°')]},
  {id:'languages',title:'Languages',questions:[q('lan-100','What language is spoken in Brazil?','Portuguese'),q('lan-200','Arabic is written primarily in which direction?','Right to left'),q('lan-300','What is “hello” in Uzbek?','Salom'),q('lan-400','What is the plural of “child”?','Children'),q('lan-500','How many letters are in the English alphabet?','26')]}
 ]}
];
const cefrById=new Map(cefrTopics.map(topic=>[topic.id,topic]));
const categoryTitles=['Boshlash','Shaklni tanlash','Gapni to‘ldirish','Yakuniy mashq'];

export function findJeopardyGame(id){
 const topic=cefrById.get(id);
 if(!topic)return jeopardyGames.find(game=>game.id===id);
 const questions=cefrQuestionsByTopic.get(id);
 return {
  id,title:topic.title,subject:'Ingliz tili',language:'English',difficulty:topic.level,duration:20,
  categories:categoryTitles.map((title,index)=>({
   id:`${id}-column-${index+1}`,title,
   questions:questions.slice(index*4,index*4+4).map(question=>q(
    question.id,`${question.passage} — ${question.options.join(' / ')}`,question.options[question.correct],question.explanation
   )),
  })),
 };
}

export const publicJeopardyGame=g=>({...g,categories:g.categories.map(c=>({...c,questions:c.questions.map(({answer,explanation,...x})=>x)}))});
