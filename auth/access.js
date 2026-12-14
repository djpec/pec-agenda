/* Load workspace scripts after verifying the session and resolving the account role. */
(async()=>{
 'use strict';const root=document.documentElement,A=window.ArtistAuth;let account=null,busy=false,started=false,leaving=false,generation=0;
 async function loadScripts(){const scripts=JSON.parse(document.querySelector('#workspaceScripts').textContent);for(const entry of scripts){if(root.dataset.wsAccess!=='granted')return;await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=entry.src;if(entry.type)script.type=entry.type;script.async=false;script.onload=resolve;script.onerror=reject;document.body.append(script)})}}
 function lock(){root.dataset.wsAccess='pending'}
 function leave(reason){leaving=true;generation++;lock();location.replace(A.loginURL(reason))}
 async function check(){
  if(busy||leaving)return;busy=true;const run=++generation;lock();
  try{const result=await A.verify();if(leaving||run!==generation)return;if(!result.allowed){leave(result.reason);return}if(account&&account!==result.user.id){leave('restricted');return}account=result.user.id;
   const page=location.pathname.split('/').pop();
   if(page==='amigos.html'){location.replace('./index.html');return}
   const role=result.owner?'owner':'member';
   if(started && root.dataset.accountRole!==role){location.reload();return}
   root.dataset.accountRole=role;A.accountId=account;
   if(!started && !result.owner){
    const prefix='artist:'+account+':';
    A.storage={
     getItem:key=>localStorage.getItem(prefix+key),
     setItem:(key,value)=>localStorage.setItem(prefix+key,value),
     removeItem:key=>localStorage.removeItem(prefix+key)
    };
    await import('../ui/member-identity.js').then(module=>module.prepareMember());
   }
   if(leaving||run!==generation)return;
   root.dataset.wsAccess='granted';
   if(!started){started=true;await loadScripts()}
  }catch{leave('verificacao')}finally{busy=false}
 }
 A.client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||started&&session?.user?.id!==account){leave('login')}else if(started&&event==='SIGNED_IN'){setTimeout(check,0)}});
 addEventListener('pagehide',lock);addEventListener('pageshow',event=>{if(event.persisted)check()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&started)check()});
 setInterval(()=>{if(started&&!document.hidden&&navigator.onLine)check()},60000);
 await check();
})();
