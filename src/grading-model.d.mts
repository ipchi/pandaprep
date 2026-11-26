import type {Assignment,AssignmentResult,TeacherGrade,Topic} from './data';
export type GradingSubject={id:string;label:string;tone:string};
export const gradingSubjects:GradingSubject[];
export function assignmentSubject(assignment:Pick<Assignment,'topics'|'book'|'subjectId'>,topics?:Topic[]):GradingSubject;
export function latestResult(results:AssignmentResult[],studentId:string):AssignmentResult|null;
export function currentGrade(result?:AssignmentResult|null):TeacherGrade|null;
export function gradeAverage(grades:(TeacherGrade|null|undefined)[]):number|null;
export function gradingRowKey(classCode:string,assignmentId:string,studentId:string):string;
export function teacherMetrics(rows:{result?:AssignmentResult|null}[],memberCount:number):{students:number;graded:number;pending:number;average:number|null};
