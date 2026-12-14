
const THEME_TEXT = {
  casamento:{
    label:"Casamento",
    title:"Uma experiência musical pensada para o seu casamento."
  },
  xv:{
    label:"Festa de XV",
    title:"Uma noite com personalidade, energia e presença."
  },
  geral:{
    label:"Eventos em Geral",
    title:"Uma entrega musical profissional para o seu evento."
  }
};

const DEFAULT = {
  theme:"casamento",
  palette:"terracota",
  pageSize:"a4",
  orientation:"portrait",
  pdfScale:120,
  client:"Juliana",
  issueDate:"2026-09-10",
  eventDate:"2026-09-19",
  venue:"Espaço Marias",
  city:"Foz do Iguaçu - PR",
  time:"A definir",
  duration:"7 horas",
  musicStyle:"Open Format",
  intro:"Uma proposta personalizada para transformar o evento em uma experiência musical elegante, dinâmica e alinhada ao perfil dos convidados.",
  heroImage:"",
  scope:[
    {
      title:"Warm-up + Performance",
      description:"Som ambiente e warm-up na recepção, seguido da apresentação principal do DJ pec.",
      duration:"7 horas totais",
      time:"5h de abertura + 2h de performance",
      value:"R$ 2.000,00"
    }
  ],
  investmentMode:"single",
  total:"R$ 2.000,00",
  totalDesc:"Valor referente somente ao serviço principal descrito no escopo acima.",
  showExtras:true,
  extras:[
    {
      title:"Jatos de CO₂",
      description:"Efeito criogênico de palco com disparos sincronizados nos momentos de maior energia.",
      value:"A partir de R$ 2.800,00",
      ratio:"4/3",
      fit:"cover",
      position:"center",
      image:""
    },
    {
      title:"Bazuca de CO₂",
      description:"Equipamento portátil para interação com o público durante a apresentação.",
      value:"R$ 700,00",
      ratio:"4/3",
      fit:"cover",
      position:"center",
      image:""
    }
  ],
  deposit:"50% na assinatura do contrato para garantia da data.",
  balance:"50% até 1 dia antes do evento.",
  payment:"Pix ou transferência bancária.",
  notes:"A data será considerada reservada após a confirmação do sinal e assinatura do contrato. Deslocamento, hospedagem ou estrutura adicional poderão ser informados separadamente quando aplicável.",
  rider:"01 mesa firme e plana para os equipamentos do DJ.\nPontos de energia aterrados próximos à cabine ou palco.\nSistema de som adequado ao espaço e ao número de convidados.\nAlimentação e hidratação durante o período do evento.",
  phone:"(45) 9 9108-7615",
  email:"contato@djpec.com",
  site:"djpec.com",
  instagram:"@djpec_"
};

if(window.ArtistAuth?.storage)Object.assign(DEFAULT,{
 theme:'geral',client:'',issueDate:new Date().toLocaleDateString('en-CA'),eventDate:'',venue:'',city:'',duration:'',
 phone:'',email:'',site:'',instagram:'',total:'',scope:[],extras:[],deposit:'',balance:'',rider:''
});
let data = load();

function clone(v){return JSON.parse(JSON.stringify(v))}

function normalizeScope(item){
  return {
    title:item.title || "",
    description:item.description || "",
    duration:item.duration || "",
    time:item.time || "",
    value:item.value || ""
  };
}

function normalizeExtra(extra){
  return {
    title: extra.title || "",
    description: extra.description || "",
    value: extra.value || "",
    ratio: extra.ratio || "4/3",
    fit: extra.fit || "cover",
    position: extra.position || "center",
    image: extra.image || ""
  };
}
function load(){
  const raw = (window.ArtistAuth?.storage || localStorage).getItem("pecProposalFluidV3");
  if(!raw) return clone(DEFAULT);
  try{
    const x = JSON.parse(raw);
    return {
      ...clone(DEFAULT),
      ...x,
      palette: x.palette || "terracota",
      pageSize: x.pageSize || "a4",
      orientation: x.orientation || "portrait",
      pdfScale: Number(x.pdfScale || 120),
      heroImage: "",
      investmentMode: x.investmentMode || "single",
      scope: Array.isArray(x.scope) ? x.scope.map(normalizeScope) : clone(DEFAULT.scope),
      extras: Array.isArray(x.extras) ? x.extras.map(e => normalizeExtra({...e, image:""})) : clone(DEFAULT.extras)
    };
  }catch{
    return clone(DEFAULT);
  }
}
function save(){
  const c = clone(data);
  c.heroImage = "";
  c.extras = c.extras.map(e => ({...normalizeExtra(e), image:""}));
  (window.ArtistAuth?.storage || localStorage).setItem("pecProposalFluidV3", JSON.stringify(c));
}
function esc(v){
  return String(v ?? "")
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}
function dateBR(v){
  if(!v) return "—";
  const p = v.split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : v;
}
function fillFixed(){
  document.querySelectorAll("[data-fixed]").forEach(el => el.value = data[el.dataset.fixed] ?? "");
  document.getElementById("showExtras").checked = !!data.showExtras;
}
function renderBindings(){
  document.querySelectorAll("[data-bind]").forEach(el => {
    let v = data[el.dataset.bind] || "—";
    if(el.dataset.bind === "issueDate" || el.dataset.bind === "eventDate") v = dateBR(v);
    el.textContent = v;
  });

  document.querySelectorAll("[data-link]").forEach(el => {
    const k = el.dataset.link;
    const v = data[k] || "—";
    let href = "";

    if(k === "email" && v !== "—") href = `mailto:${v}`;
    if(k === "site" && v !== "—") href = /^https?:\/\//i.test(v) ? v : `https://${v}`;
    if(k === "instagram" && v !== "—"){
      const u = v.replace(/^@/,"").replace(/\/$/,"");
      href = `https://www.instagram.com/${u}/`;
    }

    el.innerHTML = "";
    if(!href){
      el.textContent = v;
      return;
    }

    const a = document.createElement("a");
    a.className = "contact-link";
    a.textContent = v;
    a.href = href;
    if(k !== "email"){
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    el.appendChild(a);
  });
}
function renderTheme(){
  const t = THEME_TEXT[data.theme] || THEME_TEXT.casamento;
  document.body.dataset.theme = data.theme;
  document.body.dataset.palette = data.palette || "terracota";
  document.getElementById("themeLabel").textContent = t.label;
  document.getElementById("themeTitle").textContent = t.title;
  const bg = document.getElementById("heroBg");
  bg.style.backgroundImage = data.heroImage ? `url("${data.heroImage}")` : "none";
}
function renderScopeEditor(){
  const c = document.getElementById("scopeEditor");
  c.innerHTML = data.scope.map((s,i) => `
    <div class="editor-item">
      <div class="editor-item-head">
        <strong>Item ${String(i+1).padStart(2,"0")}</strong>
        <button class="remove" onclick="removeScope(${i})">Remover</button>
      </div>
      <div class="fields" style="padding:0;">
        <label>Título <input data-kind="scope" data-index="${i}" data-prop="title" value="${esc(s.title)}"></label>
        <label>Descrição <textarea data-kind="scope" data-index="${i}" data-prop="description">${esc(s.description)}</textarea></label>
        <div class="two">
          <label>Duração <input data-kind="scope" data-index="${i}" data-prop="duration" value="${esc(s.duration)}"></label>
          <label>Horário <input data-kind="scope" data-index="${i}" data-prop="time" value="${esc(s.time)}"></label>
        </div>
        <label class="scope-value-editor ${data.investmentMode === "perItem" ? "" : "hidden-ui"}">
          Valor deste item
          <input data-kind="scope" data-index="${i}" data-prop="value" value="${esc(s.value || "")}">
        </label>
      </div>
    </div>
  `).join("");
}
function renderScope(){
  const c = document.getElementById("scopePreview");
  c.classList.toggle("single", data.scope.length === 1);
  c.innerHTML = data.scope.map((s,i) => `
    <div class="scope-item">
      <span class="scope-num">${String(i+1).padStart(2,"0")}</span>
      <h3>${esc(s.title || "Serviço")}</h3>
      <p>${esc(s.description || "—")}</p>
      <div class="scope-meta">
        <span>${esc(s.duration || "—")}</span><span>•</span><span>${esc(s.time || "—")}</span>
      </div>
      ${data.investmentMode === "perItem" ? `
        <div class="scope-price">
          <span class="scope-price-label">Investimento</span>
          <span class="scope-price-value">${esc(s.value || "—")}</span>
        </div>
      ` : ""}
    </div>
  `).join("");
}
function renderExtrasEditor(){
  const c = document.getElementById("extrasEditor");
  c.innerHTML = data.extras.map((e,i) => `
    <div class="editor-item">
      <div class="editor-item-head">
        <strong>Serviço ${String(i+1).padStart(2,"0")}</strong>
        <button class="remove" onclick="removeExtra(${i})">Remover</button>
      </div>
      <div class="fields" style="padding:0;">
        <label>Título <input data-kind="extra" data-index="${i}" data-prop="title" value="${esc(e.title)}"></label>
        <label>Descrição <textarea data-kind="extra" data-index="${i}" data-prop="description">${esc(e.description)}</textarea></label>
        <label>Valor / condição <input data-kind="extra" data-index="${i}" data-prop="value" value="${esc(e.value)}"></label>
        <div class="two">
          <label>
            Proporção da imagem
            <select data-kind="extra" data-index="${i}" data-prop="ratio">
              <option value="16/9" ${e.ratio==="16/9" ? "selected" : ""}>Panorâmica 16:9</option>
              <option value="4/3" ${e.ratio==="4/3" ? "selected" : ""}>Horizontal 4:3</option>
              <option value="1/1" ${e.ratio==="1/1" ? "selected" : ""}>Quadrada 1:1</option>
              <option value="3/4" ${e.ratio==="3/4" ? "selected" : ""}>Retrato 3:4</option>
            </select>
          </label>
          <label>
            Ajuste da imagem
            <select data-kind="extra" data-index="${i}" data-prop="fit">
              <option value="cover" ${e.fit==="cover" ? "selected" : ""}>Preencher</option>
              <option value="contain" ${e.fit==="contain" ? "selected" : ""}>Encaixar</option>
            </select>
          </label>
        </div>
        <div class="two">
          <label>
            Posição da imagem
            <select data-kind="extra" data-index="${i}" data-prop="position">
              <option value="top" ${e.position==="top" ? "selected" : ""}>Topo</option>
              <option value="center" ${e.position==="center" ? "selected" : ""}>Centro</option>
              <option value="bottom" ${e.position==="bottom" ? "selected" : ""}>Base</option>
            </select>
          </label>
          <label>Imagem <input type="file" accept="image/*" data-extra-image="${i}"></label>
        </div>
      </div>
    </div>
  `).join("");
}
function highlightCurrency(text){
  const safe = esc(text || "—");
  return safe.replace(/(R\$\s?[\d\.\,]+)/g, "<strong>$1</strong>");
}

function parseMoneyBR(value){
  const text = String(value || "").trim();
  const match = text.match(/R\$\s*([\d\.\,]+)/i) || text.match(/([\d\.\,]+)/);
  if(!match) return null;

  let num = match[1];

  if(num.includes(",")){
    num = num.replace(/\./g, "").replace(",", ".");
  }else{
    const parts = num.split(".");
    if(parts.length > 2){
      num = parts.join("");
    }else if(parts.length === 2 && parts[1].length === 3){
      num = parts.join("");
    }
  }

  const parsed = Number(num);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatMoneyBR(value){
  if(!Number.isFinite(value)) return "";
  return value.toLocaleString("pt-BR", {
    style:"currency",
    currency:"BRL",
    minimumFractionDigits:2,
    maximumFractionDigits:2
  });
}

function getBaseInvestmentValue(){
  if(data.investmentMode === "perItem"){
    const values = data.scope
      .map(item => parseMoneyBR(item.value))
      .filter(v => Number.isFinite(v));

    if(!values.length) return null;
    return values.reduce((sum, value) => sum + value, 0);
  }

  return parseMoneyBR(data.total);
}

function formatOptionalValue(value){
  const text = String(value || "").trim();
  if(!text) return "—";

  const exactMoney = text.match(/^\s*R\$\s*[\d\.\,]+\s*$/i);

  if(exactMoney){
    return `+ ${esc(text)}`;
  }

  return highlightCurrency(text);
}

function renderExtras(){
  const sec = document.getElementById("extrasSection");
  sec.style.display = (data.showExtras && data.extras.length) ? "block" : "none";
  const c = document.getElementById("extrasPreview");
  const baseValue = getBaseInvestmentValue();

  c.innerHTML = data.extras.map((raw) => {
    const e = normalizeExtra(raw);
    const ratio = e.ratio || "4/3";
    const fitClass = e.fit === "contain" ? "fit-contain" : "fit-cover";
    const positionClass = `position-${e.position || "center"}`;

    const extraValue = parseMoneyBR(e.value);
    const canCalculateTotal =
      Number.isFinite(baseValue) &&
      Number.isFinite(extraValue) &&
      !/a partir|sob consulta|consultar|desde/i.test(String(e.value || ""));

    const totalWithOptional = "";

    return `
      <div class="extra ${e.image ? "" : "no-image"}">
        ${e.image ? `
          <div class="extra-media ${fitClass} ${positionClass}" style="--media-ratio:${ratio};">
            <img src="${e.image}" alt="${esc(e.title || "Serviço")}">
          </div>` : ""}
        <div class="extra-copy">
          <div class="optional-badge">Opcional · não incluso</div>
          <div class="extra-kicker">Se desejar acrescentar</div>
          <h3>${esc(e.title || "Serviço")}</h3>
          <p>${esc(e.description || "—")}</p>

          <div class="extra-value">
            <span class="extra-value-label">Valor adicional</span>
            <div class="extra-value-main">${formatOptionalValue(e.value)}</div>
            ${totalWithOptional}
          </div>
        </div>
      </div>
    `;
  }).join("");
}


const PAGE_FORMATS = {
  a5:     {label:"A5", width:148,   height:210},
  a4:     {label:"A4", width:210,   height:297},
  letter: {label:"Carta", width:215.9, height:279.4},
  legal:  {label:"Legal", width:215.9, height:355.6},
  a3:     {label:"A3", width:297,   height:420},
  long:   {label:"A4 alongado", width:210, height:420}
};

function getPageDimensions(){
  const base = PAGE_FORMATS[data.pageSize] || PAGE_FORMATS.a4;
  const landscape = data.orientation === "landscape";

  return landscape
    ? {width:base.height, height:base.width, label:base.label}
    : {width:base.width, height:base.height, label:base.label};
}

function ensureDynamicPageStyle(){
  let style = document.getElementById("dynamicPageStyle");

  if(!style){
    style = document.createElement("style");
    style.id = "dynamicPageStyle";
    document.head.appendChild(style);
  }

  const page = getPageDimensions();

  style.textContent = `
    @page {
      size: ${page.width}mm ${page.height}mm;
      margin: 10mm 11mm 19mm;
    }
  `;
}

function renderPageFormat(){
  const page = getPageDimensions();

  document.documentElement.style.setProperty("--sheet-width", `${page.width}mm`);
  document.documentElement.style.setProperty("--sheet-min-height", `${page.height}mm`);

  /*
    Só tratamos como estreita quando a largura útil é realmente pequena.
    Carta/A4 continuam com o layout normal.
  */
  document.body.dataset.paperNarrow = page.width < 185 ? "true" : "false";

  ensureDynamicPageStyle();
}

function pxPerMmForPrint(){
  const probe = document.createElement("div");
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.style.width = "100mm";
  probe.style.height = "1px";
  document.body.appendChild(probe);
  const px = probe.getBoundingClientRect().width / 100;
  probe.remove();
  return px;
}

function resetFinalFooterGap(){
  const footer = document.getElementById("finalFooter");
  if(footer){
    footer.style.removeProperty("--print-footer-gap");
  }
}

function pinFooterToLastPrintedPage(){
  resetFinalFooterGap();

  const doc = document.getElementById("doc");
  const footer = document.getElementById("finalFooter");

  if(!doc || !footer) return;

  const page = getPageDimensions();
  const mm = pxPerMmForPrint();

  /* Margens do @page: 10mm superior + 13mm inferior. */
  const printableHeight = (page.height - 23) * mm;

  if(printableHeight <= 0) return;

  const docRect = doc.getBoundingClientRect();
  const footerRect = footer.getBoundingClientRect();

  const docTop = docRect.top + window.scrollY;
  const footerTop = (footerRect.top + window.scrollY) - docTop;
  const footerHeight = footerRect.height;

  /*
    Descobre em qual folha o rodapé começa e quanto espaço resta.
    Se couber nessa folha, usamos só o espaço necessário para encostar
    o rodapé no final. Se não couber, ele vai para a próxima e é
    posicionado na base dela.
  */
  const remainder = ((footerTop % printableHeight) + printableHeight) % printableHeight;
  const breathing = 4 * mm;

  let gap;

  if(remainder + footerHeight + breathing <= printableHeight){
    gap = printableHeight - remainder - footerHeight;
  }else{
    gap = (printableHeight - remainder) + printableHeight - footerHeight;
  }

  gap = Math.max(16, gap);
  footer.style.setProperty("--print-footer-gap", `${gap}px`);
}


function renderPdfScale(){
  document.body.removeAttribute("data-pdf-text-size");

  const scale = Math.max(90, Math.min(150, Number(data.pdfScale || 120)));
  data.pdfScale = scale;

  const value = document.getElementById("pdfScaleValue");
  const range = document.getElementById("pdfScaleRange");

  if(value) value.textContent = `${scale}%`;
  if(range && Number(range.value) !== scale) range.value = scale;

  let style = document.getElementById("dynamicPdfTextScale");

  if(!style){
    style = document.createElement("style");
    style.id = "dynamicPdfTextScale";
    document.head.appendChild(style);
  }

  const f = scale / 100;
  const px = (base) => `${(base * f).toFixed(2)}px`;

  style.textContent = `
    @media print {
      body .hero p{
        font-size:${px(12.6)} !important;
        line-height:1.58 !important;
      }

      body .event-card strong{
        font-size:${px(12)} !important;
        line-height:1.48 !important;
      }

      body .section-intro{
        font-size:${px(10.8)} !important;
        line-height:1.50 !important;
      }

      body .scope-item p{
        font-size:${px(11.8)} !important;
        line-height:1.58 !important;
      }

      body .scope-meta{
        font-size:${px(9.8)} !important;
        line-height:1.45 !important;
      }

      body .investment .desc{
        font-size:${px(11.2)} !important;
        line-height:1.48 !important;
      }

      body .extra p{
        font-size:${px(11.2)} !important;
        line-height:1.56 !important;
      }

      body .extra-value{
        font-size:${px(11.7)} !important;
        line-height:1.50 !important;
      }

      body .extra-value strong{
        font-size:${px(13.8)} !important;
      }

      body .info-box p,
      body .info-box li{
        font-size:${px(10.8)} !important;
        line-height:1.52 !important;
      }

      body .notes{
        font-size:${px(10.6)} !important;
        line-height:1.52 !important;
      }

      body .print-footer{
        font-size:${px(8.3)} !important;
      }
    }
  `;
}

function changePdfScale(delta){
  const current = Number(data.pdfScale || 120);
  const next = Math.max(90, Math.min(150, current + delta));
  data.pdfScale = next;

  const range = document.getElementById("pdfScaleRange");
  if(range) range.value = next;

  renderPdfScale();
  save();
}

function renderInvestmentMode(){
  const single = data.investmentMode !== "perItem";

  const singleSection = document.getElementById("singleInvestmentSection");
  const singleEditor = document.getElementById("singleInvestmentEditor");
  const note = document.getElementById("perItemInvestmentNote");

  if(singleSection) singleSection.classList.toggle("hidden-ui", !single);
  if(singleEditor) singleEditor.classList.toggle("hidden-ui", !single);
  if(note) note.classList.toggle("hidden-ui", single);

  document.querySelectorAll(".scope-value-editor").forEach(el=>{
    el.classList.toggle("hidden-ui", single);
  });
}

function renderRider(){
  const ul = document.getElementById("riderPreview");
  ul.innerHTML = "";
  String(data.rider || "")
    .split("\n")
    .map(x => x.trim())
    .filter(Boolean)
    .forEach(x => {
      const li = document.createElement("li");
      li.textContent = x;
      ul.appendChild(li);
    });
}
function autoDensity(){
  let score = 0;
  score += data.scope.length * 2;
  score += data.extras.length * 2;
  score += String(data.notes || "").length > 180 ? 2 : 0;
  score += String(data.rider || "").split("\n").filter(Boolean).length > 4 ? 2 : 0;
  score += data.scope.reduce((a,s) => a + String(s.description || "").length, 0) > 350 ? 2 : 0;

  const doc = document.getElementById("doc");
  doc.dataset.density = score >= 10 ? "compact" : "normal";
}
function renderAll(){
  renderTheme();
  renderBindings();
  renderScope();
  renderExtras();
  renderRider();
  renderInvestmentMode();
  renderPdfScale();
  renderPageFormat();
  autoDensity();
  save();
}
function addScope(){
  data.scope.push({
    title:`Novo serviço ${data.scope.length + 1}`,
    description:"Descreva o que foi combinado.",
    duration:"A definir",
    time:"A definir",
    value:"R$ 0,00"
  });
  renderScopeEditor();
  renderAll();
}
function removeScope(i){
  if(!confirm(`Remover o item ${i+1}?`)) return;
  data.scope.splice(i,1);
  renderScopeEditor();
  renderAll();
}
function addExtra(){
  data.extras.push({
    title:`Novo serviço ${data.extras.length + 1}`,
    description:"Descreva o serviço adicional.",
    value:"R$ 0,00",
    ratio:"4/3",
    fit:"cover",
    position:"center",
    image:""
  });
  renderExtrasEditor();
  renderAll();
}
function removeExtra(i){
  if(!confirm(`Remover o serviço ${i+1}?`)) return;
  data.extras.splice(i,1);
  renderExtrasEditor();
  renderAll();
}
function xmlEsc(v){
  return String(v ?? "")
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&apos;");
}
function exportXML(){
  const keys = ["theme","palette","pageSize","orientation","pdfScale","investmentMode","client","issueDate","eventDate","venue","city","time","duration","musicStyle","intro","total","totalDesc","deposit","balance","payment","notes","rider","phone","email","site","instagram"];
  const fixed = keys.map(k => `  <${k}>${xmlEsc(data[k])}</${k}>`).join("\n");
  const scope = data.scope.map(s => `
    <item>
      <title>${xmlEsc(s.title)}</title>
      <description>${xmlEsc(s.description)}</description>
      <duration>${xmlEsc(s.duration)}</duration>
      <time>${xmlEsc(s.time)}</time>
      <value>${xmlEsc(s.value || "")}</value>
    </item>`).join("");
  const extras = data.extras.map(e => `
    <extra>
      <title>${xmlEsc(e.title)}</title>
      <description>${xmlEsc(e.description)}</description>
      <value>${xmlEsc(e.value)}</value>
      <ratio>${xmlEsc(e.ratio || "4/3")}</ratio>
      <fit>${xmlEsc(e.fit || "cover")}</fit>
      <position>${xmlEsc(e.position || "center")}</position>
    </extra>`).join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<proposal>
${fixed}
  <showExtras>${data.showExtras}</showExtras>
  <scope>${scope}
  </scope>
  <extras>${extras}
  </extras>
</proposal>`;

  const blob = new Blob([xml], {type:"application/xml;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = PM.documentFilename("quote",data.client,data.eventDate)+".xml";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
function text(el,tag){return el.querySelector(tag)?.textContent || ""}
function importXML(file){
  const r = new FileReader();
  r.onload = () => {
    try{
      const xml = new DOMParser().parseFromString(r.result,"application/xml");
      if(xml.querySelector("parsererror")) throw new Error();
      const root = xml.documentElement;
      const n = clone(DEFAULT);
      const keys = ["theme","palette","pageSize","orientation","pdfScale","investmentMode","client","issueDate","eventDate","venue","city","time","duration","musicStyle","intro","total","totalDesc","deposit","balance","payment","notes","rider","phone","email","site","instagram"];
      keys.forEach(k => {
        const el = root.querySelector(`:scope > ${k}`);
        if(el) n[k] = el.textContent;
      });
      const show = root.querySelector(":scope > showExtras");
      if(show) n.showExtras = show.textContent === "true";

      const items = [...root.querySelectorAll(":scope > scope > item")];
      if(items.length){
        n.scope = items.map(s => ({
          title:text(s,"title"),
          description:text(s,"description"),
          duration:text(s,"duration"),
          time:text(s,"time"),
          value:text(s,"value")
        }));
      }

      const ex = [...root.querySelectorAll(":scope > extras > extra")];
      if(ex.length){
        n.extras = ex.map(e => normalizeExtra({
          title:text(e,"title"),
          description:text(e,"description"),
          value:text(e,"value"),
          ratio:text(e,"ratio") || "4/3",
          fit:text(e,"fit") || "cover",
          position:text(e,"position") || "center",
          image:""
        }));
      }

      if(!n.palette) n.palette = "terracota";

      data = n;
      fillFixed();
      renderScopeEditor();
      renderExtrasEditor();
      renderAll();
      alert("Dados importados.");
    }catch{
      alert("Não foi possível importar o XML.");
    }
  };
  r.readAsText(file,"UTF-8");
}
function resetData(){
  if(!confirm("Restaurar os dados de exemplo?")) return;
  data = clone(DEFAULT);
  fillFixed();
  renderScopeEditor();
  renderExtrasEditor();
  renderAll();
}

document.addEventListener("input", e => {
  const f = e.target.closest("[data-fixed]");
  if(f){
    data[f.dataset.fixed] = f.value;

    if(f.dataset.fixed === "investmentMode"){
      renderScopeEditor();
    }

    renderAll();
    return;
  }
  const d = e.target.closest("[data-kind]");
  if(!d) return;
  const i = Number(d.dataset.index);
  const p = d.dataset.prop;
  if(d.dataset.kind === "scope" && data.scope[i]) data.scope[i][p] = d.value;
  if(d.dataset.kind === "extra" && data.extras[i]) data.extras[i][p] = d.value;
  renderAll();
});

document.addEventListener("change", e => {
  if(e.target.id === "showExtras"){
    data.showExtras = e.target.checked;
    renderAll();
    return;
  }
  if(e.target.id === "heroImageInput"){
    const f = e.target.files?.[0];
    if(!f) return;
    const r = new FileReader();
    r.onload = () => {
      data.heroImage = r.result;
      renderAll();
    };
    r.readAsDataURL(f);
    return;
  }
  const idx = e.target.dataset.extraImage;
  if(idx !== undefined){
    const f = e.target.files?.[0];
    const i = Number(idx);
    if(!f || !data.extras[i]) return;
    const r = new FileReader();
    r.onload = () => {
      data.extras[i].image = r.result;
      renderExtras();
      autoDensity();
      save();
    };
    r.readAsDataURL(f);
  }
});

document.getElementById("xmlInput").addEventListener("change", e => {
  const f = e.target.files?.[0];
  if(f) importXML(f);
  e.target.value = "";
});

fillFixed();
renderScopeEditor();
renderExtrasEditor();
renderAll();


(function(){
  function prepareDynamicPrint(){
    renderPageFormat();
  }

  window.addEventListener("beforeprint", prepareDynamicPrint);

  const nativePrint = window.print;
  window.print = function(){
    renderPageFormat();
    setTimeout(() => nativePrint.call(window), 80);
  };
})();
