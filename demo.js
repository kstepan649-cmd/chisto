import {defaults,quote,slots,dayPlus} from './calc.js'
const key='chisto:demo:1'
const start=()=>({cfg:{...defaults,rev:1,policy:'Это демонстрация. Заявки и фотографии остаются в текущей вкладке. Для показа используйте тестовые данные. Очистить их можно в демо-кабинете.'},orders:[],crew:[],images:{},next:1,staff:1,pic:1})
function read(){return JSON.parse(sessionStorage.getItem(key))||start()}
const fail=message=>{throw Error(message)}
const publicOrder=({date,hour,min})=>({date,hour,min})
export async function api(endpoint,p){
 const db=read(), c=db.cfg
 const today=new Date(Date.now()+c.utc*3600000).toISOString().slice(0,10)
 const busy=(except=0)=>db.orders.filter(o=>o.stage!==4&&o.id!==except).map(publicOrder)
 const checkSlot=(o,except=0)=>{
   if(o.date<=today||o.date>dayPlus(today,60)||!slots(c,o.date,o.min,busy(except)).includes(o.hour))fail('Выберите свободное время на ближайшие 60 дней.')
 }
 if(endpoint==='owner')return {...db,today}
 if(endpoint==='public')return {cfg:c,today,busy:busy()}
 if(endpoint==='logout'){sessionStorage.removeItem(key);return}
 let result={ok:true}
 if(endpoint==='order'){
   if(p.rev!==c.rev)fail('Обновите страницу для нового расчёта.')
   const q=quote(c,p.s)
   checkSlot({...p,min:q.min})
   const id=db.next++
   const photos=p.images.map(image=>{const i=db.pic++;db.images[i]=image;return i})
   db.orders.unshift({...q,id,name:p.name,phone:p.phone,address:p.address,comment:p.comment,date:p.date,hour:p.hour,photos,worker:0,stage:0,telegram:'off'})
   result={id}
 }else if(endpoint==='settings'){
   if(p.start>=p.end)fail('Окончание смены должно быть позже начала.')
   const services=c.services.map((v,i)=>({...v,...p.services[i]}))
   if(!services.some(v=>v.on))fail('Оставьте хотя бы одну услугу')
   db.cfg={...p,services,rev:c.rev+1}
 }else if(endpoint==='edit'){
   const o=db.orders.find(x=>x.id===p.id)
   if(p.stage!==4){
     checkSlot({...o,...p},p.id)
     if(p.worker&&db.orders.some(v=>v.id!==o.id&&v.stage!==4&&v.worker===p.worker&&v.date===p.date&&v.hour*60<p.hour*60+o.min+c.travel&&v.hour*60+v.min+c.travel>p.hour*60))fail('Сотрудник занят в это время.')
   }
   Object.assign(o,p)
 }else if(endpoint==='crew'){
   if(p.remove){
     if(db.orders.some(o=>o.worker===p.id&&o.stage<3))fail('Переназначьте активные заказы сотрудника')
     db.crew=db.crew.filter(w=>w.id!==p.id)
   }else if(p.id)Object.assign(db.crew.find(w=>w.id===p.id),p)
   else db.crew.push({...p,id:db.staff++})
 }else if(endpoint==='remove'){
   for(const i of db.orders.find(o=>o.id===p.id).photos)delete db.images[i]
   db.orders=db.orders.filter(o=>o.id!==p.id)
 }else if(endpoint==='drop'){
   delete db.images[p.id]
   for(const o of db.orders)o.photos=o.photos.filter(i=>i!==p.id)
 }else fail('Эта функция доступна в полной версии.')
 try{sessionStorage.setItem(key,JSON.stringify(db))}catch{fail('Память вкладки заполнена. Удалите несколько тестовых фото в кабинете.')}
 return result
}
export async function compact(f){
 if(f.size>4194304||!['image/png','image/webp','image/jpeg'].includes(f.type))fail('Выберите JPEG, PNG или WebP до 4 МБ')
 const url=URL.createObjectURL(f)
 try{
   const img=new Image()
   img.src=url
   await img.decode()
   const canvas=document.createElement('canvas'),k=Math.min(1,768/Math.max(img.width,img.height))
   canvas.width=Math.max(1,Math.round(k*img.width));canvas.height=Math.max(1,Math.round(k*img.height))
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
   return canvas.toDataURL('image/webp',.78)
 }finally{URL.revokeObjectURL(url)}
}
