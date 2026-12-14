const {chromium}=require('playwright');
const {authorize}=require('./access-fixture.cjs');
const assert=require('node:assert/strict');
const base=process.env.PEC_TEST_URL||'http://localhost:8911/';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
for(const owner of [false,true]){
const ctx=await b.newContext({serviceWorkers:'block'});let receipt;
await ctx.route('https://**.supabase.co/**',r=>r.fulfill({json:[]}));
await authorize(ctx);
await ctx.route('**/rpc/app_has_access',r=>r.fulfill({json:owner}));
await ctx.route('**/rest/v1/receipt_history*',r=>{
if(r.request().method()==='POST'){receipt=r.request().postDataJSON();return r.fulfill({status:201,body:''})}
return r.fulfill({json:receipt?(new URL(r.request().url()).searchParams.get('select')==='document'?{document:receipt.document}:[receipt]):[]})});
const p=await ctx.newPage();p.setDefaultTimeout(7000);p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
await p.goto(base+'contratos.html');
if(!owner){await p.waitForURL('**/amigos.html');await p.locator('#entry button').waitFor()}else{await p.waitForFunction(()=>document.documentElement.dataset.workspaceReady==='true')}
await p.goto(base+'recibos.html');await p.locator('#receiptForm').waitFor();
await p.evaluate(()=>{window.print=()=>{window.testPrint=document.querySelector('#receiptPrintSheet').innerText;window.dispatchEvent(new Event('afterprint'))}});
for(const [field,value] of Object.entries({payer:'Empresa Teste',issuer:'Artista Teste',amount:'123,45',reference:'Show'}))await p.locator('[name='+field+']').fill(value);
await p.locator('[name=method]').selectOption('Pix');await p.locator('#receiptExport').click();
await p.waitForFunction(()=>Boolean(window.testPrint));assert.equal(receipt.document.amount,12345);await p.reload();await p.locator('#archiveList button').waitFor();await p.evaluate(()=>window.print=()=>window.histPrinted=true);
await p.locator('#archiveList button').click();await p.waitForFunction(()=>window.histPrinted);console.log('PASS route, issue, history and reprint:',owner?'owner':'member');await ctx.close()}
const p=await b.newPage();await p.goto(base+'agenda.html');await p.waitForURL('**/login.html*');await p.locator('#signup').waitFor();console.log('PASS unauthenticated redirect and signup');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
