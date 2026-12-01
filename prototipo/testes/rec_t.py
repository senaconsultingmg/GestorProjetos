import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _base import HTML, SHOTS, entrar
from playwright.sync_api import sync_playwright
errs=[]
F=lambda n:{'name':n,'mimeType':'application/pdf','buffer':b'%PDF-1.4'}
def up(pg,sel_t,val,inp,nome):
    pg.select_option(sel_t,val); pg.set_input_files(inp,files=[F(nome)]); pg.click('button[data-a=arq-enviar][data-id='+inp[1:]+']')
def ok(c,m):
    print(('ok   ' if c else 'FALHA ')+m)
    if not c: raise AssertionError(m)
def conf(pg):
    pg.wait_for_timeout(100)
    if pg.locator('.mb textarea').count() and 'Alteração' in pg.inner_text('.mb h2'): pg.locator('.mb textarea').first.fill('Novo cargo'); pg.locator('.mb .btn.p').last.click(); pg.wait_for_timeout(100)
L=lambda pg,m:pg.evaluate("(()=>{const l=stLanc('E3','"+m+"');return l?[l.id,l.st,l.i,l.v]:null})()")
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':1000})
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(HTML); entrar(pg,'coord'); pg.click('[data-a=abrir] >> nth=0')
    # cargo certo, criado depois (rubrica 3.2)
    pg.click('.tabs >> text=Orçamento'); pg.evaluate("itemForm('c')"); pg.select_option('#iv','V2'); pg.check('#imo'); pg.select_option('#mmod','MD1')
    pg.fill('#in','Analista de processos'); pg.fill('#mc','Analista de processos'); pg.click('[data-a=item-salvar]'); conf(pg)
    nid=pg.evaluate("moItens().find(i=>i.mo.cargo==='Analista de processos').id")
    # prestação de novembro enviada no cargo errado
    pg.click('.tabs >> text=Equipe'); pg.click('[data-a=stp-abrir][data-id=E3]')
    up(pg,'#sft','e1','#sfi','fgts.pdf'); up(pg,'#sft','d1','#sfi','ponto.pdf'); pg.fill('#spliq','653.60'); pg.fill('#spout','171.60'); pg.fill('#spenc','128.40'); pg.click('[data-a=stp-salvar]')
    pg.click('[data-a=st-enviar]'); ok(L(pg,'2026-11')[1]=='lancado','novembro enviado (em análise)')
    # trocar cargo com prestação em análise: bloqueado
    pg.click('[data-a=st-edit][data-id=E3]'); pg.select_option('#sg',nid); pg.click('[data-a=st-salvar]')
    ok('Recolher para correção' in pg.inner_text('#le'),'troca de cargo bloqueada com prestação em análise'); pg.click('[data-a=fechar]')
    # recolher
    pg.click('[data-a=stp-abrir][data-id=E3]'); ok(pg.locator('[data-a=stp-recolher]').count()==1,'botão Recolher na prestação em análise')
    pg.click('[data-a=stp-recolher]'); pg.click('[data-a=stp-recolher-ok]'); ok('motivo' in pg.inner_text('#le'),'motivo obrigatório')
    pg.fill('#srm','Cadastrada no cargo errado'); pg.click('[data-a=stp-recolher-ok]'); pg.wait_for_timeout(100)
    ok(L(pg,'2026-11')[1]=='rascunho','lançamento volta a rascunho')
    ok(pg.locator('[data-a=stp-salvar]').count()>=1,'prestação reabre editável')
    ok(pg.evaluate("D.lanc.find(l=>l.id===stLanc('E3','2026-11').id).hist.some(h=>JSON.stringify(h).includes('Recolheu'))"),'recolhimento no histórico do lançamento')
    pg.click('[data-a=fechar]')
    # agora a troca de cargo leva a prestação em aberto
    pg.click('[data-a=st-edit][data-id=E3]'); pg.select_option('#sg',nid); pg.click('[data-a=st-salvar]'); pg.wait_for_timeout(100)
    t=pg.inner_text('#toast'); ok('levada ao novo cargo' in t and 'continuam no cargo anterior' in t,'aviso da troca: '+t[:60])
    l=L(pg,'2026-11'); ok(l[2]==nid and l[3]=='V2','lançamento de novembro no novo centro de custo e rubrica')
    ok(pg.evaluate("stLanc('E3','2026-10').i")=='I7','mês aprovado fica no cargo anterior')
    ok(pg.evaluate("stReg('E3','2026-11').arq.some(a=>a.t==='outro'||moDe(D.equipe.find(p=>p.id==='E3')).comp.some(c=>c.id===a.t))"),'anexos remapeados para o novo cargo')
    # recolher o mês inteiro pelo botão da tela
    pg.evaluate("stLanc('E1','2026-11').st='lancado'"); pg.click('.tabs >> text=Equipe')
    ok(pg.locator('[data-a=st-recolher]').count()==1,'botão Recolher envio do mês'); pg.click('[data-a=st-recolher]'); pg.fill('#srm','Revisão geral'); pg.click('[data-a=stp-recolher-ok]')
    ok(pg.evaluate("stLanc('E1','2026-11').st")=='rascunho','mês recolhido')
    # analista reabre outubro (aprovado)
    pg.select_option('#role','analista'); pg.click('.tabs >> text=Equipe'); pg.select_option('#mes','2026-10'); pg.click('[data-a=stp-abrir][data-id=E3]')
    ok(pg.locator('[data-a=stp-reabrir]').count()==1,'analista pode reabrir prestação aprovada')
    pg.click('[data-a=stp-reabrir]'); pg.fill('#srm','Rubrica errada'); pg.click('[data-a=stp-recolher-ok]')
    ok(L(pg,'2026-10')[1]=='devolvido','outubro reaberto como devolvido')
    pg.select_option('#role','coord'); pg.click('.tabs >> text=Equipe'); pg.select_option('#mes','2026-10'); pg.click('[data-a=stp-abrir][data-id=E3]'); pg.locator('[data-a=stp-salvar]').first.click(); pg.wait_for_timeout(100)
    l=L(pg,'2026-10'); ok(l[2]==nid and l[3]=='V2','outubro corrigido vai ao novo centro de custo')
    # mês travado: setembro não recolhe nem reabre
    pg.select_option('#role','analista'); pg.click('.tabs >> text=Equipe'); pg.select_option('#mes','2026-09'); pg.click('[data-a=stp-abrir][data-id=E3]')
    ok(pg.locator('[data-a=stp-reabrir]').count()==0,'mês travado não reabre')
    b.close()
print('ERRS',errs)
