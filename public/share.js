/* Local PNG report; no stock data is sent to an external service. */
(()=>{
const share=document.querySelector('#shareReport'), dialog=document.querySelector('#shareDialog'), preview=document.querySelector('#sharePreview'), send=document.querySelector('#sendReport'), download=document.querySelector('#downloadReport'), status=document.querySelector('#shareStatus');
let file, url;
const n=v=>Number(v)||0, total=r=>n(r.onHand)+n(r.inTransit);
function report(tab){
 const s=state.summary||{}, all=state.rows||[], factory=products.map(product=>({product,...get(product,'FABRİKA')})), active=all.filter(r=>n(r.minStock)>0), bad=active.filter(r=>total(r)<n(r.minStock)).sort((a,b)=>(n(b.minStock)-total(b))-(n(a.minStock)-total(a)));
 let title, cards, sections=[];
 const bars=(title,rows)=>sections.push({title,rows,bar:true});
 if(tab==='factory'){
 const a=factory.reduce((v,r)=>v+n(r.onHand),0), b=factory.reduce((v,r)=>v+n(r.inTransit),0);
 title='Fabrika Stok Dashboardu';cards=[['Toplam koli',a+b],['Depodaki stok',a],['Yoldaki stok',b],['Stoklu ürün',factory.filter(r=>total(r)>0).length]];
 bars('Ürün bazında stok • Depo / Yolda / Toplam',factory.sort((a,b)=>total(b)-total(a)).map(r=>({label:r.product,value:total(r),detail:`${fmt(r.onHand)}  /  ${fmt(r.inTransit)}  /  ${fmt(total(r))}`})));
 }else if(tab==='critical'){
 title='Kritik Stok Dashboardu';cards=[['Kritik kalem',bad.length],['Güvenli kalem',active.length-bad.length],['Eksik koli',bad.reduce((v,r)=>v+n(r.minStock)-total(r),0)],['Minimum tanımlı',active.length]];
 bars('Depolara göre kritik kalem',warehouses.map(label=>({label,value:bad.filter(r=>r.warehouse===label).length})));
 bars('Minimum seviyenin altındaki ürünler',bad.map(r=>({label:r.product+' • '+r.warehouse,value:n(r.minStock)-total(r),detail:`${fmt(total(r))} / ${fmt(r.minStock)}  |  −${fmt(n(r.minStock)-total(r))}`,red:true})));
 }else{
 title='Genel Stok Dashboardu';cards=[['Genel toplam',n(s.grand)],['Depodaki stok',n(s.grand)-n(s.road)],['Yoldaki stok',n(s.road)],['Kritik kalem',n(s.critical)]];
 bars('Depolara göre stok',(s.totals||[]).map(r=>({label:r.name,value:r.value})));
 const list=selectedWarehouse?products.map(name=>({name,value:total(get(name,selectedWarehouse))})).sort((a,b)=>b.value-a.value):s.productTotals||[];
 bars('En yüksek stoklu ürünler • '+(selectedWarehouse||'Tüm depolar'),list.filter(r=>r.value>0).slice(0,8).map(r=>({label:r.name,value:r.value})));
 }
 const W=1200,H=320+sections.reduce((a,x)=>a+86+Math.max(1,x.rows.length)*64,0)+64, c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const txt=(str,x,y,size=27,color='#e9f5ff',weight=600,align='left',max)=>{g.font=`${weight} ${size}px Arial, sans-serif`;g.fillStyle=color;g.textAlign=align; if(max)g.fillText(String(str),x,y,max);else g.fillText(String(str),x,y)};
 rect(0,0,W,H,'#071e38');rect(0,0,W,12,'#26b9ec');txt('BUZDAĞI SU  /  STOK YÖNETİMİ',42,57,23,'#74d5ff',700);txt(title,42,112,44,'#fff',700);txt('Son kayıt: '+(s.updatedAt?new Date(s.updatedAt).toLocaleString('tr-TR'):'—'),42,153,23,'#b0cde0');
 cards.forEach(([label,value],i)=>{const x=42+i*283;rect(x,180,267,112,i===0?'#075b9a':'#103554');txt(label,x+15,213,23,'#cce8fa',600,'left',237);txt(fmt(value),x+15,268,42,'#fff',700,'left',237)});
 let y=320;
 sections.forEach(sec=>{rect(42,y,1116,70+Math.max(1,sec.rows.length)*64,'#10304e');txt(sec.title,62,y+43,29,'#fff',700,'left',1070);y+=70;const max=Math.max(1,...sec.rows.map(r=>n(r.value)));
 if(!sec.rows.length){txt('Gösterilecek kayıt yok',62,y+38,25,'#b0cde0');y+=64;}
 sec.rows.forEach(r=>{txt(r.label,62,y+27,26,'#e9f5ff',700,'left',650);txt(r.detail||fmt(r.value),1138,y+27,26,r.red?'#ffacb2':'#fff',700,'right',490);rect(62,y+38,1076,10,'#244963');rect(62,y+38,1076*Math.max(0,n(r.value))/max,10,r.red?'#fb7086':'#39bde9');y+=64;});y+=16;});
 txt('Buzdağı Su • Stok raporu • koli',42,H-25,21,'#9cbdd2');return c;
}
share.addEventListener('click',()=>{
 if(!state.summary || !state.summary.updatedAt && !state.rows.length){alert('Önce stok verilerinin yüklenmesini bekleyin.');return;}
 const tab=document.querySelector('.tab:not(.hide)')?.id;if(!['dash','factory','critical'].includes(tab)){alert('Paylaşmak için Dashboard, Fabrika Dashboard veya Kritik Stok sekmesini açın.');return;}
 share.disabled=true;try{report(tab).toBlob(blob=>{share.disabled=false;if(!blob){alert('Görsel oluşturulamadı.');return;}if(url)URL.revokeObjectURL(url);file=new File([blob],`Buzdagi-${tab}-${new Date().toISOString().slice(0,10)}.png`,{type:'image/png'});url=URL.createObjectURL(file);preview.src=url;download.href=url;download.download=file.name;let supported=false;try{supported=!!navigator.canShare?.({files:[file]})&&!!navigator.share}catch{}send.hidden=!supported;status.textContent=supported?'WhatsApp ile paylaş butonuna dokunun ve açılan menüden WhatsApp’ı seçin.':'Bu tarayıcı doğrudan dosya paylaşımını desteklemiyor. PNG’yi indirip WhatsApp’a ekleyebilirsiniz.';dialog.showModal();},'image/png');}catch(e){share.disabled=false;alert('Görsel oluşturulamadı: '+e.message);}
});
send.addEventListener('click',async()=>{try{await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError')status.textContent='Paylaşım açılamadı. PNG’yi indirip WhatsApp’a ekleyebilirsiniz.';}});
document.querySelector('#closeReport').onclick=()=>dialog.close();
})();
