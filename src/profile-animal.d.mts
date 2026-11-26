import type {Animal} from './data';
export function isHippoName(name:unknown):boolean;
export function profileAnimal(name:unknown,animal:unknown):Animal;
export function applyNameAnimal<T extends {name?:unknown;animal?:unknown;preferredAnimal?:unknown}>(profile:T):T;
