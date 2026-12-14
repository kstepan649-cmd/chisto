import {defaults,quote,slots,dayPlus,photoRequest} from './calc.js'
export const photoAccept = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif'
export const photoLimit = 20
const key='chisto:demo:1'
const start=()=>({cfg:{...defaults,rev:1,policy:'Это демонстрация. Заявки и фотографии остаются в текущей вкладке. Для показа используйте тестовые данные. Очистить их можно в демо-кабинете.'},orders:[],crew:[],images:{},next:1,staff:1,pic:1})
function read(){return JSON.parse(sessionStorage.getItem(key))||start()}
const fail=message=>{throw Error(message)}
const publicOrder=({date,hour,min})=>({date,hour,min})
export async function api(endpoint,p){
 const db=read(), c=db.cfg
 const today=new Date(Date.now()+c.utc*3600000).toISOString().slice(0,10)
 const busy=(except=0)=>db.orders.filter(o=>o.kind!=='estimate'&&o.stage!==4&&o.id!==except).map(publicOrder)
 const checkSlot=(o,except=0)=>{
   if(o.date<=today||o.date>dayPlus(today,60)||!slots(c,o.date,o.min,busy(except)).includes(o.hour))fail('Выберите свободное время на ближайшие 60 дней.')
 }
 if(endpoint==='owner')return {...db,today}
 if(endpoint==='public')return {cfg:c,today,busy:busy()}
 if(endpoint==='logout'){sessionStorage.removeItem(key);return}
 let result={ok:true}
 if(endpoint==='order'||endpoint==='estimate'){
   if(p.rev!==c.rev)fail('Обновите страницу для нового расчёта.')
   let details
   if(endpoint==='estimate'){
     details=photoRequest(c,p)
   }else{
     const q=quote(c,p.s)
     checkSlot({...p,min:q.min})
     details={...q,name:p.name,phone:p.phone,address:p.address,comment:p.comment,date:p.date,hour:p.hour,worker:0}
   }
   const id=db.next++
   const photos=p.images.map(image=>{const i=db.pic++;db.images[i]=image;return i})
   if(details.kind==='estimate')details.overview=photos[0]
   db.orders.unshift({...details,id,photos,stage:0,telegram:'off'})
   result={id}
 }else if(endpoint==='settings'){
   if(p.start>=p.end)fail('Окончание смены должно быть позже начала.')
   const services=c.services.map((v,i)=>({...v,...p.services[i]}))
   if(!services.some(v=>v.on))fail('Оставьте хотя бы одну услугу')
   db.cfg={...p,services,rev:c.rev+1}
 }else if(endpoint==='estimate-edit'){
   const o=db.orders.find(x=>x.id===p.id&&x.kind==='estimate')
   if(!o)fail('Запрос оценки не найден.')
   const offer=p.offer===''?null:Number(p.offer)
   if(offer!==null&&(!Number.isSafeInteger(offer)||offer<=0))fail('Укажите цену в рублях.')
   Object.assign(o,{offer,note:p.note,stage:offer===null?0:5})
 }else if(endpoint==='edit'){
   const o=db.orders.find(x=>x.id===p.id)
   if(!o||o.kind==='estimate')fail('Запись на выезд не найдена.')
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
export async function compact(file) {
  if (!file || !file.size) fail('Файл пуст. Выберите другое фото.')
  if (file.size > photoLimit * 1024 * 1024) fail('Выберите фото до ' + photoLimit + ' МБ.')
  const heic = /^image\/hei[cf]$/i.test(file.type) ||
    ((!file.type || file.type === 'application/octet-stream') && /\.hei[cf]$/i.test(file.name))
  if (!heic && !['image/png', 'image/webp', 'image/jpeg'].includes(file.type))
    fail('Выберите фото в формате JPEG, PNG или WebP.')
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    try {
      await img.decode()
    } catch {
      fail(heic
        ? 'Браузер не открыл HEIC/HEIF. Сохраните фото в JPEG или сделайте скриншот и выберите его.'
        : 'Не удалось прочитать фото. Попробуйте другое изображение в JPEG, PNG или WebP.')
    }
    if (img.naturalWidth * img.naturalHeight > 52_000_000)
      fail('Слишком большое разрешение. Уменьшите снимок до 52 Мп или выберите другое фото.')
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight))
    canvas.width = Math.max(1, Math.round(scale * img.naturalWidth))
    canvas.height = Math.max(1, Math.round(scale * img.naturalHeight))
    const ctx = canvas.getContext('2d')
    if (!ctx) fail('Не удалось сжать фото. Выберите снимок меньшего размера.')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    let data = canvas.toDataURL('image/webp', 0.8)
    // Safari can return a much larger PNG when WebP encoding isn't available.
    if (data.length > 700000) data = canvas.toDataURL('image/jpeg', 0.75)
    if (data === 'data:,') fail('Не удалось сжать фото. Выберите другой снимок.')
    return data
  } finally {
    URL.revokeObjectURL(url)
  }
}
