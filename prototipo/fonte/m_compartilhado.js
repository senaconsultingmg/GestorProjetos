/* ---------- dados compartilhados entre testadores (protótipo publicado no claude.ai) ----------
   Usa o armazenamento da própria página publicada (capacidade "db"): cada projeto é um documento
   (projetos/<id>), os cadastros gerais ficam em estado/global e as cópias de segurança das importações
   em copias/<n>. Aberto como arquivo local (ou nos testes), nada disso existe e tudo fica em memória.
   Gravação: alguns instantes depois de cada ação, só do que mudou. Mudanças de outras pessoas chegam
   sozinhas; se as duas pessoas mexerem no mesmo projeto ao mesmo tempo, vale a última gravação. */
const SYNC={db:null,salvo:{},fila:{},pendTela:false,somenteLeitura:false,st:''};
const SEED={proj:JSON.stringify(PROJ),glob:null};
const globObj=()=>({usuarios:USUARIOS,perfis:PERFIS,doccat:DOCCAT,compcat:COMPCAT,modcat:MODCAT,aclog:ACLOG.slice(-800),ordem:PROJ.map(p=>p.id)});
SEED.glob=JSON.stringify(globObj());
const subst=(arr,novo)=>{arr.length=0;(novo||[]).forEach(x=>arr.push(x))};
function syncStatus(t,cls){SYNC.st=t;let el=document.getElementById('sync');if(!el){const s=document.getElementById('sair');if(!s)return;el=document.createElement('span');el.id='sync';el.className='small';el.style.cssText='margin-right:8px;white-space:nowrap';s.parentNode.insertBefore(el,s)}el.textContent='● '+t;el.style.color=cls==='bad'?'var(--bad)':cls==='warn'?'var(--warn)':'var(--ok)';el.title='Dados compartilhados entre as pessoas que testam o protótipo'}
const modalAberto=()=>{const m=document.getElementById('modal');return !!(m&&m.innerHTML.trim())};
function telaAtualiza(){if(!S.real)return;if(modalAberto()){SYNC.pendTela=true;return}SYNC.pendTela=false;render()}

function aplicaProjeto(id,json){
 const novo=JSON.parse(json),old=PROJ.find(p=>p.id===id);
 if(old){Object.keys(old).forEach(k=>delete old[k]);Object.assign(old,novo)}else PROJ.push(novo);
}
function aplicaGlobal(g){
 subst(USUARIOS,g.usuarios);subst(PERFIS,g.perfis);subst(DOCCAT,g.doccat);subst(COMPCAT,g.compcat);subst(MODCAT,g.modcat);subst(ACLOG,g.aclog);
 if(g.ordem){PROJ.sort((a,b)=>{const i=g.ordem.indexOf(a.id),j=g.ordem.indexOf(b.id);return(i<0?999:i)-(j<0?999:j)})}
}
function aplicaCopias(docs){
 IMPBK.length=0;docs.map(d=>d.data()).filter(Boolean).sort((a,b)=>a.n-b.n).forEach(c=>{const ref=PROJ.find(p=>p.id===c.pid);if(ref)IMPBK.push({ref,q:c.q,quem:c.quem,arquivo:c.arquivo,copia:JSON.parse(c.json),_n:c.n})});
}
function escreve(path,body,chave){
 if(!SYNC.db||SYNC.somenteLeitura)return;
 const ant=SYNC.salvo[path];SYNC.salvo[path]=chave;syncStatus('Salvando…','warn');
 SYNC.n=(SYNC.n||0)+1;SYNC.fila[path]=(SYNC.fila[path]||Promise.resolve()).then(()=>SYNC.db.doc(path).set(body)).then(()=>{SYNC.n--;if(!SYNC.n)syncStatus('Salvo')}).catch(e=>{SYNC.n--;SYNC.salvo[path]=ant;
  if(e&&e.code==='invalid_argument'){SYNC.somenteLeitura=true;syncStatus('Somente leitura: seu acesso não permite gravar','bad')}
  else if(e&&e.code==='quota_exceeded')syncStatus('Armazenamento cheio: avise o administrador','bad');
  else syncStatus('Sem conexão: tentando de novo…','bad')});
}
let agT=null;
function agenda(){clearTimeout(agT);agT=setTimeout(salva,700)}
function salva(){
 if(SYNC.pendTela&&!modalAberto())telaAtualiza();
 if(!SYNC.db||SYNC.somenteLeitura)return;
 PROJ.forEach(p=>{const s=JSON.stringify(p),k='projetos/'+p.id;if(s!==SYNC.salvo[k])escreve(k,{json:s,por:typeof who==='function'&&S.real?who():'',em:new Date().toISOString()},s)});
 const g=JSON.stringify(globObj());if(g!==SYNC.salvo['estado/global'])escreve('estado/global',{json:g},g);
 IMPBK.forEach((b,i)=>{if(b._n===undefined)b._n=Date.now()+i;const k='copias/c'+b._n;if(!SYNC.salvo[k])escreve(k,{n:b._n,pid:b.ref.id,q:b.q,quem:b.quem,arquivo:b.arquivo,json:JSON.stringify(b.copia)},'1')});
}
async function syncInicia(){
 if(!window.claude||typeof window.claude.use!=='function')return;
 let db=null;try{db=await window.claude.use('db')}catch(e){db=null}
 if(!db)return;SYNC.db=db;syncStatus('Conectando…','warn');
 const tm=setTimeout(()=>syncStatus('Os dados compartilhados ainda não responderam','bad'),10000);
 try{
  const g=await db.doc('estado/global').get();
  if(!g.exists){clearTimeout(tm);salva();syncStatus('Dados de partida gravados');}
  else{
   const ps=await db.collection('projetos').get(),cs=await db.collection('copias').get();clearTimeout(tm);
   const gd=JSON.parse(g.data().json);
   ps.docs.forEach(d=>{const b=d.data();if(b&&b.json){aplicaProjeto(d.id,b.json);SYNC.salvo['projetos/'+d.id]=b.json}});
   const ids=ps.docs.map(d=>d.id);for(let i=PROJ.length-1;i>=0;i--)if(!ids.includes(PROJ[i].id))PROJ.splice(i,1);
   aplicaGlobal(gd);SYNC.salvo['estado/global']=JSON.stringify(globObj());
   aplicaCopias(cs.docs);cs.docs.forEach(d=>SYNC.salvo['copias/'+d.id]='1');
   if(!PROJ.includes(D))D=PROJ[0];
   syncStatus('Salvo');
  }
 }catch(e){clearTimeout(tm);syncStatus('Não foi possível carregar os dados compartilhados','bad');return}
 if(S.real)render();else if(typeof loginMostrar==='function'&&document.getElementById('lgf'))loginMostrar();
 db.collection('projetos').onSnapshot(snap=>{let mud=false;snap.docChanges().forEach(ch=>{const d=ch.doc;if(ch.type==='removed'){const i=PROJ.findIndex(p=>p.id===d.id);if(i>=0){PROJ.splice(i,1);delete SYNC.salvo['projetos/'+d.id];mud=true}return}if(d.metadata.hasPendingWrites)return;const b=d.data();if(!b||!b.json)return;const k='projetos/'+d.id;if(b.json===SYNC.salvo[k])return;
   const loc=PROJ.find(p=>p.id===d.id);if(loc&&JSON.stringify(loc)!==SYNC.salvo[k]){toast('Outra pessoa alterou “'+loc.nome+'” ao mesmo tempo que você; a sua versão será gravada por cima.');return}
   aplicaProjeto(d.id,b.json);SYNC.salvo[k]=b.json;mud=true});if(mud){if(!PROJ.includes(D))D=PROJ[0];telaAtualiza()}},()=>syncStatus('Atualizações de outras pessoas interrompidas: recarregue a página','bad'));
 db.doc('estado/global').onSnapshot(d=>{if(d.metadata.hasPendingWrites||!d.exists)return;const b=d.data();if(!b||!b.json)return;const atual=JSON.stringify(globObj());if(atual!==SYNC.salvo['estado/global'])return;
   const g=JSON.parse(b.json);aplicaGlobal(g);const s=JSON.stringify(globObj());if(s===SYNC.salvo['estado/global'])return;SYNC.salvo['estado/global']=s;telaAtualiza()},()=>{});
 db.collection('copias').onSnapshot(snap=>{const novos=snap.docs.filter(d=>!SYNC.salvo['copias/'+d.id]);if(!novos.length)return;novos.forEach(d=>SYNC.salvo['copias/'+d.id]='1');aplicaCopias(snap.docs)},()=>{});
}
async function syncReinicia(){
 const db=SYNC.db;if(!db)return;
 const proj=JSON.parse(SEED.proj),g=JSON.parse(SEED.glob),ids=proj.map(p=>p.id);
 PROJ.filter(p=>!ids.includes(p.id)).forEach(p=>{db.doc('projetos/'+p.id).delete().catch(()=>{});delete SYNC.salvo['projetos/'+p.id]});
 for(let i=PROJ.length-1;i>=0;i--)if(!ids.includes(PROJ[i].id))PROJ.splice(i,1);
 proj.forEach(p=>aplicaProjeto(p.id,JSON.stringify(p)));
 IMPBK.forEach(b=>{if(b._n!==undefined)db.doc('copias/c'+b._n).delete().catch(()=>{});delete SYNC.salvo['copias/c'+b._n]});IMPBK.length=0;
 aplicaGlobal(g);ACLOG.push({q:HOJE,quem:who(),txt:'Dados de teste reiniciados (voltaram aos dados de partida)'});
 D=PROJ[0];salva();
}
/* aviso e botão de reinício na tela de Acessos (só administrador, só no protótipo publicado) */
{const orig=vAcessos;vAcessos=function(){return(SYNC.db&&has('acessos_admin')?'<div class="alert info row" style="align-items:center"><span><b>Teste compartilhado:</b> os dados ficam salvos no claude.ai e todas as pessoas que abrem este protótipo veem as mesmas informações.</span><span class="sp"></span><button class="btn sm d" data-a="sync-reset">Reiniciar dados de teste</button></div>':'')+orig()}}
const SYNC_ACT={
 'sync-reset':()=>modal('Reiniciar dados de teste','<p style="margin-top:0">Todos os projetos, usuários, perfis, catálogos e históricos voltam aos <b>dados de partida</b>, para <b>todas as pessoas</b> que testam. O que foi feito no teste até agora é descartado.</p><label class="f" for="rsc">Para confirmar, digite <b>REINICIAR</b></label><input id="rsc" autocomplete="off"><div id="le"></div>','<button class="btn" data-a="fechar">Cancelar</button><button class="btn d" data-a="sync-reset-ok">Reiniciar</button>'),
 'sync-reset-ok':()=>{if($('#rsc').value.trim()!=='REINICIAR'){$('#le').innerHTML=errs(['Digite REINICIAR para confirmar.']);return}syncReinicia();fechar();S.view='lista';toast('Dados de teste reiniciados.');render()}
};
['click','change','submit','keyup'].forEach(ev=>document.addEventListener(ev,()=>setTimeout(agenda,0)));
setInterval(()=>{if(SYNC.db)salva()},5000);
setTimeout(syncInicia,0);
