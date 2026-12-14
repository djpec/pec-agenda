(()=>{
 'use strict';const A=window.ArtistAuth,$=id=>document.getElementById(id),params=new URLSearchParams(location.search);const target=A.destination(params.get('next'));let busy=false;
 function state(text){$('authState').textContent=text}
 function disable(value){busy=value;for(const fieldset of document.querySelectorAll('fieldset'))fieldset.disabled=value;for(const button of document.querySelectorAll('form button'))button.disabled=value}
 function mode(name){for(const id of ['loginForm','signupForm','recoveryForm','passwordForm'])$(id).hidden=id!==name;$('loginTitle').textContent=name==='signupForm'?'Crie sua conta.':name==='recoveryForm'?'Recupere seu acesso.':name==='passwordForm'?'Uma nova senha.':'Bom ter você por aqui.';$('loginIntro').textContent=name==='signupForm'?'Organize seus shows, documentos e recibos na sua própria agenda.':name==='recoveryForm'?'Enviaremos um link para o e-mail da sua conta.':name==='passwordForm'?'Escolha uma senha com pelo menos 8 caracteres.':'Entre com a conta já cadastrada para continuar.';state('')}
 const errors={invalid_credentials:'E-mail ou senha incorretos. Confira e tente novamente.',email_not_confirmed:'Confirme seu e-mail antes de entrar.',over_request_rate_limit:'Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.',user_banned:'Esta conta não está disponível para acesso.'};
 async function enter(){const result=await A.verify();if(result.allowed){location.replace(result.owner?target:"./amigos.html");return true}state(result.reason==='restricted'?'Esta conta ainda não está liberada. O acesso permanece reservado ao proprietário.':'Entre com seu e-mail e senha para continuar.');return false}
 $('showPassword').onclick=()=>{const show=$('password').type==='password';$('password').type=show?'text':'password';$('showPassword').textContent=show?'Ocultar':'Mostrar';$('showPassword').setAttribute('aria-pressed',String(show));$('showPassword').setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha')};
 $('loginForm').onsubmit=async event=>{event.preventDefault();if(busy)return;if(!navigator.onLine){state('Conecte-se à internet para verificar seu acesso.');return}disable(true);state('Verificando seu acesso…');try{const {error}=await A.timeout(A.client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value}));if(error){state(errors[error.code]||(error.status===429?errors.over_request_rate_limit:'Não foi possível entrar agora. Tente novamente.'));return}$('password').value='';$('password').type='password';$('showPassword').textContent='Mostrar';$('showPassword').setAttribute('aria-pressed','false');$('showPassword').setAttribute('aria-label','Mostrar senha');await enter()}catch{state('Não foi possível verificar seu acesso. Confira a conexão e tente novamente.')}finally{disable(false)}};
 $('signup').onclick=()=>{mode('signupForm');$('signupEmail').value=$('email').value;$('signupEmail').focus()};
 $('cancelSignup').onclick=()=>mode('loginForm');
 $('signupForm').onsubmit=async event=>{
  event.preventDefault();if(busy)return;
  if($('signupPassword').value.length<8){state('Use uma senha com pelo menos 8 caracteres.');return}
  disable(true);
  try{const {data,error}=await A.timeout(A.client.auth.signUp({email:$('signupEmail').value.trim(),password:$('signupPassword').value,options:{emailRedirectTo:new URL('./login.html',location.href).href}}));
   if(error)throw error;
   $('signupPassword').value='';$('email').value=$('signupEmail').value;mode('loginForm');if(data.session)await enter();else state('Se o endereço for novo, confira a caixa de entrada e o spam para confirmar. Se já confirmou sua conta, entre com sua senha.');
  }catch(error){state(mailError(error,'Não foi possível concluir o cadastro. Confira os dados e tente novamente.'))}finally{disable(false)}
 };
 function mailError(error, fallback){
  if(error.status===429 || error.code==='over_email_send_rate_limit')return 'Limite de tentativas atingido. Aguarde alguns minutos antes de tentar novamente.';
  if(error.code==='email_address_not_authorized')return 'O serviço de e-mail ainda não está liberado para este endereço. Avise o responsável pela agenda.';
  return fallback;
 }
 $('resendConfirmation').onclick=async()=>{
  const field=$('email');
  if(busy || !field.reportValidity())return;
  disable(true);
  state('Solicitando confirmação…');
  try{
   const {error}=await A.timeout(A.client.auth.resend({type:'signup',email:field.value.trim(),options:{emailRedirectTo:new URL('./login.html',location.href).href}}));
   if(error)throw error;
   state('Se houver um cadastro aguardando confirmação, confira sua caixa de entrada e o spam. Se já confirmou a conta, entre com sua senha.');
  }catch(error){state(mailError(error,'Não foi possível solicitar a confirmação agora. Tente novamente em alguns minutos.'))}
  finally{disable(false)}
 };
 $('forgotPassword').onclick=()=>{mode('recoveryForm');$('recoveryEmail').value=$('email').value;$('recoveryEmail').focus()};$('backToLogin').onclick=()=>mode('loginForm');
 $('recoveryForm').onsubmit=async event=>{event.preventDefault();if(busy)return;disable(true);try{const redirect=new URL('login.html?recuperar=1',location.href).href;const {error}=await A.timeout(A.client.auth.resetPasswordForEmail($('recoveryEmail').value.trim(),{redirectTo:redirect}));state(error?'Não foi possível enviar o link agora. Tente novamente mais tarde.':'Se o e-mail estiver cadastrado, você receberá um link para recuperar sua senha.')}catch{state('Confira sua conexão e tente novamente.')}finally{disable(false)}};
 $('passwordForm').onsubmit=async event=>{event.preventDefault();if(busy)return;if($('newPassword').value!==$('repeatPassword').value){state('As duas senhas precisam ser iguais.');return}disable(true);try{const access=await A.verify();if(!access.allowed){state('Esta conta não está liberada para acessar o sistema.');return}const {error}=await A.timeout(A.client.auth.updateUser({password:$('newPassword').value}));if(error)throw error;$('newPassword').value='';$('repeatPassword').value='';mode('loginForm');state('Senha atualizada. Você já pode entrar com a nova senha.')}catch{state('Não foi possível atualizar a senha. Solicite um novo link e tente novamente.')}finally{disable(false)}};
 (async()=>{disable(true);try{if(params.get('recuperar')==='1'){const result=await A.verify();if(result.allowed){mode('passwordForm');return}state('Abra o link de recuperação recebido no seu e-mail para continuar.');return}if(params.get('estado')==='restricted'){state('Esta conta ainda não está liberada. O acesso permanece reservado ao proprietário.');return}if(params.get('estado')==='verificacao'){state('Não foi possível verificar seu acesso. Confira a conexão e tente novamente.');return}const session=await A.timeout(A.client.auth.getSession());if(session.data?.session)await enter()}catch{state('Não foi possível verificar seu acesso agora. Tente entrar novamente.')}finally{disable(false)}})();
})();
