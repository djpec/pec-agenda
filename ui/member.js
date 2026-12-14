import {today} from '../finance/model.mjs';
const $=id=>document.getElementById(id);
const client=ArtistAuth.client,account=ArtistAuth.accountId;
const form=$('entry'),fields=form.elements,month=$('month'),status=$('status');
const names={show:'Show',quote:'Orçamento',contract:'Contrato'};
const currency=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const displayDate=day=>day.split('-').reverse().join('/');
let records=[],published=new Set(),revision=0;
const publicURL=new URL('../datas/artista.html',import.meta.url);
publicURL.searchParams.set('artista',account);$('publicLink').href=publicURL.href;
fields.day.value=today();month.value=today().slice(0,7);
fields.kind.onchange=()=>{
 const doc=fields.kind.value!=='show';
 $('issuerLabel').hidden=$('amountLabel').hidden=!doc;
 fields.amount.required=fields.issuer.required=doc;
 $('titleLabel').firstChild.textContent=doc?'Contratante':'Nome do evento';
 $('detailLabel').textContent=doc?'Serviço, condições e forma de pagamento':'Local ou observações privadas';
 fields.details.required=doc;
};
function node(tag,value){const el=document.createElement(tag);el.textContent=value;return el}
function printDoc(row){
 const sheet=$('print');sheet.replaceChildren(node('h1',names[row.kind]),node('p','Emitente: '+row.issuer),node('p','Contratante: '+row.title),node('p','Data: '+displayDate(row.day)),node('p',row.details),node('h2',currency.format(row.amount)));
 if(row.kind==='contract')sheet.append(node('p','Assinatura do contratante: ____________________'),node('p','Assinatura do contratado: ____________________'));
 window.print();
}
async function refresh(){
 const turn=++revision;records=[];$('items').replaceChildren();$('story').disabled=true;
 if(!month.value)return;
 const start=month.value+'-01',end=new Date(start+'T12:00:00Z');end.setUTCMonth(end.getUTCMonth()+1);
 const range=q=>q.eq('user_id',account).gte('day',start).lt('day',end.toISOString().slice(0,10));
 const [items,dates]=await Promise.all([range(client.from('member_items').select('*')).order('day').order('created_at'),range(client.from('member_public_dates').select('id'))]);
 if(turn!==revision)return;
 if(items.error||dates.error){status.textContent='Não foi possível carregar os registros.';return}
 records=items.data;published=new Set(dates.data.map(x=>x.id));status.textContent=records.length?'':'Nenhum registro neste mês.';
 for(const row of records){
  const el=document.createElement('article'),button=node('button','Abrir PDF');
  el.append(node('small',names[row.kind]+' · '+displayDate(row.day)),node('h3',row.title),node('p',row.details));
  if(row.kind==='show'){
   const visible=published.has(row.id);button.textContent=visible?'Retirar da agenda pública':'Publicar nome e data';
   button.onclick=async()=>{
    button.disabled=true;
    const query=client.from('member_public_dates');
    const {error}=await (visible?query.delete().eq('user_id',account).eq('id',row.id):query.insert({id:row.id,user_id:account,title:row.title,day:row.day}));
    if(error){status.textContent='Não foi possível alterar a publicação.';button.disabled=false;return}
    await refresh();
   };
  }else button.onclick=()=>printDoc(row);
  el.append(button);$('items').append(el);
 }
 $('story').disabled=!records.some(x=>x.kind==='show');
}
form.onsubmit=async event=>{
 event.preventDefault();const button=form.querySelector('button');button.disabled=true;
 try{const data=Object.fromEntries(new FormData(form));data.amount=Number(data.amount)||0;
 const {error}=await client.from('member_items').insert({...data,user_id:account});if(error)throw error;
 month.value=data.day.slice(0,7);form.reset();fields.day.value=data.day;fields.kind.onchange();await refresh();
 }catch{status.textContent='Não foi possível salvar o registro.'}finally{button.disabled=false}
};
$('story').onclick=()=>{
 const shows=records.filter(x=>x.kind==='show');if(!shows.length)return;
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#152f28';ctx.fillRect(0,0,1080,1920);ctx.fillStyle='#ffffff';ctx.font='bold 70px sans-serif';ctx.fillText('Agenda de shows',72,220);ctx.font='42px sans-serif';ctx.fillText(month.value.split('-').reverse().join('/'),72,296);
 const columns=shows.length>6?2:1,rows=Math.ceil(shows.length/columns),step=Math.min(150,1310/rows);
 shows.forEach((r,i)=>{const x=72+Math.floor(i/rows)*480,y=430+i%rows*step;ctx.fillStyle='#cce99f';ctx.font='bold '+Math.min(36,step*.37)+'px sans-serif';ctx.fillText(displayDate(r.day),x,y);ctx.fillStyle='white';ctx.font=Math.min(48,step*.45)+'px sans-serif';ctx.fillText(r.title,x,y+step*.48,columns===2?438:936)});
 const a=document.createElement('a');a.download='Agenda-'+month.value+'.png';a.href=canvas.toDataURL();a.click();
};
$('logout').onclick=async()=>{const {error}=await client.auth.signOut({scope:'local'});if(error)status.textContent='Não foi possível sair.';else location.replace('./login.html')};
month.onchange=refresh;refresh();
