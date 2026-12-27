export const SIZES=['S','M','L','XL','XXL'];
export const COLORS={'Gris':'#55575b','Bordó':'#79233e','Blanco':'#f4f2ed','Negro':'#17181b','Aero':'#416984','Rojo':'#c62b33'};
export const slugColor=c=>c.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const money=n=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:0}).format(n);
export function parseCart(items){
 if(!Array.isArray(items)||!items.length||items.length>150)throw Error('El carrito no es válido.');
 const quantities=new Map();
 for(const i of items){
  if(typeof i?.sku!=='string'||!/^REM-[0-9]+-[A-Z]+-(S|M|L|XL|XXL)$/.test(i.sku)||!Number.isInteger(i.qty)||i.qty<1||i.qty>500)throw Error('Revisá las cantidades del carrito.');
  const n=(quantities.get(i.sku)||0)+i.qty;if(n>500)throw Error('Cantidad inválida.');quantities.set(i.sku,n);
 }
 return quantities;
}
export function prepareOrder(rows,quantities,whatsapp){
 if(!/^\d{10,15}$/.test(whatsapp))throw Error('WhatsApp comercial no configurado.');
 const lines=[];let total=0,count=0;
 for(const [sku,qty] of quantities){
  const row=rows.find(r=>r.sku===sku);
  if(!row||!row.active||!row.has_image||row.quantity<qty)throw Error('Una variante ya no tiene disponibilidad suficiente. Actualizá el carrito.');
  total+=qty*row.price; count+=qty;
  lines.push(`• ${row.name} | ${row.color} | Talle ${row.size} | x${qty} — ${money(row.price*qty)}`);
 }
 const message=['¡Hola, NEXOR! Quiero consultar por este pedido:', '',...lines,'',`Total: ${money(total)} (${count} remeras)`,'¿Me confirmás disponibilidad y entrega?'].join('\n');
 return {total,count,url:'https://wa.me/'+whatsapp+'?text='+encodeURIComponent(message)};
}
