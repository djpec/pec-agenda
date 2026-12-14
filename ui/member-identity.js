const logoPattern=/^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
const memberLogo=()=>logoPattern.test(window.PM?.preferences.logo || '')?PM.preferences.logo:null;

export function prepareMember(){
 const stylesheet=document.createElement('link');
 stylesheet.rel='stylesheet';stylesheet.href='./ui/member-document.css';document.head.append(stylesheet);
 document.title=document.title.replace(/pec Manager|DJ pec|\| pec/gi,'Agenda do Artista');
 for(const link of document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]'))link.href='./marketing/brand-icon.svg';
 document.querySelector('link[rel="manifest"]')?.remove();
 for(const field of document.querySelectorAll('[id^="provider"],#signatureCity,#originCity')){
  if(field.matches('input,textarea'))field.value=field.defaultValue='';
 }
 const paper=document.querySelector('#paper');
 const party=document.querySelector('#outProviderParty');
 if(party)party.parentNode.replaceChildren('CONTRATADO: ',party,', doravante denominado CONTRATADO.');
 for(const mark of document.querySelectorAll('.contract-logo,.doc .brand,.doc .footer-mark,.doc .print-footer-brand strong')){
  mark.replaceChildren();mark.dataset.artistLogo='';mark.dataset.fallback=paper?'Contrato':'Proposta';
 }
 for(const el of document.querySelectorAll('.sidebar h1,.editor h1,.footer span,#paper .signature span')){
  if(!el.children.length)el.textContent=el.textContent.replace(/(?:DJ )?\bpec\b\s*•?\s*/ig,'').replace(/•\s*$/,'').trim();
 }
 const badge=document.querySelector('.brand-mark .logo,.sidebar .logo');if(badge)badge.remove();
}

export function installMemberBrand(menu){
 const control=document.createElement('section');
 control.innerHTML='<label class="ws-field">Vincular minha logo<input type="file" accept="image/png,image/jpeg,image/webp"></label><button type="button" class="ws-button is-secondary">Remover logo</button><p role="status"></p>';
 menu.prepend(control);
 const appearance=document.querySelector('#pmAppearance');
 appearance.setAttribute('aria-label','Personalizar aparência e vincular logo');
 appearance.title='Personalizar aparência e vincular logo';
 const file=control.querySelector('input'),remove=control.querySelector('button'),status=control.querySelector('p');
 for(const mark of document.querySelectorAll('.ws-monogram,.ws-wordmark')){
  mark.querySelector('img')?.remove();
  const badge=document.createElement('span');badge.dataset.artistLogo='';badge.dataset.fallback='Agenda';mark.prepend(badge);
  mark.setAttribute('aria-label','Agenda do Artista · Início');
 }
 function render(){
  const src=memberLogo();
  for(const mark of document.querySelectorAll('[data-artist-logo]')){
   if(!src){mark.textContent=mark.dataset.fallback;continue}
   if(mark.firstElementChild?.getAttribute('src')===src)continue;
   const image=new Image();image.src=src;image.alt='Logo do artista';mark.replaceChildren(image);
  }
  remove.hidden=!src;
 }
 async function save(logo){
  file.disabled=remove.disabled=true;
  try{await PM.setPreferences({logo});render()}finally{file.disabled=remove.disabled=false}
 }
 file.onchange=async()=>{
  const selected=file.files[0];file.value='';if(!selected)return;
  if(!['image/png','image/jpeg','image/webp'].includes(selected.type)||selected.size>8*1024*1024){status.textContent='Escolha um PNG, JPG ou WebP de até 8 MB.';return}
  const url=URL.createObjectURL(selected);
  try{const img=new Image();img.src=url;await img.decode();
   const scale=Math.min(1,320/Math.max(img.width,img.height)),canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
   await save(canvas.toDataURL('image/png'));status.textContent='Logo aplicada.';
  }catch{status.textContent='Não foi possível abrir a imagem.'}finally{URL.revokeObjectURL(url)}
 };
 remove.onclick=async()=>{await save(null);status.textContent='Logo removida.'};
 addEventListener('pm:branding',render);render();
}
