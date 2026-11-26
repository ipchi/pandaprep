import {parse,derivative} from 'mathjs';
const functions=new Set(['sqrt','abs','sin','cos','tan','asin','acos','atan','log','log10','exp','floor','ceil','round']);
const fmt=n=>String(Number(n.toPrecision(10)));
export function safeExpression(expression){
 if(typeof expression!=='string'||expression.length>240)throw Error('Formula juda uzun.');
 const root=parse(expression.replaceAll('²','^2').replaceAll('³','^3').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').replaceAll('π','pi'));let count=0;
 root.traverse(node=>{if(++count>100)throw Error('Formula murakkab.');if(node.isConstantNode&&typeof node.value==='number'&&Number.isFinite(node.value)&&Math.abs(node.value)<=1e12)return;if(node.isSymbolNode&&(['x','pi','e'].includes(node.name)||functions.has(node.name)))return;if(node.isParenthesisNode)return;if(node.isOperatorNode&&['+','-','*','/','^'].includes(node.op))return;if(node.isFunctionNode&&functions.has(node.fn.name)&&node.args.length>=1&&node.args.length<=2)return;throw Error('Faqat matematik ifoda yozing.');});return root;
}
function poly(n){
 if(n.isParenthesisNode)return poly(n.content);if(n.isConstantNode)return [Number(n.value),0,0];if(n.isSymbolNode&&n.name==='x')return [0,1,0];if(!n.isOperatorNode)throw Error('Unsupported');
 const a=poly(n.args[0]),b=n.args[1]?poly(n.args[1]):null;if(!b)return a.map(v=>n.op==='-'?-v:v);
 if(['+','-'].includes(n.op))return a.map((v,i)=>v+(n.op==='+'?b[i]:-b[i]));
 if(n.op==='/'&&!b[1]&&!b[2]&&b[0])return a.map(v=>v/b[0]);
 if(n.op==='*'){const out=[0,0,0,0,0];a.forEach((v,i)=>b.forEach((w,j)=>out[i+j]+=v*w));if(out[3]||out[4])throw Error('Unsupported');return out.slice(0,3)}
 if(n.op==='^'&&!b[1]&&!b[2]&&b[0]===2&&!a[2])return [a[0]**2,2*a[0]*a[1],a[1]**2];throw Error('Unsupported');
}
export function solveMath(text){
 const raw=text.trim().replace(/^(yech|solve|hisobla|calculate)\s*:?\s*/i,'').replace(/\?$/,'').trim();
 try{
  const percent=raw.match(/^(\d+(?:\.\d+)?)\s*(?:ning|dan)\s*(\d+(?:\.\d+)?)\s*%\s*(?:i|ini|necha)?$/i);
  if(percent){const n=Number(percent[1]),p=Number(percent[2]),answer=n*p/100;return {reply:`**Nimani topamiz?** ${n} ning ${p}% qismini.\n\n1. Foiz — yuzdan bir ulush. Bir foiz: $${n}/100=${fmt(n/100)}$.\n2. ${p} ta shunday ulush olamiz: $${fmt(n/100)}\\times ${p}=${fmt(answer)}$.\n\n**Javob:** $${fmt(answer)}$.\n\n**Tekshiruv:** ${n?`${fmt(answer)} / ${n} × 100 = ${p}%`:'0 ning istalgan foizi 0'}.`,hint:`Avval ${n} ni 100 ga bo‘lib, 1% ni top. Keyin ${p} ga ko‘paytir.`,practice:`${n+100} ning ${p}% ini top. Birinchi qadam qanday?`};}
  if(/^(derivative|hosila) /.test(raw)){const root=safeExpression(raw.replace(/^\w+\s+/,'')),result=derivative(root,'x');return {reply:`**Hosila:** $\\frac{d}{dx}(${root.toTex()})=${result.toTex()}$.\n\nDarajali had uchun $x^n$ ning hosilasi $nx^{n-1}$: ko‘rsatkich oldinga tushadi, daraja bittaga kamayadi. O‘zgarmas sonning hosilasi 0.`,hint:'Har bir hadga alohida hosila qoidasini qo‘lla.'};}
  if(raw.includes('=')){
   const sides=raw.split('=');if(sides.length!==2)return null;const l=safeExpression(sides[0]),r=safeExpression(sides[1]),lc=poly(l),rc=poly(r),[c,b,a]=lc.map((v,i)=>v-rc[i]);
   if(!a&&!b)return {reply:c?'Yechim yo‘q: x li hadlar bekor bo‘lgach, teng bo‘lmagan sonlar qoldi.':'Har qanday haqiqiy x mos keladi: ikki tomon bir xil ifoda.',hint:'Ikki tomondagi o‘xshash hadlarni qisqartir.'};
   let roots,steps;
   if(!a){roots=[-c/b];steps=`1. Tenglikning ikki tomonidan bir xil hadlarni ayirib, $${fmt(b)}x+(${fmt(c)})=0$ ko‘rinishga keltiramiz. Bu tenglikni saqlaydi.\n2. O‘zgarmas hadni ayiramiz: $${fmt(b)}x=${fmt(-c)}$.\n3. Ikkala tomonni ${fmt(b)} ga bo‘lamiz. Shunda x yolg‘iz qoladi.`;}
   else{const D=b*b-4*a*c;if(D<0)return {reply:`Diskriminant $D=b^2-4ac=${fmt(D)}<0$. **Haqiqiy ildiz yo‘q.** Kompleks ildizlar: $x=\\frac{${fmt(-b)}\\pm i\\sqrt{${fmt(-D)}}}{${fmt(2*a)}}$.`,hint:'Avval D = b² − 4ac ni hisobla.'};roots=[(-b+Math.sqrt(D))/(2*a),(-b-Math.sqrt(D))/(2*a)];steps=`1. Hadlarni bir tomonga yig‘amiz: $${fmt(a)}x^2+(${fmt(b)})x+(${fmt(c)})=0$.\n2. Diskriminant: $D=b^2-4ac=${fmt(D)}$.\n3. Kvadrat tenglama formulasi $x=\\frac{-b\\pm\\sqrt{D}}{2a}$ ga sonlarni qo‘yamiz.`;}
   roots=[...new Set(roots)];const check=roots.map(x=>{const left=l.evaluate({x}),right=r.evaluate({x});if(!Number.isFinite(left)||!Number.isFinite(right)||Math.abs(left-right)>1e-6*Math.max(1,Math.abs(left),Math.abs(right)))throw Error('Tekshiruv o‘tmadi');return `$x=${fmt(x)}$: chap tomon ${fmt(left)}, o‘ng tomon ${fmt(right)}.`}).join('\n');
   return {reply:`**Berilgan:** $${l.toTex()}=${r.toTex()}$. **Maqsad:** tenglikni rost qiladigan x ni topish.\n\n${steps}\n\n**Javob:** ${roots.map(x=>`$x=${fmt(x)}$`).join(' yoki ')}.\n\n**O‘rniga qo‘yib tekshiramiz:**\n${check}\n\nNega ikkala tomonga bir xil amal qildik?`,hint:'x qatnashgan hadlarni bir tomonga, oddiy sonlarni ikkinchi tomonga yig‘. Tenglikning ikkala tomoniga bir xil amal qil.',practice:'O‘xshash mashq: $3x+6=21$. Avval ikkala tomondan qaysi sonni ayirasan?',graph:{points:Array.from({length:61},(_,i)=>{const x=(i-30)/3;return [x,a*x*x+b*x+c]}),label:`y = ${fmt(a)}x² + (${fmt(b)})x + (${fmt(c)})`}};
  }
  const root=safeExpression(raw);let hasX=false;root.traverse(n=>{if(n.isSymbolNode&&n.name==='x')hasX=true});if(hasX)return null;
  const value=root.evaluate();if(typeof value!=='number'||!Number.isFinite(value))return null;
  return {reply:`**Hisoblaymiz:** $${root.toTex()}$.\n\nAvval qavslar, keyin daraja/ildiz, so‘ng ko‘paytirish va bo‘lish, oxirida qo‘shish va ayirish. Bir xil darajadagi amallar chapdan o‘ngga bajariladi.\n\n**Natija:** $${fmt(value)}$. Trigonometrik funksiyalar radianlarda: masalan $\\sin(\\pi/6)=0.5$.`,hint:'Qavs ichidan boshla. Ko‘paytirish va bo‘lishni qo‘shishdan oldin bajar.'};
 }catch{return null}
}
