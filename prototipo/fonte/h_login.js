/* ---------- login simulado ----------
   No sistema real o login é o do Portal Processos (Supabase Auth). Aqui: senha fixa 1234 para todos,
   exceto quem recebeu senha provisória (guardada em memória, trocada no primeiro acesso). */
const LOGIN={max:5};
const emailNorm=s=>String(s||'').trim().toLowerCase();
const senhaDe=u=>u.senha||SENHA;
const adminReal=()=>{const u=USUARIOS.find(x=>x.id===S.real);return !!u&&perfilDe(u.perfil).funcs.includes('acessos_admin')};
const logAc=(quem,txt)=>ACLOG.push({q:HOJE,quem,txt});

function loginMostrar(passo,msg,uid,email){
 document.body.classList.add('deslog');
 const ini=n=>n.split(' ').filter(Boolean).map(x=>x[0]).slice(0,2).join('').toUpperCase();
 let f;
 if(passo==='trocar'){
  f='<h2 style="margin:0 0 4px">Defina sua nova senha</h2><p class="muted small" style="margin-top:0">Este é seu primeiro acesso (ou a senha foi redefinida). Escolha uma senha só sua.</p>'+
   '<form id="lgt" data-uid="'+uid+'" autocomplete="off"><label for="lgn">Nova senha</label><input id="lgn" type="password" autocomplete="new-password"><label for="lgc" style="margin-top:8px">Repita a nova senha</label><input id="lgc" type="password" autocomplete="new-password">'+
   '<p class="muted small">Mínimo de 8 caracteres, com letras e números, diferente da senha provisória.</p><div id="lge" aria-live="polite">'+(msg?errs([msg]):'')+'</div>'+
   '<div class="row" style="margin-top:10px"><button class="btn p" type="submit">Salvar e entrar</button><button class="btn" type="button" data-a="lg-voltar">Cancelar</button></div></form>';
 }else{
  f='<h2 style="margin:0 0 4px">Entrar</h2><p class="muted small" style="margin-top:0">Use o e-mail e a senha do seu acesso.</p>'+
   '<form id="lgf" autocomplete="off"><label for="lgm">E-mail</label><input id="lgm" type="text" inputmode="email" autocomplete="username" value="'+esc(email||'')+'"><label for="lgs" style="margin-top:8px">Senha</label>'+
   '<div class="row" style="gap:6px"><input id="lgs" type="password" autocomplete="current-password" style="flex:1"><button class="btn sm" type="button" data-a="lg-ver" aria-label="Mostrar ou ocultar a senha">Mostrar</button></div>'+
   '<div id="lge" aria-live="polite">'+(msg?errs([msg]):'')+'</div><div class="row" style="margin-top:10px"><button class="btn p" type="submit" style="min-width:120px">Entrar</button><button class="btn" type="button" data-a="lg-esqueci">Esqueci a senha</button></div></form>'+
   '<div class="lgd"><b>Contas de demonstração</b><p class="muted small" style="margin:2px 0 8px">Só no protótipo. A senha de todas é <b>'+SENHA+'</b>. Clique em “Usar” para preencher.</p>'+
   '<div class="tw"><table><tbody>'+USUARIOS.map(u=>'<tr><td><b>'+esc(u.nome)+'</b><div class="small muted">'+esc(perfilDe(u.perfil).nome)+(u.ativo?'':' · inativo')+'</div></td><td style="text-align:right"><button class="btn sm" type="button" data-a="lg-usar" data-id="'+u.id+'">Usar</button></td></tr>').join('')+'</tbody></table></div></div>';
 }
 $('#login').innerHTML='<div class="lgw"><section class="lgl"><div class="brand"><span class="lg">GP</span><div><b>Gestão de Projetos e Parcerias</b><small>Portal Processos · protótipo</small></div></div><h1>Acompanhe projetos, orçamento e prestação de contas em um só lugar.</h1><p>O que você vê depende do perfil do seu acesso. Cada entrada fica registrada.</p></section><section class="lgr"><div class="lgc">'+f+'</div></section></div>';
 const c=$(passo==='trocar'?'#lgn':email?'#lgs':'#lgm');if(c)c.focus();
}

function loginErro(msg){const e=$('#lge');if(e)e.innerHTML=errs([msg])}

function loginEnviar(){
 const em=emailNorm($('#lgm').value),pw=$('#lgs').value;
 if(!em||!pw){loginErro('Informe o e-mail e a senha.');return}
 const u=USUARIOS.find(x=>emailNorm(x.email)===em);
 if(u&&(u.falhas||0)>=LOGIN.max){loginErro('Acesso bloqueado por excesso de tentativas. Peça ao administrador de acessos uma nova senha.');return}
 if(!u||pw!==senhaDe(u)){
  if(u){u.falhas=(u.falhas||0)+1;logAc(u.nome,'Tentativa de entrada com senha incorreta ('+u.falhas+'ª)');if(u.falhas>=LOGIN.max){logAc(u.nome,'Acesso bloqueado por '+LOGIN.max+' tentativas incorretas');loginErro('Acesso bloqueado por excesso de tentativas. Peça ao administrador de acessos uma nova senha.');return}}
  loginErro('E-mail ou senha incorretos.');$('#lgs').value='';$('#lgs').focus();return}
 if(!u.ativo){loginErro('Seu acesso está inativo. Procure o administrador de acessos.');return}
 u.falhas=0;
 if(u.trocar){loginMostrar('trocar','',u.id);return}
 loginEntrar(u);
}

function loginTrocar(){
 const u=USUARIOS.find(x=>x.id===$('#lgt').dataset.uid),n=$('#lgn').value,c=$('#lgc').value,er=[];
 if(n.length<8||!/[A-Za-z]/.test(n)||!/\d/.test(n))er.push('A senha precisa ter ao menos 8 caracteres, com letras e números.');
 if(n===senhaDe(u))er.push('Escolha uma senha diferente da provisória.');
 if(n!==c)er.push('As duas senhas não são iguais.');
 if(er.length){$('#lge').innerHTML=errs(er);return}
 u.senha=n;u.trocar=false;logAc(u.nome,'Senha definida no primeiro acesso');loginEntrar(u);
}

function loginEntrar(u){
 S.real=u.id;S.role=u.id;S.view='lista';S.tab='resumo';S.rel=null;S.orcFull=false;
 logAc(u.nome,'Entrou no sistema');
 document.body.classList.remove('deslog');$('#login').innerHTML='';
 fillRole();render();
}

function loginSair(){
 const u=USUARIOS.find(x=>x.id===S.real);if(u)logAc(u.nome,'Saiu do sistema');
 fechar();S.real=null;S.view='lista';S.rel=null;S.orcFull=false;
 const g=$('#gs');if(g)g.value='';
 loginMostrar();
}

document.addEventListener('submit',e=>{
 if(e.target.id==='lgf'){e.preventDefault();loginEnviar()}
 else if(e.target.id==='lgt'){e.preventDefault();loginTrocar()}
});

const LOGIN_ACT={
 'lg-usar':id=>{const u=USUARIOS.find(x=>x.id===id);loginMostrar('entrar','',null,u.email)},
 'lg-ver':(id,t)=>{const i=$('#lgs');const v=i.type==='password';i.type=v?'text':'password';t.textContent=v?'Ocultar':'Mostrar'},
 'lg-esqueci':()=>{loginErro('A senha é redefinida pelo administrador de acessos, que gera uma senha provisória para você. No sistema real isso será pelo Portal Processos.')},
 'lg-voltar':()=>loginMostrar(),
 'sair':()=>loginSair()
};
