export const STORY_WIDTH=1080,STORY_HEIGHT=1920;
const pad=n=>String(n).padStart(2,'0');
export const dayKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const storyTime=e=>{const type=e.timeType||e.time_type;if(type!=='time')return type==='allnight'?20*60:Infinity;const match=/^(\d{2}):(\d{2})/.exec(String(e.time||e.time_value||''));if(!match)return Infinity;const h=+match[1];return (h<12?h+24:h)*60+Number(match[2])};
export function storyEvents(events,date,mode){const start=new Date(date+'T12:00:00');if(Number.isNaN(+start))return [];if(mode==='week')start.setDate(start.getDate()-(start.getDay()+6)%7);if(mode==='month')start.setDate(1);const end=new Date(start);if(mode==='week')end.setDate(end.getDate()+6);if(mode==='month')end.setMonth(end.getMonth()+1,0);return events.filter(e=>!e.completed&&e.date>=dayKey(start)&&e.date<=dayKey(end)).map(e=>({...e})).sort((a,b)=>a.date.localeCompare(b.date)||storyTime(a)-storyTime(b))}
export function nextStyle(previous=-1,random=Math.random){const choices=MAGAZINE_STYLES.filter(i=>i!==previous);return choices[Math.floor(random()*choices.length)]}
// Each model has its own type, composition and geometric signature.
export const STORY_PALETTES={
 paper:{name:'Papel e vermelho',background:'#e8e2d5',accent:'#aa1826'},
 scarlet:{name:'Vermelho de palco',background:'#ae1127',accent:'#ffe5cc'},
 graphite:{name:'Grafite',background:'#171b1a',accent:'#c1c9ba'},
 midnight:{name:'Azul noturno',background:'#101b2e',accent:'#adc8ee'},
 forest:{name:'Verde profundo',background:'#102b24',accent:'#abcfbb'},
 wine:{name:'Vinho',background:'#2b1725',accent:'#e0b6c5'},
 charcoal:{name:'Preto e dourado',background:'#161616',accent:'#d5bb81'},
 sand:{name:'Areia clara',background:'#f5f3ed',accent:'#646e57'},
 ice:{name:'Gelo',background:'#edeef0',accent:'#606b83'}
};
const validColor=v=>/^#[0-9a-f]{6}$/i.test(v||'');
const luminance=hex=>{const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
export function storyColors(palette='graphite',background,highlight){const preset=STORY_PALETTES[palette]||STORY_PALETTES.graphite,bg=validColor(background)?background:preset.background,ink=luminance(bg)>.3?'#20251f':'#f7f7f2';let accent=validColor(highlight)?highlight:preset.accent;if(contrast(bg,accent)<3)accent=ink;return{bg,accent,ink,dark:luminance(bg)<=.3}}

function lines(ctx,text,width,max=3){const words=String(text||'').split(/\s+/),out=[];let line='';for(const word of words){const next=line?line+' '+word:word;if(ctx.measureText(next).width>width&&line){out.push(line);line=word}else line=next}if(line)out.push(line);const result=out.slice(0,max);if(out.length>max)result[max-1]+='…';return result}
export const STORY_STYLES=['Editorial','Órbita','Pôster','Colagem','Traço','Cartaz de show','Festival vertical','Capa de revista','Setlist de palco','Circuito rubro','Lambe-lambe','Lado B','Fotograma 35 mm','Marquise neon','Grid de largada','Retrato em sépia','Edição de moda','Galeria fotográfica','Coluna de autor','Cinema dourado','Retrato oval'];
export const MAGAZINE_STYLES=[7,15,16,17,18,19,20];
function text(ctx,value,x,y,width,size,color,max=2,weight=400,font='Manrope, sans-serif'){ctx.font=`${weight} ${size}px ${font}`;ctx.fillStyle=color;const result=lines(ctx,value,width,max);result.forEach((line,i)=>ctx.fillText(line,x,y+i*size*1.22,width));return result.length*size*1.22}
const posterType = {
 6: {family:'"Barlow Condensed", sans-serif', weight:700},
 7: {family:'"DM Serif Display", Georgia, serif', weight:400},
 8: {family:'"Courier Prime", monospace', weight:700},
 9: {family:'"Audiowide", sans-serif', weight:400},
 10: {family:'"Lacquer", sans-serif', weight:400},
 11: {family:'"Monoton", sans-serif', weight:400},
 12: {family:'"Courier Prime", monospace', weight:700},
 13: {family:'"Monoton", sans-serif', weight:400},
 14: {family:'"Audiowide", sans-serif', weight:400}
};
export function loadPosterFont(style) {
 const face=posterType[style>=15?7:style];
 if(style===8)return Promise.all([document.fonts.load('400 94px "Permanent Marker"'),document.fonts.load('700 42px "Courier Prime"')]).then(results=>results.flat());
 if(face)return document.fonts.load(`${face.weight} 48px ${face.family}`);
}
// Frame the photo inside the area reserved by each poster, in Story pixels.
function drawFramedPhoto(c, photo, format, top=0, height=STORY_HEIGHT, focusY=.5) {
 const ratios={original:photo.width/photo.height, square:1, circle:1, landscape:16/9, portrait:4/5};
 const ratio=ratios[format]||STORY_WIDTH/height;
 const w=Math.min(STORY_WIDTH,height*ratio), h=w/ratio;
 const x=(STORY_WIDTH-w)/2, y=top+(height-h)/2;
 const scale=Math.max(w/photo.width,h/photo.height);
 c.save();
 c.beginPath();
 if(format==='circle')c.arc(x+w/2,y+h/2,w/2,0,2*Math.PI);
 else c.rect(x,y,w,h);
 c.clip();
 c.drawImage(photo,x+(w-photo.width*scale)/2,y+(h-photo.height*scale)*focusY,photo.width*scale,photo.height*scale);
 c.restore();
}
function photoLineup(c,{style,events,mode,date,title,artist,photo,photoOpacity,photoFormat,logo,accent}) {
 const {family,weight}=posterType[style>=15?7:style];
 const white='#fff9ec', black='#101014';
 const festival=style===6, editorial=style===7||style>=15;
 const circuit=style===9, paper=style===10, record=style===11;
 const film=style===12, marquee=style===13, race=style===14;
 const color=contrast(accent,black)>5?accent:festival?'#e4ff48':editorial?'#fae6b2':'#ffad8f';
 const heading=title.trim()||('AGENDA '+({week:'SEMANAL',day:'DO DIA',month:'MENSAL'}[mode]));
 const month=new Date(date+'T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
 const columns=events.length>6?2:1;
 const rows=Math.max(1,Math.ceil(events.length/columns));
 c.save();
 if(photo){
  c.save();c.globalAlpha=photoOpacity/100;
  c.filter=style===19?'sepia(.35) saturate(1.35) contrast(1.1)':style===15?'grayscale(.8) sepia(.48) contrast(1.1)':style===16?'saturate(.7) contrast(1.05)':festival||race?'saturate(1.25)':'grayscale(1) contrast(1.15)';
  if(style===18&&columns===1){
   c.translate(205,0);
   if(photoFormat==='cover'){c.translate(-108,-380);c.scale(1.2,1.2)}
  }
  if(style===20&&photoFormat==='cover')c.translate(0,-Math.min(230,rows*35));
  drawFramedPhoto(c,photo,photoFormat);c.restore();
 }
 c.fillStyle=film?'#71411b49':marquee?'#260a5378':race?'#09112455':festival?'#08092345':paper?'#66594030':record?'#3e1a7570':editorial?'#12101540':'#a408287a';c.fillRect(0,0,1080,1920);
 c.save();
 let listX,listY,listWidth,step;
 if(style===18){
  // The narrow column becomes a full-width spread for longer lineups.
  listX=65;listWidth=columns===1?429:950;
  step=Math.min(179,1020/rows);listY=columns===1?548:1640-step*rows;
  c.fillStyle='#eee5d7f5';
  if(columns===1)c.fillRect(0,0,548,1920);
  else c.fillRect(0,listY-43,1080,step*rows+62);
  c.fillStyle=columns===1?black:white;
  c.save();
  if(columns===2){c.shadowColor=black;c.shadowBlur=10}
  c.font='400 119px "DM Serif Display"';
  const split=heading.indexOf(' ');
  c.fillText(split<0?heading:heading.slice(0,split),65,253,435);
  if(split>=0){
   c.font='italic 400 102px "DM Serif Display"';
   c.fillText(heading.slice(split+1),65,361,435);
  }
  c.restore();
  text(c,month.toUpperCase(),65,438,431,25,columns===1?black:white,1,800);
 }else if(style===19){
  listX=71;listWidth=938;step=Math.min(139,915/rows);listY=1640-rows*step;
  const vignette=c.createLinearGradient(0,0,0,1920);
  vignette.addColorStop(0,'#180d09e6');vignette.addColorStop(.26,'#180d091a');
  vignette.addColorStop((listY-160)/1920,'#180d0944');vignette.addColorStop(listY/1920,'#180d09ed');
  c.fillStyle=vignette;c.fillRect(0,0,1080,1920);
  c.save();c.translate(76,160);c.rotate(-.065);
  c.font='italic 400 155px "DM Serif Display"';c.fillStyle=white;
  c.fillText(heading,0,155,920);c.restore();
  c.textAlign='right';text(c,month.toUpperCase(),1002,listY-43,900,26,white,1,700);
  c.textAlign='left';
 }else if(style===20){
  listX=95;listWidth=890;step=Math.min(121,825/rows);listY=1650-rows*step;
  // The oval is a window through the ink, so opacity and photo framing still apply.
  const radius=(listY-330)/2;
  c.fillStyle='#101a32ed';c.beginPath();c.rect(0,0,1080,1920);
  c.ellipse(540,270+radius,374,radius,0,0,Math.PI*2);c.fill('evenodd');
  c.beginPath();c.ellipse(540,270+radius,390,radius+16,0,0,Math.PI*2);
  c.strokeStyle=color;c.lineWidth=2;c.stroke();
  c.textAlign='center';c.fillStyle=white;c.font='400 122px "DM Serif Display"';
  c.fillText(heading,540,221,930);
  c.save();c.translate(76,270+radius);c.rotate(-Math.PI/2);
  text(c,month.toUpperCase(),0,0,2*radius,26,color,1,700);c.restore();
  c.textAlign='left';
 }else if(style>=15){
  const fashion=style===16, gallery=style===17;
  listX=gallery?112:76;listWidth=1080-listX*2;
  step=Math.min(gallery?148:130,940/rows);
  listY=fashion?218:1640-rows*step;
  const shade=c.createLinearGradient(0,fashion?0:listY-310,0,fashion?listY+rows*step+240:1680);
  shade.addColorStop(0,fashion?'#101016db':'#110e0c00');
  shade.addColorStop(fashion?.78:.3,'#151014d9');
  shade.addColorStop(1,fashion?'#10101600':'#100e11ec');
  c.fillStyle=shade;c.fillRect(0,fashion?0:listY-310,1080,fashion?listY+rows*step+240:2230-listY);
  c.fillStyle=white;c.shadowColor=black;c.shadowBlur=8;
  if(fashion){
   c.textAlign='right';text(c,month.toUpperCase(),1000,158,920,29,white,1,600);
   c.font='italic 400 127px "DM Serif Display"';c.fillText(heading,1000,1620,945);
  }else if(gallery){
   c.strokeStyle='#fff8e5bf';c.lineWidth=3;c.strokeRect(45,85,990,1740);
   c.textAlign='center';text(c,month.toUpperCase(),540,192,840,26,white,1,600);
   c.font='400 92px "DM Serif Display"';c.fillText(heading,540,304,835);
  }else{
   c.font='italic 400 126px "DM Serif Display"';c.fillText(heading,70,242,944);
   text(c,month.toUpperCase(),76,311,900,30,color,1,700);
  }
  c.shadowBlur=0;
 }else if(film){
  // The photo runs edge to edge inside a sprocketed film gate.
  for(const x of [0,1020]){
   c.fillStyle='#14100e';c.fillRect(x,0,60,1920);c.fillStyle='#dfb476';
   for(let y=26;y<1920;y+=83)c.fillRect(x+15,y,30,43);
  }
  listX=102;listWidth=876;step=Math.min(138,920/rows);listY=1570-step*rows;
  c.fillStyle='#17110ee8';c.fillRect(60,listY-160,960,step*rows+252);
  c.fillStyle='#ffce83';c.font='700 76px "Courier Prime"';c.fillText(heading,102,listY-55,876);
  text(c,month.toUpperCase(),102,1628,876,28,'#ffce83',1,weight,family);
 }else if(marquee){
  listX=111;listWidth=858;step=Math.min(130,850/rows);listY=504;
  const bottom=listY+step*rows+42;
  c.fillStyle='#180e2af0';c.fillRect(58,170,964,bottom-170);
  c.strokeStyle='#ee71e4';c.lineWidth=6;c.strokeRect(61,173,958,bottom-176);
  c.fillStyle='#fff3bc';
  for(let x=92;x<=990;x+=38){for(const y of [201,bottom-25]){c.beginPath();c.arc(x,y,6,0,2*Math.PI);c.fill()}}
  c.textAlign='center';c.fillStyle='#ffbae9';c.font='400 90px Monoton';
  c.shadowColor='#ed3199';c.shadowBlur=15;c.fillText(heading.toUpperCase(),540,349,856);c.shadowBlur=0;
  text(c,month.toUpperCase(),540,425,820,27,white,1,700);
 }else if(race){
  listX=68;listWidth=944;step=Math.min(145,915/rows);listY=1660-rows*step;
  c.save();c.translate(-40,175);c.rotate(-.09);c.fillStyle='#edff51';c.fillRect(0,0,1220,149);
  c.font='400 92px Audiowide';c.fillStyle='#121722';c.fillText(heading.toUpperCase(),96,105,960);
  for(let i=0;i<43;i++){c.fillStyle=i%2?'#111':'#eee';c.fillRect(i*30,149,30,24);c.fillStyle=i%2?'#eee':'#111';c.fillRect(i*30,173,30,24)}
  c.restore();
  const fade=c.createLinearGradient(0,listY-220,0,listY);
  fade.addColorStop(0,'#080d1400');fade.addColorStop(1,'#080d14ed');c.fillStyle=fade;c.fillRect(0,listY-220,1080,2140-listY);
  text(c,month.toUpperCase(),listX,listY-34,900,33,white,1,weight,family);
 }else if(circuit){
  listX=85;listWidth=906;step=Math.min(135,865/rows);listY=328;
  const edge=listY+rows*step+38;
  c.fillStyle=(contrast(accent,white)>4?accent:'#97031c')+'ed';c.beginPath();c.moveTo(0,0);c.lineTo(1080,0);c.lineTo(1080,edge-95);
  c.lineTo(966,edge);c.lineTo(120,edge);c.lineTo(0,edge+110);c.closePath();c.fill();
  c.strokeStyle='#27030a';c.lineWidth=9;c.stroke();
  c.save();c.translate(74,220);c.transform(1,0,-.14,1,0,0);
  c.font='400 91px Audiowide';c.fillStyle=white;c.fillText(heading.toUpperCase(),0,0,930);c.restore();
  text(c,month.toUpperCase(),84,275,900,28,white,1,700);
 }else if(paper){
  listX=75;listWidth=930;step=Math.min(119,820/rows);listY=390;
  const edge=listY+rows*step+30;
  c.fillStyle='#e9dfc9f5';c.beginPath();c.moveTo(0,0);c.lineTo(1080,0);
  for(let x=1080;x>=0;x-=6)c.lineTo(x,edge+Math.sin(x*.014)*29+Math.sin(x*.76)*7);
  c.closePath();c.fill();c.fillStyle='#2a211021';
  for(let i=0;i<8000;i++)c.fillRect(i*757%1081,(i*i+137*i)%Math.floor(edge),2,3);
  c.save();c.translate(540,235);c.rotate(-.035);c.textAlign='center';c.font='400 114px Lacquer';
  c.fillStyle='#191512';c.fillText(heading.toUpperCase(),0,0,980);c.restore();
  c.textAlign='center';text(c,month.toUpperCase(),540,317,870,27,'#782c21',1,800);
  c.textAlign='left';
 }else if(record){
  listX=78;listWidth=924;step=Math.min(128,780/rows);listY=1670-step*rows;
  c.fillStyle='#121021df';c.beginPath();c.arc(820,290,510,0,Math.PI*2);c.fill();
  c.strokeStyle='#eee2ff42';c.lineWidth=2;
  for(let r=180;r<510;r+=13){c.beginPath();c.arc(820,290,r,0,Math.PI*2);c.stroke()}
  c.fillStyle=contrast(accent,black)>5?accent:'#dc91c0';c.beginPath();c.arc(820,290,139,0,Math.PI*2);c.fill();
  c.fillStyle=black;c.beginPath();c.arc(820,290,12,0,Math.PI*2);c.fill();
  const shade=c.createLinearGradient(0,listY-310,0,listY);
  shade.addColorStop(0,'#14112700');shade.addColorStop(1,'#141127f5');c.fillStyle=shade;
  c.fillRect(0,listY-310,1080,2230-listY);
  c.font='400 85px Monoton';c.fillStyle=white;c.fillText(heading.toUpperCase(),70,listY-115,940);
  text(c,month.toUpperCase(),78,listY-56,900,26,'#f3bddd',1,700);
 }else if(festival){
  // A fluorescent spine reads from the foot of the poster toward the top.
  c.fillStyle=color;c.fillRect(36,110,192,1510);
  c.save();c.translate(191,1580);c.rotate(-Math.PI/2);
  c.font='700 204px "Barlow Condensed"';c.fillStyle=black;c.fillText(heading,0,0,1430);c.restore();
  listX=258;listWidth=775;step=Math.min(156,1280/rows);listY=1580-step*rows;
  c.fillStyle=black;c.fillRect(listX,listY-66,listWidth,58);
  text(c,month.toUpperCase(),listX+18,listY-26,listWidth-36,33,color,1,weight,family);
 }else if(editorial){
  // Masthead above a full-page portrait; centered program in the lower third.
  c.textAlign='center';c.fillStyle=white;c.shadowColor='#111';c.shadowBlur=9;
  c.font='400 132px "DM Serif Display"';c.fillText(heading,540,250,970);
  text(c,month.toUpperCase(),540,308,850,28,white,1,600);
  c.shadowBlur=0;
  listWidth=938;listX=71;step=Math.min(155,1000/rows);listY=1650-step*rows;
  const shade=c.createLinearGradient(0,listY-270,0,listY+45);
  shade.addColorStop(0,'#10101400');shade.addColorStop(1,'#101014e8');
  c.fillStyle=shade;c.fillRect(0,listY-270,1080,1920-listY+270);
 }else{
  // A tilted, torn setlist is taped onto the photograph.
  c.translate(542,990);c.rotate(-.064);c.translate(-460,-480);
  listX=53;listWidth=810;step=Math.min(126,910/rows);listY=280;
  const bottom=listY+step*rows+40;
  c.fillStyle='#151318ee';c.beginPath();c.moveTo(0,0);c.lineTo(920,0);c.lineTo(920,bottom);
  for(let x=920;x>=0;x-=10)c.lineTo(x,bottom+Math.sin(x*1.32)*8);
  c.closePath();c.fill();
  c.fillStyle='#efca8cdd';c.fillRect(345,-24,224,52);
  c.font='400 94px "Permanent Marker"';c.fillStyle=white;c.fillText(heading,50,145,820);
  text(c,month.toUpperCase(),55,214,800,28,color,1,weight,family);
 }
 const gap=22, width=(listWidth-gap*(columns-1))/columns;
 events.forEach((e,i)=>{
  const dt=new Date(e.date+'T12:00:00');
  const day=dt.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
  const type=e.timeType||e.time_type;
  const sub=mode!=='day'?dt.toLocaleDateString('pt-BR',{weekday:'short'}).toUpperCase():type==='time'?String(e.time||e.time_value||'').slice(0,5):type==='allnight'?'NOITE TODA':'A CONFIRMAR';
  c.save();c.translate(listX+Math.floor(i/rows)*(width+gap),listY+i%rows*step);
  c.scale(1,Math.min(1,step/(circuit?135:festival?151:editorial?150:122)));
  if(style===18){
   c.fillStyle='#39342c66';c.fillRect(0,0,width,2);
   text(c,day+'   '+sub,0,41,width,27,contrast(accent,'#eee5d7')>4?accent:'#812f25',1,800);
   c.fillStyle=black;c.font='400 44px "DM Serif Display"';c.fillText(e.title||'Show',0,94,width);
   if(e.place)text(c,e.place,0,132,width,24,black,1,500);
  }else if(style===19){
   c.fillStyle='#fff9ec70';c.fillRect(0,0,width,2);
   const stub=columns===1?185:118;
   c.font='italic 400 63px "DM Serif Display"';c.fillStyle=white;
   c.fillText(e.title||'Show',0,74,width-stub);
   if(e.place)text(c,e.place,0,117,width-stub,26,color,1,600);
   c.textAlign='right';text(c,day,width,71,stub-12,48,color,1,weight,family);
   text(c,sub,width,114,stub-12,23,white,1,700);
  }else if(style===20){
   c.fillStyle=color;c.beginPath();c.arc(11,49,7,0,Math.PI*2);c.fill();
   c.fillRect(10,0,2,150);
   const stub=columns===1?209:150;
   text(c,day,37,62,stub-44,42,white,1,weight,family);
   text(c,sub,37,102,stub-44,21,color,1,600);
   c.font='400 46px "DM Serif Display"';c.fillStyle=white;c.fillText(e.title||'Show',stub,62,width-stub);
   if(e.place)text(c,e.place,stub,105,width-stub,25,color,1,500);
  }else if(style===15){
   const stub=columns===2?112:170;
   text(c,day,0,60,stub-10,44,color,1,weight,family);
   text(c,sub,0,94,stub-10,22,white,1,600);
   c.fillStyle=white;c.font='400 47px "DM Serif Display"';c.fillText(e.title||'Show',stub,58,width-stub);
   if(e.place)text(c,e.place,stub,98,width-stub,26,white,1);
  }else if(style===16){
   c.fillStyle=color;c.fillRect(width*.74,0,width*.26,2);
   text(c,day+'   '+sub,width,36,width,25,color,1,600);
   c.font='italic 400 48px "DM Serif Display"';c.fillStyle=white;c.fillText(e.title||'Show',width,89,width);
   if(e.place)text(c,e.place,width,123,width,24,white,1);
  }else if(style===17){
   c.fillStyle=color;c.fillRect(width/2-14,2,28,3);
   text(c,day+'  /  '+sub,width/2,39,width,24,color,1,700);
   c.font='400 44px "DM Serif Display"';c.fillStyle=white;c.fillText(e.title||'Show',width/2,91,width);
   if(e.place)text(c,e.place,width/2,127,width,24,white,1);
  }else  if(film){
   c.fillStyle='#ffce83';c.font='700 33px "Courier Prime"';c.fillText(day+' / '+sub,0,30,width);
   c.fillStyle=white;c.font='700 43px "Courier Prime"';c.fillText(e.title||'Show',0,77,width);
   if(e.place)text(c,e.place,0,111,width,24,white,1,500);
  }else if(marquee){
   text(c,day+'   '+sub,width/2,27,width,25,'#83f2ed',1,700);
   c.fillStyle=white;c.font='800 46px Manrope';c.fillText(e.title||'Show',width/2,78,width);
   if(e.place)text(c,e.place,width/2,110,width,24,'#f5cde7',1,500);
  }else if(race){
   const stub=columns===2?119:168;
   c.fillStyle=contrast(accent,black)>5?accent:'#edff51';c.beginPath();c.moveTo(10,4);c.lineTo(stub,4);
   c.lineTo(stub-12,95);c.lineTo(0,95);c.closePath();c.fill();
   text(c,day,16,45,stub-31,30,black,1,weight,family);text(c,sub,15,78,stub-32,20,black,1,700);
   c.fillStyle=white;c.font='400 40px Audiowide';c.fillText(e.title||'Show',stub+10,51,width-stub-13);
   if(e.place)text(c,e.place,stub+10,89,width-stub-13,24,white,1,500);
  }else  if(circuit){
   c.fillStyle='#fff8ee';c.font='400 42px Audiowide';c.fillText((e.title||'Show').toUpperCase(),0,51,width*.72);
   c.textAlign='right';c.fillText(day,width,51,width*.25);c.textAlign='left';
   text(c,[sub,e.place].filter(Boolean).join('   /   '),0,101,width,24,'#fff8ee',1,600);
   c.fillStyle='#2d0012';c.fillRect(0,128,width,3);
  }else if(paper){
   c.fillStyle=contrast(accent,'#e9dfc9')>4?accent:'#721d1d';c.font='400 36px Lacquer';c.fillText(day,0,46,112);
   text(c,sub,0,81,112,18,black,1,700);
   c.fillStyle=black;c.font='400 43px Lacquer';c.fillText(e.title||'Show',132,49,width-142);
   if(e.place)text(c,e.place,132,87,width-142,24,black,1,500);
  }else if(record){
   c.strokeStyle='#de9fc781';c.beginPath();c.moveTo(0,2);c.lineTo(width,2);c.stroke();
   text(c,day+'   '+sub,0,37,width,24,'#f3bddd',1,700);
   c.font='800 42px Manrope';c.fillStyle=white;c.fillText(e.title||'Show',0,85,width);
   if(e.place)text(c,e.place,0,115,width,23,white,1);
  }else  if(festival){
   c.fillStyle='#101014ec';c.fillRect(0,0,width,146);
   c.fillStyle=color;c.fillRect(0,0,9,146);
   text(c,day+'   '+sub,23,32,width-43,26,color,1,weight,family);
   text(c,e.title||'Show',23,86,width-43,columns===2?40:54,white,1,weight,family);
   if(e.place)text(c,e.place,23,123,width-43,26,white,1,500);
  }else if(editorial){
   c.fillStyle=color;c.fillRect(width*.36,4,width*.28,2);
   text(c,day+'  ·  '+sub,width/2,40,width-16,24,color,1,600);
   text(c,e.title||'Show',width/2,95,width-12,columns===2?42:55,white,1,weight,family);
   if(e.place)text(c,e.place,width/2,131,width-16,26,white,1,500);
  }else{
   const stub=columns===2?95:147;
   c.strokeStyle='#aaa4';c.beginPath();c.moveTo(0,0);c.lineTo(width,0);c.stroke();
   c.font='400 36px "Permanent Marker"';c.fillStyle=color;c.fillText(day,0,50,stub-10);
   text(c,sub,0,83,stub-10,18,white,1,weight,family);
   const h=text(c,e.title||'Show',stub,43,width-stub,29,white,2,weight,family);
   if(e.place)text(c,e.place,stub,43+h,width-stub,22,color,1,500);
  }
  c.restore();
 });
 c.restore();
 c.shadowColor='#080808';c.shadowBlur=7;
 if(style===18&&columns===1)c.translate(580,0);
 if(logo&&artist.toLowerCase()==='pec')c.drawImage(logo,72,1730,170,64);
 else text(c,artist,72,1780,style===18&&columns===1?360:880,48,white,1,weight,family);
 c.restore();
}
function concertPoster(c,{style,events,mode,date,title,artist,photo,photoOpacity,photoFormat,logo,bg,ink,accent}) {
 const left=72, width=936;
 const {family,weight}=posterType[style]||{family:'Manrope, sans-serif',weight:800};
 const columns=events.length>6?2:1, perColumn=Math.ceil(events.length/columns);
 const gutter=36, columnWidth=(width-gutter*(columns-1))/columns;
 const start=390, rowHeight=Math.min(118,990/Math.max(perColumn,1));
 const photoTop=Math.max(830,start+rowHeight*perColumn+42);
 c.save();
 if(photo){
  const height=1920-photoTop;
  c.save();c.beginPath();c.rect(0,photoTop,1080,height);c.clip();
  c.globalAlpha=Math.max(0,Math.min(100,photoOpacity))/100;
  c.filter=style===6?'saturate(1.12)':'grayscale(1) contrast(1.24)';
  drawFramedPhoto(c,photo,photoFormat,photoTop,height,.38);
  c.restore();
 }
 // A torn edge joins the printed lineup to the photographic panel.
 c.fillStyle=bg;c.beginPath();c.moveTo(0,photoTop-2);
 for(let x=0;x<=1080;x+=8)c.lineTo(x,photoTop+9+5*Math.sin(x*1.7)+4*Math.cos(x*.13));
 c.lineTo(1080,photoTop-2);c.closePath();c.fill();
 c.fillStyle=ink;c.globalAlpha=.075;
 for(let i=0;i<5200;i++)c.fillRect((i*613)%1081,(i*179+i*i)%1921,2+(i%3),2);
 c.globalAlpha=1;
 c.save();
 c.fillStyle=accent;c.fillRect(left,156,90,8);
 text(c,artist.toUpperCase(),left+110,169,510,29,ink,1,weight,family);
 c.textAlign='right';text(c,new Date(date+'T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}).toUpperCase(),1008,169,390,26,ink,1,weight,family);
 c.textAlign='left';
 const heading=title.trim()||('AGENDA '+({week:'SEMANAL',day:'DO DIA',month:'MENSAL'}[mode]));
 c.font=style===5?'italic 900 106px Manrope,sans-serif':`${weight} ${style===8?90:106}px ${family}`;c.fillStyle=ink;
 const headline=lines(c,heading,width,2);
 if(title.trim()&&headline.length>1){text(c,heading,left,244,width,56,ink,2,weight,family)}else c.fillText(heading,left,298,width);
 c.fillStyle=ink;c.fillRect(left,337,width,5);
 events.forEach((e,i)=>{
  const x=left+Math.floor(i/perColumn)*(columnWidth+gutter), y=start+(i%perColumn)*rowHeight;
  const dt=new Date(e.date+'T12:00:00');
  const day=dt.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
  const sub=mode==='day'?(e.timeType||e.time_type)==='time'?String(e.time||e.time_value||'').slice(0,5):(e.timeType||e.time_type)==='allnight'?'NOITE TODA':'A CONFIRMAR':dt.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','').toUpperCase();
  c.save();c.translate(x,y);
  const stub=columns===2?118:176, room=columnWidth-stub;
  const size=columns===2?29:38;
  c.font=`${weight} ${size}px ${family}`;
  const needed=32+lines(c,e.title||'Show',room,2).length*size*1.22+(e.place?20:0);
  c.scale(1,Math.min(1,rowHeight/Math.max(75,needed)));
  text(c,day,0,28,stub-12,columns===2?31:42,accent,1,weight,family);
  text(c,sub,0,58,stub-10,21,ink,1,weight,family);
  const h=text(c,e.title||'Show',stub,26,room,size,ink,2,weight,family);
  if(e.place)text(c,e.place,stub,26+h,room,23,ink,1,weight,family);
  c.restore();
 });
 c.restore();
 c.shadowColor='rgba(0,0,0,.85)';c.shadowBlur=7;c.shadowOffsetY=2;
 if(logo&&artist.toLowerCase()==='pec')c.drawImage(logo,left,1730,170,64);
 else text(c,artist,left,1775,400,38,'#ffffff',1,weight,family);
 c.restore();
}
export function drawStory(canvas,{mode,date,events,style=0,palette='graphite',background=null,highlight=null,artist='pec',title='',photo=null,photoOpacity=35,photoFormat='cover',logo=null,page=0,pages=1}){
 canvas.width=STORY_WIDTH;canvas.height=STORY_HEIGHT;const c=canvas.getContext('2d');const {bg,accent,ink,dark}=storyColors(palette,background,highlight);
 c.fillStyle=bg;c.fillRect(0,0,1080,1920);
 if(style>=6){photoLineup(c,{style,events,mode,date,title,artist,photo,photoOpacity,photoFormat,logo,accent});return canvas}
 if(style===5){concertPoster(c,{style,events,mode,date,title,artist,photo,photoOpacity,photoFormat,logo,bg,ink,accent});return canvas}
 if(photo){c.globalAlpha=Math.max(0,Math.min(100,Number.isFinite(Number(photoOpacity))?Number(photoOpacity):35))/100;drawFramedPhoto(c,photo,photoFormat);c.globalAlpha=1;const veil=c.createLinearGradient(0,0,0,1920);veil.addColorStop(0,bg+'26');veil.addColorStop(.5,bg+'0d');veil.addColorStop(1,bg+'4d');c.fillStyle=veil;c.fillRect(0,0,1080,1920)}
 const left=96,right=984,width=888;
 const serif='Georgia, "Times New Roman", serif',mono='"Courier New", monospace';
 const headingFont=style===0?serif:style===4?mono:'Manrope, sans-serif';
 const eventFont=style===0?serif:'Manrope, sans-serif';
 // Different shapes live in the header margins and keep the list unobstructed.
 c.strokeStyle=accent;c.fillStyle=accent;c.lineWidth=3;c.lineCap='round';
 if(style===0){c.beginPath();c.arc(925,220,52,0,Math.PI*2);c.stroke();c.beginPath();c.arc(897,220,52,0,Math.PI*2);c.stroke();c.fillRect(left,223,94,3)}
 if(style===1){for(let i=0;i<3;i++){c.globalAlpha=.6-i*.14;c.beginPath();c.arc(540,244,44+i*20,Math.PI,Math.PI*2);c.stroke()}c.globalAlpha=1;c.beginPath();c.arc(540,244,6,0,Math.PI*2);c.fill()}
 if(style===2){c.save();c.translate(145,225);c.rotate(-.2);c.fillRect(-48,-48,96,96);c.globalAlpha=.35;c.strokeRect(-20,-20,96,96);c.restore()}
 if(style===3){c.save();c.translate(900,215);c.rotate(.25);c.globalAlpha=.18;c.fillRect(-110,-26,220,52);c.restore();for(let i=0;i<5;i++){c.beginPath();c.moveTo(left+i*22,242);c.lineTo(left+34+i*22,200);c.stroke()}}
 if(style===4){c.beginPath();c.moveTo(left,225);c.bezierCurveTo(135,170,165,280,205,225);c.bezierCurveTo(245,170,275,280,315,225);c.stroke();c.strokeRect(923,190,44,44);c.fillRect(944,211,44,44)}
 c.globalAlpha=1;
 const headerX=style===1?540:style===2?right:left;
 c.textAlign=style===1?'center':style===2?'right':'left';
 const first=style===2?'AGENDA':'Agenda',second=mode==='week'?(style===2?'SEMANAL':'semanal.'):mode==='month'?(style===2?'MENSAL':'mensal.'):(style===2?'DO DIA':'do dia.');
 const customTitle=String(title||'').trim();
 if(customTitle){
  // Fit the editable heading inside the existing header, keeping every model's layout.
  let headingSize=style===4?96:112;
  c.font=`${style===2?800:style===0?400:600} ${headingSize}px ${headingFont}`;
  while(headingSize>32&&lines(c,customTitle,width,90).length>2){
   headingSize-=2;c.font=`${style===2?800:style===0?400:600} ${headingSize}px ${headingFont}`;
  }
  text(c,customTitle,headerX,style===3?365:390,width,headingSize,ink,2,style===2?800:style===0?400:600,headingFont);
 }else{
  text(c,first,headerX,style===3?365:390,width,style===4?96:112,ink,1,style===2?800:300,headingFont);
  text(c,second,headerX,style===3?495:510,width,style===4?96:112,ink,1,style===2?800:style===0?400:600,headingFont);
 }
 c.textAlign='left';c.fillStyle=accent;
 if(style===0){c.fillRect(left,566,150,2);c.beginPath();c.arc(left+166,567,4,0,Math.PI*2);c.fill()}
 if(style===1){c.beginPath();c.moveTo(516,560);c.lineTo(540,574);c.lineTo(564,560);c.stroke()}
 if(style===2)c.fillRect(right-180,565,180,9);
 if(style===3){c.save();c.translate(left,558);c.rotate(-.025);c.globalAlpha=.22;c.fillRect(0,0,320,22);c.restore()}
 if(style===4){for(let i=0;i<4;i++)c.fillRect(left+i*34,565,20,3)}
 c.globalAlpha=1;
 const columns=events.length>6?2:1;
 const columnWidth=(width-(columns-1)*28)/columns;
 const perColumn=Math.ceil(events.length/columns)||1;
 const dateSpace=columns===2?120:204;
 const size=columns===2?32:events.length>4?34:42;
 const textWidth=columnWidth-dateSpace;
 function rowHeight(e){
  c.font=`${style===0?400:600} ${size}px ${eventFont}`;
  const h=lines(c,e.title||'Show',textWidth,2).length*size*1.22;
  c.font='400 26px Manrope, sans-serif';
  const placeHeight=e.place?lines(c,e.place,textWidth,mode==='day'||events.length>4?1:2).length*26*1.22:0;
  return Math.max(100,(mode==='day'?42:4)+h+(placeHeight?8+placeHeight:0))+(events.length>4?20:32);
 }
 const groups=Array.from({length:columns},(_,i)=>events.slice(i*perColumn,(i+1)*perColumn));
 const tallest=Math.max(...groups.map(group=>40+group.reduce((sum,e)=>sum+rowHeight(e),0)));
 const scale=Math.min(1,1080/tallest);
 for(const [column,group] of groups.entries()){
  c.save();
  c.translate(left+column*(columnWidth+28)+(columnWidth-columnWidth*scale)/2,620);
  c.scale(scale,scale);c.translate(-left,-620);
  let cursor=660;
  group.forEach(e=>{const y=cursor,dt=new Date(e.date+'T12:00:00');c.fillStyle=ink;c.globalAlpha=.14;if(style===3)c.fillRect(left,y-22,3,94);else c.fillRect(left,y-40,columnWidth,1);c.globalAlpha=1;
 const rightDate=style===2,dateX=rightDate?left+textWidth+12:left,titleX=rightDate?left:left+dateSpace;
 const day=dt.toLocaleDateString('pt-BR',{day:'2-digit'});
 const label=dt.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')+' / '+dt.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','');
 if(style===1){
  const centerX=dateX+(columns===2?51:60),centerY=y+5;
  c.strokeStyle=accent;c.globalAlpha=.32;c.beginPath();c.arc(centerX,centerY,columns===2?42:50,0,Math.PI*2);c.stroke();c.globalAlpha=1;
  c.save();c.textAlign='center';c.font='300 52px Manrope, sans-serif';c.fillStyle=ink;
  const metrics=c.measureText(day),baseline=centerY+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
  c.fillText(day,centerX,baseline,84);
  text(c,label.toUpperCase(),centerX,y+78,columns===2?102:120,18,accent,1,500);c.restore();
 }else{
  text(c,day,dateX,y+20,columns===2?96:150,64,ink,1,style===2?700:300,style===4?mono:'Manrope, sans-serif');
  text(c,label.toUpperCase(),dateX,y+68,columns===2?102:156,18,accent,1,500);
 }
 let titleY=y+4;
 if(mode==='day'){const type=e.timeType||e.time_type;const hour=type==='allnight'?'NOITE TODA':type==='time'?String(e.time||e.time_value||'').slice(0,5)||'A CONFIRMAR':'A CONFIRMAR';text(c,hour,titleX,y,textWidth,23,accent,1,600);titleY+=38}
 const h=text(c,e.title||'Show',titleX,titleY,textWidth,size,ink,2,style===0?400:600,eventFont);
 const placeHeight=e.place?text(c,e.place,titleX,titleY+h+8,textWidth,26,accent,mode==='day'||events.length>4?1:2,400):0;
 cursor+=Math.max(100,(titleY-y)+h+(placeHeight?8+placeHeight:0))+(events.length>4?20:32);
 });
 c.restore();
 }
 c.fillStyle=ink;c.globalAlpha=.18;c.fillRect(left,1740,width,1);c.globalAlpha=1;
 const brandX=style===1?462:style===2?828:left;
 if(logo&&artist.toLowerCase()==='pec'){c.save();if(!dark)c.filter='brightness(0)';c.drawImage(logo,brandX,1784,156,61);c.restore()}else{c.textAlign=style===1?'center':style===2?'right':'left';text(c,artist||'Minha agenda',style===1?540:style===2?right:left,1827,700,38,ink,1,600);c.textAlign='left'}
 if(pages>1)text(c,`${page+1} / ${pages}`,style===2?left:805,1820,179,19,accent,1,500);else{c.strokeStyle=accent;c.lineWidth=2;const x=style===2?left:940;if(style===0||style===1){c.beginPath();c.arc(x,1814,17,0,Math.PI*2);c.stroke()}else if(style===3)c.strokeRect(x-17,1797,34,34);else{c.beginPath();c.moveTo(x-18,1827);c.lineTo(x+9,1800);c.stroke()}}return canvas
}
