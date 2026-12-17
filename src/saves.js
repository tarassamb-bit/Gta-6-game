// Three save slots in localStorage. Slot 1 keeps using the original
// discoveries key, so progress from before save slots existed stays in it.
export const SLOTS=[1,2,3]
const saveKey=n=>`costa-azul.save.${n}`
const lastKey='costa-azul.lastSlot'
const SECRETS=['skipper','signal','tape','stars','toy']
export const discoveryKey=n=>n===1?'costa-azul.discoveries.v1':`costa-azul.discoveries.v1.slot${n}`
export const activeSlot=()=>window.costaSlot||1

function read(key){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
export function readSlot(n){return read(saveKey(n))}
export function writeSlot(n,data){
  try{localStorage.setItem(saveKey(n),JSON.stringify(data));localStorage.setItem(lastKey,String(n));return true}catch{return false}
}
export function eraseSlot(n){
  try{localStorage.removeItem(saveKey(n));localStorage.removeItem(discoveryKey(n))}catch{}
}
export function lastSlot(){
  const n=+(localStorage.getItem(lastKey)||0)
  return SLOTS.includes(n)?n:0
}
export function summary(n){
  const save=readSlot(n),found=read(discoveryKey(n))||{}
  const discoveries=SECRETS.filter(k=>found[k]===true).length
  return {save,discoveries,total:SECRETS.length,empty:!save&&!Object.keys(found).length}
}
export function playtime(seconds){
  const m=Math.floor(seconds/60),h=Math.floor(m/60)
  return h?`${h} h ${String(m%60).padStart(2,'0')} min`:`${m} min`
}
