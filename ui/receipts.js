import {$, formatDate, icon} from './core.js';
const member=document.documentElement.dataset.accountRole==='member';
await import('./shell.js?v=29');
const escapeText=document.createElement('span');
function esc(value){escapeText.textContent=String(value??'');return escapeText.innerHTML}

import {cents, today, uid, validDate} from '../finance/model.mjs';
import {openStore} from '../finance/store.js';

const currentDate = today();
const money = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
const displayDate = value => validDate(value) ? formatDate(value, {day: '2-digit', month: '2-digit', year: 'numeric'}) : '—';
const methods = ['Pix', 'Transferência bancária', 'Dinheiro', 'Cartão', 'Boleto', 'Outro'];
const main = $('#workspace');
main.innerHTML = `
  <section class="ws-heading"><div><h1>Recibos</h1><p>Emita comprovantes de pagamento para seus clientes.</p></div></section>
  <div class="receipt-layout">
    <section class="ws-panel">
      <div class="ws-panel-heading"><h2>Novo recibo</h2><button type="button" class="ws-button is-secondary" id="newReceipt">Limpar para novo recibo</button></div>
      <form id="receiptForm" class="receipt-form">
        <label class="receipt-wide">Lançamento do Financeiro
          <select name="source"><option value="">Preencher manualmente</option></select>
        </label>
        <p class="receipt-help receipt-wide" id="receiptSourceStatus" role="status">Buscando receitas profissionais recebidas…</p>
        <label class="receipt-wide">Cliente ou razão social <input name="payer" required maxlength="150"></label>
        <label>CPF ou CNPJ do cliente <input name="payerDocument" maxlength="18"></label>
        <label>Valor recebido (R$) <input name="amount" required inputmode="decimal" maxlength="14" placeholder="0,00"></label>
        <label>Data de emissão <input name="issuedOn" type="date" required min="2000-01-01" max="2199-12-31" value="${currentDate}"></label>
        <label>Data prevista do pagamento <input name="paidOn" type="date" required min="2000-01-01" max="2199-12-31" value="${currentDate}"></label>
        <label>Forma de pagamento <select name="method" required><option value="">Selecione</option>${methods.map(method => `<option>${method}</option>`).join('')}</select></label>
        <label class="receipt-wide">Referente a <textarea name="reference" required maxlength="240" rows="2"></textarea></label>
        <label>Nome ou razão social do emitente <input name="issuer" required maxlength="150"></label>
        <label>CPF ou CNPJ do emitente <input name="issuerDocument" maxlength="18"></label>
        <label class="receipt-wide">Imagem da assinatura (opcional)
          <input name="signature" type="file" accept="image/png,image/jpeg" aria-describedby="receiptSignatureHelp">
        </label>
        <p id="receiptSignatureHelp" class="receipt-help receipt-wide">Use PNG ou JPG de até 2 MB. Você também pode salvar o PDF e assinar depois.</p>
        <p id="receiptError" class="receipt-error receipt-wide" role="alert"></p>
        <button id="receiptExport" class="ws-button receipt-wide">${icon('download')} Emitir e salvar como PDF</button>
      </form>
    </section>
    <section class="receipt-preview" aria-label="Prévia do recibo">
      <h2>Prévia</h2><div id="receiptPreview"></div>
    </section>
  </div>
  <section class="ws-panel"><h2>Histórico de recibos</h2><p id="archiveStatus" role="status"></p><div id="archiveList"></div><button id="moreReceipts" class="ws-button" hidden>Carregar mais</button></section>`;

const form = $('#receiptForm');
const fields = form.elements;
const preview = $('#receiptPreview');
const error = $('#receiptError');
const printSheet = document.createElement('div');
printSheet.id = 'receiptPrintSheet';
document.body.append(printSheet);
let manualId = uid();
let signatureUrl = '';
let entries = [];

function receiptData() {
  const data = Object.fromEntries(new FormData(form));
  const linked = entries.find(entry => entry.id === data.source);
  let amount = 0;
  try { amount = linked?.amount ?? cents(data.amount); } catch {}
  return {
    ...data,
    brandLogo: member ? PM.preferences.logo : null,
    amount,
    paidOn: linked?.paidOn ?? data.paidOn,
    number: 'REC-' + manualId.replaceAll('-', '').slice(0, 16).toUpperCase(),
    reference: data.reference.trim().replace(/\s+/g, ' '),
    payer: data.payer.trim(),
    issuer: data.issuer.trim()
  };
}

function documentMarkup(data, signature=signatureUrl) {
  const value = data.amount > 0 ? money.format(data.amount / 100) : 'R$ —';
  const payer = esc(data.payer || 'Nome do cliente');
  const issuer = esc(data.issuer || 'Nome do emitente');
  const documentLine = value => value.trim() ? `<small>CPF/CNPJ · ${esc(value.trim())}</small>` : '';
  return `<article class="receipt-paper">
    <header class="receipt-paper-header">
      ${member?(data.brandLogo && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(data.brandLogo)?'<img class="receipt-brand" alt="Logo do emitente" src="'+data.brandLogo+'">':'<strong>'+issuer+'</strong>'):'<img class="receipt-brand" src="./assets/brand/pec-logo-white.svg" alt="pec" width="76" height="30">'}
      <div class="receipt-number"><small>Número do recibo</small><strong>${esc(data.number)}</strong></div>
    </header>
    <div class="receipt-paper-body">
      <h2>Recibo de pagamento</h2>
      <p class="receipt-issued">Data de emissão: ${displayDate(data.issuedOn)}</p>
      <div class="receipt-amount"><small>Valor recebido</small><strong>${value}</strong></div>
      <p class="receipt-statement">Confirmo o recebimento do valor acima, pago por <b>${payer}</b>${data.payerDocument.trim() ? ` (CPF/CNPJ ${esc(data.payerDocument.trim())})` : ''}, pelo serviço ou referência abaixo.</p>
      <dl class="receipt-details">
        <div><dt>Data prevista do pagamento</dt><dd>${displayDate(data.paidOn)}</dd></div>
        <div><dt>Forma de pagamento</dt><dd>${esc(data.method || '—')}</dd></div>
        <div class="receipt-wide"><dt>Referente a</dt><dd>${esc(data.reference || 'Descrição do serviço ou pedido')}</dd></div>
      </dl>
      <footer class="receipt-signed">
        <div class="receipt-signature">${signature ? `<img src="${signature}" alt="Assinatura do emitente">` : ''}</div>
        <strong>${issuer}</strong>
        ${documentLine(data.issuerDocument)}
        <small>Assinatura do emitente</small>
      </footer>
    </div>
  </article>`;
}

if(member)addEventListener('pm:branding',renderPreview);
function renderPreview() {
  preview.innerHTML = documentMarkup(receiptData());
}

fields.source.addEventListener('change', () => {
  const entry = entries.find(item => item.id === fields.source.value);
  fields.amount.readOnly = fields.paidOn.readOnly = Boolean(entry);
  if (entry) {
    fields.amount.value = (entry.amount / 100).toFixed(2).replace('.', ',');
    fields.paidOn.value = entry.paidOn;
    fields.reference.value = entry.description;
  }
  renderPreview();
});

form.addEventListener('input', () => {
  manualId=uid();
  error.textContent = '';
  renderPreview();
});

fields.signature.addEventListener('change', async () => {
  const file = fields.signature.files[0];
  if (signatureUrl) URL.revokeObjectURL(signatureUrl);
  signatureUrl = '';
  renderPreview();
  const exportButton = $('#receiptExport');
  exportButton.disabled = Boolean(file);
  if (!file) return;
  let url;
  try {
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      throw Error('Escolha uma imagem PNG ou JPG de até 2 MB.');
    }
    url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    await image.decode();
    if (fields.signature.files[0] !== file) return;
    signatureUrl = url;
    renderPreview();
  } catch (reason) {
    if (fields.signature.files[0] === file) {
      error.textContent = reason.message === 'Escolha uma imagem PNG ou JPG de até 2 MB.'
        ? reason.message : 'Não foi possível abrir a imagem da assinatura.';
      fields.signature.value = '';
    }
  } finally {
    if (url && url !== signatureUrl) URL.revokeObjectURL(url);
    if (!fields.signature.files.length || fields.signature.files[0] === file) exportButton.disabled = false;
  }
});

$('#newReceipt').onclick=()=>{
  form.reset();manualId=uid();
  fields.amount.readOnly=fields.paidOn.readOnly=false;
  fields.signature.dispatchEvent(new Event('change'));
  error.textContent='';fields.payer.focus();
};

let titleBeforePrint = null;
form.addEventListener('submit', async event => {
  event.preventDefault();
  const data = receiptData();
  if (!data.payer || !data.issuer || !data.reference || !data.amount || !validDate(data.issuedOn) || !validDate(data.paidOn)) {
    error.textContent = 'Confira os nomes, a referência, as datas e o valor recebido. Digite o valor no formato 1200,50.';
    return;
  }
  const button=$('#receiptExport');
  button.disabled=true;
  try {
    const file=data.signature;
    delete data.signature;
    delete data.source;
    const signature=file?.size?await new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);
    }):'';
    const row={user_id:ArtistAuth.accountId,number:data.number,payer:data.payer,issued_on:data.issuedOn,document:{...data,signature}};
    const {error:failure}=await ArtistAuth.client.from('receipt_history').insert(row);
    if(failure&&failure.code!=='23505')throw failure;
    await historyPage(true);
    await printReceipt(data,signature);
  } catch {error.textContent='Não foi possível salvar ou abrir o recibo. Confira a conexão e tente novamente.'}
  finally {button.disabled=false}
});
async function printReceipt(data,signature){
  const safeSignature=/^data:image\/(?:jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(signature)?signature:'';
  printSheet.innerHTML=documentMarkup(data,safeSignature);
  await Promise.all([...printSheet.querySelectorAll('img')].map(img=>img.decode()));
  document.body.classList.add('printing-receipt');
  titleBeforePrint??=document.title;
  document.title=member?'Recibo - '+data.payer:PM.documentFilename('receipt',data.payer);
  window.print();
}
const historyList=$('#archiveList'),more=$('#moreReceipts');
let historyOffset=0;
async function historyPage(reset=false){
  const status=$('#archiveStatus');
  if(reset){historyOffset=0;historyList.replaceChildren()}
  more.disabled=true;
  const {data,error:failure}=await ArtistAuth.client.from('receipt_history')
    .select('number,payer,issued_on').eq('user_id',ArtistAuth.accountId)
    .order('created_at',{ascending:false}).order('number').range(historyOffset,historyOffset+29);
  more.disabled=false;
  if(failure){status.textContent='Não foi possível carregar o histórico.';more.hidden=false;return}
  for(const row of data){
    const button=document.createElement('button');button.className='ws-button is-secondary';
    button.textContent=row.payer+' · '+displayDate(row.issued_on)+' · '+row.number+' · Abrir PDF';
    button.onclick=async()=>{
      try{const result=await ArtistAuth.client.from('receipt_history').select('document').eq('user_id',ArtistAuth.accountId).eq('number',row.number).single();
       if(result.error)throw result.error;await printReceipt(result.data.document,result.data.document.signature)}
      catch{status.textContent='Não foi possível abrir este recibo.'}
    };
    const line=document.createElement('p');line.append(button);historyList.append(line);
  }
  historyOffset+=data.length;more.hidden=data.length<30;
  status.textContent=historyOffset?'':'Os recibos que você emitir aparecerão aqui.';
}
more.onclick=()=>historyPage();
historyPage(true);

addEventListener('afterprint', () => {
  document.body.classList.remove('printing-receipt');
  printSheet.replaceChildren();
  if (titleBeforePrint !== null) {
    document.title = titleBeforePrint;
    titleBeforePrint = null;
  }
});

renderPreview();
document.documentElement.dataset.workspaceReady = 'true';

async function loadSources() {
  const status = $('#receiptSourceStatus');
  try {
    const store = await openStore();
    if (!store.ready) throw Error();
    entries = store.state.entries
      .filter(entry => entry.kind === 'income' && entry.scope === 'work' && entry.paidOn && entry.paidOn <= currentDate)
      .sort((first, second) => second.paidOn.localeCompare(first.paidOn));
    for (const entry of entries) {
      fields.source.add(new Option(
        `${displayDate(entry.paidOn)} · ${entry.description} · ${money.format(entry.amount / 100)}`, entry.id
      ));
    }
    status.textContent = entries.length ? '' : 'Nenhuma receita profissional recebida. Você pode preencher manualmente.';
  } catch {
    status.textContent = 'Financeiro indisponível. Você pode preencher manualmente.';
  }
}

loadSources();
