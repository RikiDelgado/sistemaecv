export const ADULT_SIZES=['S','M','L','XL','XXL'];
export const KIDS_SIZES=['4','6','8','10','12','14','16'];
export const SIZES=[...ADULT_SIZES,...KIDS_SIZES];
export const COLORS={'Gris':'#55575b','Bordó':'#79233e','Blanco':'#f4f2ed','Negro':'#17181b','Aero':'#416984','Rojo':'#c62b33','Azul':'#223f7b','Celeste':'#75b9de','Verde':'#56704b','Rosa':'#d695aa','Beige':'#d5c4a8','Amarillo':'#e3bf53'};
export const COLLECTIONS=['adultos','kids'];
export const CATEGORIES=['remeras','conjuntos','otros'];
export const sizesFor=collection=>collection==='kids'?KIDS_SIZES:ADULT_SIZES;
export const sizeLabel=size=>ADULT_SIZES.includes(size)?String(ADULT_SIZES.indexOf(size)+1)+' ('+size+')':size;
export const colorKey=c=>String(c).normalize('NFC').trim().replace(/\s+/g,' ');
export const slugColor=c=>c.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const money=n=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:0}).format(n);
export const validSku=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(s);
export const validProduct=validSku;
export const validColor=c=>typeof c==='string'&&c===colorKey(c)&&c.length>=1&&c.length<=40&&!/[\x00-\x1f\x7f]/.test(c);
export const itemKey=i=>i.mode==='curve'?'curve:'+i.productId+':'+i.color:'unit:'+i.sku;
export const curveAvailable=(p,color)=>Boolean(p.wholesale_price>0&&sizesFor(p.collection).every(s=>p.variants.some(v=>v.size===s&&v.color===color&&v.available)));
export const maxOrderUnits=500;
export function parseItems(items){
 if(!Array.isArray(items)||!items.length||items.length>150)throw Error('El carrito no es válido.');
 const grouped=new Map();
 for(const i of items){
  if(!Number.isInteger(i?.qty)||i.qty<1||i.qty>maxOrderUnits)throw Error('Revisá las cantidades del carrito.');
  let entry;
  if(i.mode==='curve'&&validProduct(i.productId)&&validColor(i.color))entry={mode:'curve',productId:i.productId,color:i.color,qty:i.qty};
  else if((!i.mode||i.mode==='unit')&&validSku(i.sku))entry={mode:'unit',sku:i.sku,qty:i.qty};
  else throw Error('Producto o curva inválida.');
  const key=itemKey(entry);entry.qty+=(grouped.get(key)?.qty||0);
  if(entry.qty>maxOrderUnits)throw Error('Cantidad inválida.');
  grouped.set(key,entry);
 }
 return [...grouped.values()];
}
export function parseCart(items){
 const parsed=parseItems(items);
 if(parsed.some(i=>i.mode!=='unit'))throw Error('Formato de carrito inválido.');
 return new Map(parsed.map(i=>[i.sku,i.qty]));
}
// Se calculan importes y cantidades con datos actuales de PostgreSQL, no del navegador.
export function quoteOrder(rows,items,{publicOnly=true}={}){
 const parsed=parseItems(items), demand=new Map(), lines=[];let total=0,units=0;
 const bySku=new Map(rows.map(r=>[r.sku,r]));
 for(const i of parsed){
  let picked,price;
  if(i.mode==='curve'){
   const candidates=rows.filter(r=>r.product_id===i.productId&&r.color===i.color);
   const first=candidates[0];
   if(!first||!(Number(first.wholesale_price)>0))throw Error('La curva no está disponible.');
   picked=sizesFor(first.collection).map(s=>candidates.find(r=>r.size===s));price=Number(first.wholesale_price);
   if(picked.some(r=>!r))throw Error('Faltan talles para completar la curva.');
  }else{
   const row=bySku.get(i.sku);if(!row)throw Error('El producto ya no está disponible.');
   picked=[row];price=Number(row.price);
  }
  for(const r of picked){
   if(publicOnly&&(!r.active||!r.has_image))throw Error('Una variante ya no está publicada.');
   demand.set(r.sku,(demand.get(r.sku)||0)+i.qty);
  }
  const first=picked[0],n=picked.length*i.qty,subtotal=price*n;
  if(!Number.isSafeInteger(subtotal)||subtotal<0)throw Error('Precio inválido.');
  lines.push({mode:i.mode,productId:first.product_id||'',name:first.name,color:first.color,sizes:picked.map(r=>r.size),qty:i.qty,units:n,unitPrice:price,subtotal});
  total+=subtotal;units+=n;
 }
 if(units>maxOrderUnits||!Number.isSafeInteger(total))throw Error('El pedido supera el máximo de unidades.');
 for(const [sku,qty] of demand){if(Number(bySku.get(sku)?.quantity)<qty)throw Error('Una variante ya no tiene disponibilidad suficiente. Revisá el carrito.');}
 return {total,units,lines,demand:[...demand].map(([sku,qty])=>({sku,qty}))};
}
export function whatsappUrl(order,phone){
 if(typeof phone!=='string'||!/^\d{10,15}$/.test(phone))throw Error('WhatsApp comercial no configurado.');
 const lines=order.lines.map(l=>'• '+l.name+' | '+l.color+' | '+(l.mode==='curve'?'Curva ('+l.sizes.map(sizeLabel).join(', ')+') x'+l.qty:'Talle '+sizeLabel(l.sizes[0])+' x'+l.qty)+' — '+money(l.subtotal));
 const message=['¡Hola, NEXOR! Quiero consultar por este pedido:',order.id?'Referencia: '+order.id:'','',...lines,'','Total estimado: '+money(Number(order.total))+' ('+order.units+' prendas)','¿Me confirmás disponibilidad y entrega?'].filter((s,i)=>s!==''||i>1).join('\n');
 return 'https://wa.me/'+phone+'?text='+encodeURIComponent(message);
}
export function prepareOrder(rows,quantities,whatsapp){
 const q=quoteOrder(rows,[...quantities].map(([sku,qty])=>({sku,qty})));
 return {total:q.total,count:q.units,url:whatsappUrl(q,whatsapp)};
}
