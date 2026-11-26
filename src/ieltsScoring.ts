export type CriteriaScores={taskResponse:number;coherence:number;lexical:number;grammar:number};
export function roundHalf(value:number){if(!Number.isFinite(value))throw new Error('Invalid band score');return Math.min(9,Math.max(0,Math.round(value*2)/2))}
export function calculateTaskBand(scores:CriteriaScores){const values=[scores.taskResponse,scores.coherence,scores.lexical,scores.grammar];if(values.some(value=>!Number.isFinite(value)||value<0||value>9))throw new Error('Invalid criterion score');const raw=values.reduce((sum,value)=>sum+value,0)/4;return {raw,estimatedBand:roundHalf(raw)} }
export function calculateWritingBand(task1:number,task2:number){if(!Number.isFinite(task1)||!Number.isFinite(task2))throw new Error('Both tasks must be assessed');return roundHalf((task1+2*task2)/3)}
