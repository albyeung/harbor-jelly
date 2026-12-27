import fs from 'fs'
export const load=f=>fs.readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l))
export const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
const T=[0,12.71,4.30,3.18,2.78,2.57,2.45,2.36,2.31,2.26,2.23,2.20,2.18,2.16,2.14,2.13,2.12,2.11,2.10,2.09,2.09]
export const sd=a=>Math.sqrt(a.reduce((s,x)=>s+(x-mean(a))**2,0)/(a.length-1))
export const half=a=>(T[a.length-1]??1.98)*sd(a)/Math.sqrt(a.length)
export const q=(a,p)=>{a=[...a].sort((x,y)=>x-y);const i=p*(a.length-1),l=Math.floor(i),h=Math.ceil(i);return a[l]+(a[h]-a[l])*(i-l)}
