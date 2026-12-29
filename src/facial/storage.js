import {createState,validateState} from './registration.js';
export const STORAGE_KEY='puppet-box-facial-v01';
export function loadState(storage){const raw=storage.getItem(STORAGE_KEY);return raw?validateState(JSON.parse(raw)):createState();}
export function saveState(storage,state){storage.setItem(STORAGE_KEY,JSON.stringify(validateState(state)));}
