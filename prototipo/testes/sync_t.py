import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _base import HTML, SHOTS, entrar
from playwright.sync_api import sync_playwright
errs=[]
def ok(c,m):
    print(('ok   ' if c else 'FALHA ')+m)
    if not c: raise AssertionError(m)
# armazenamento falso no lugar do claude.ai: localStorage + evento "storage" entre abas
FAKE=r"""
(()=>{const P='db:',subs=[];
 const snapDoc=(path)=>{const v=localStorage.getItem(P+path);return{id:path.split('/').pop(),exists:v!==null,data:()=>v===null?undefined:JSON.parse(v),metadata:{fromCache:false,hasPendingWrites:false}}};
 const listCol=(c)=>Object.keys(localStorage).filter(k=>k.startsWith(P+c+'/')&&k.slice(P.length+c.length+1).indexOf('/')<0).sort().map(k=>snapDoc(k.slice(P.length)));
 const notify=()=>subs.forEach(f=>f());
 window.addEventListener('storage',e=>{if(e.key&&e.key.startsWith(P))notify()});
 const doc=(path)=>({id:path.split('/').pop(),path,get:async()=>snapDoc(path),set:async(b)=>{localStorage.setItem(P+path,JSON.stringify(b))},delete:async()=>{localStorage.removeItem(P+path)},
   onSnapshot:(n)=>{let last=JSON.stringify(snapDoc(path).data()||null);const f=()=>{const s=snapDoc(path),j=JSON.stringify(s.data()||null);if(j!==last){last=j;n(s)}};subs.push(f);setTimeout(()=>n(snapDoc(path)),0);return()=>{}}});
 const col=(c)=>({path:c,doc:(id)=>doc(c+'/'+id),get:async()=>{const d=listCol(c);return{docs:d,size:d.length,empty:!d.length}},
   onSnapshot:(n)=>{let prev={};const f=(first)=>{const d=listCol(c),ch=[];const cur={};d.forEach(x=>{const j=JSON.stringify(x.data());cur[x.id]=j;if(prev[x.id]===undefined)ch.push({type:'added',doc:x});else if(prev[x.id]!==j)ch.push({type:'modified',doc:x})});prev=cur;if(first||ch.length)n({docs:d,size:d.length,empty:!d.length,docChanges:()=>ch})};subs.push(()=>f(false));setTimeout(()=>f(true),0);return()=>{}}});
 const DB={doc,collection:col};
 window.claude={use:async(n)=>n==='db'?DB:null};
})();
"""
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(); ctx.add_init_script(FAKE)
    A=ctx.new_page(); A.on('pageerror',lambda e:errs.append('A '+str(e)))
    A.goto(HTML); A.wait_for_function("SYNC.db&&SYNC.st==='Dados de partida gravados'||SYNC.st==='Salvo'",timeout=10000)
    A.wait_for_timeout(1500)
    ok(A.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('db:projetos/')).length")==5,'1º acesso grava os 5 projetos de partida')
    entrar(A,'adm'); ok('●' in A.inner_text('#sync'),'indicador de dados compartilhados no topo')
    # pessoa A cria um projeto
    A.click('[data-a=proj-novo]'); A.fill('#pn','Projeto criado no teste'); A.click('[data-a=proj-criar]'); A.wait_for_timeout(1500)
    ok(A.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('db:projetos/')).length")==6,'projeto novo gravado')
    # pessoa B abre e vê
    B=ctx.new_page(); B.on('pageerror',lambda e:errs.append('B '+str(e))); B.goto(HTML); B.wait_for_function("SYNC.st==='Salvo'",timeout=10000); entrar(B,'adm')
    ok('Projeto criado no teste' in B.inner_text('#app'),'outra pessoa vê o projeto criado')
    # B altera algo em P1; A recebe
    B.click('[data-a=abrir] >> nth=0'); B.evaluate("D.objetivo='Alterado pela pessoa B';agenda()"); B.wait_for_timeout(1500)
    A.wait_for_timeout(1000); ok(A.evaluate("PROJ.find(p=>p.id==='P1').objetivo")=='Alterado pela pessoa B','alteração chega à outra pessoa sozinha')
    # recarregar mantém
    A.reload(); A.wait_for_function("SYNC.st==='Salvo'",timeout=10000)
    ok(A.evaluate("PROJ.some(p=>p.nome==='Projeto criado no teste')&&PROJ.find(p=>p.id==='P1').objetivo==='Alterado pela pessoa B'"),'dados continuam após recarregar')
    # usuário criado em A aparece em B (cadastros gerais)
    entrar(A,'adm'); A.evaluate("USUARIOS.push({id:'U99',nome:'Testador Novo',email:'testador@x.org',perfil:'adm',projetos:'todos',ativo:true});agenda()"); A.wait_for_timeout(1500)
    B.wait_for_timeout(800); ok(B.evaluate("USUARIOS.some(u=>u.nome==='Testador Novo')"),'usuário novo aparece para todos')
    # reiniciar
    A.click('[data-a=acessos]'); ok(A.locator('[data-a=sync-reset]').count()==1,'botão Reiniciar dados de teste')
    A.click('[data-a=sync-reset]'); A.fill('#rsc','errado'); A.click('[data-a=sync-reset-ok]'); ok('REINICIAR' in A.inner_text('#le'),'reinício pede confirmação')
    A.fill('#rsc','REINICIAR'); A.click('[data-a=sync-reset-ok]'); A.wait_for_timeout(1800)
    ok(A.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('db:projetos/')).length")==5,'reinício volta aos 5 projetos')
    ok(A.evaluate("PROJ.find(p=>p.id==='P1').objetivo")!='Alterado pela pessoa B','reinício desfaz alterações')
    B.wait_for_timeout(1200); ok(B.evaluate("PROJ.find(p=>p.id==='P1').objetivo")!='Alterado pela pessoa B','reinício chega à outra pessoa')
    A.screenshot(path=SHOTS+'/sync.png')
    b.close()
print('ERRS',errs)
