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
def leg(pg,k): return int(pg.locator('[data-ciclo='+k+'] b').inner_text())
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':1000})
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(HTML); entrar(pg,'coord'); pg.click('[data-a=abrir] >> nth=0'); pg.click('.tabs >> text=Equipe')
    # painel do ciclo
    ok(pg.locator('.ciclo .cbar').count()==1,'barra do ciclo ao lado do mês')
    n=pg.evaluate("D.equipe.filter(p=>stAtiva(p,'2026-11')).length"); tot=sum(leg(pg,k) for k in ['sem','pre','pro','env','dev','apr'])
    ok(tot==n and 'Ciclo de Novembro/2026: %d pessoa(s)'%n in pg.inner_text('.ciclo'),'legenda soma as %d pessoas'%n)
    env0=leg(pg,'env')
    # envio individual: Marta
    pg.click('[data-a=stp-abrir][data-id=E3]'); pg.locator('[data-a=stp-salvar][data-env]').click()
    ok('Para enviar, complete' in pg.inner_text('#le'),'Salvar e enviar recusa prestação incompleta')
    up(pg,'#sft','e1','#sfi','fgts.pdf'); up(pg,'#sft','d1','#sfi','ponto.pdf'); pg.fill('#spliq','653.60'); pg.fill('#spout','171.60'); pg.fill('#spenc','128.40')
    pg.locator('[data-a=stp-salvar]').first.click()
    ok(pg.locator('[data-a=st-enviar-um][data-id=E3]').count()==1,'botão Enviar na linha da pessoa pronta')
    outros=pg.evaluate("D.equipe.filter(p=>p.id!=='E3'&&stLanc(p.id,'2026-11')).map(p=>stLanc(p.id,'2026-11').st).join()")
    pg.click('[data-a=st-enviar-um][data-id=E3]')
    ok(pg.evaluate("stLanc('E3','2026-11').st")=='lancado','Marta enviada sozinha')
    ok(pg.evaluate("D.equipe.filter(p=>p.id!=='E3'&&stLanc(p.id,'2026-11')).map(p=>stLanc(p.id,'2026-11').st).join()")==outros,'as demais não mudaram')
    ok(leg(pg,'env')==env0+1,'ciclo mostra +1 enviada')
    pg.screenshot(path=SHOTS+'/ciclo.png')
    # desligar (PJ)
    oc=pg.evaluate("stOcupI('I6')")
    pg.click('[data-a=st-desligar][data-id=E1]'); pg.click('[data-a=st-des-ok]'); ok('tipo de desligamento' in pg.inner_text('#le'),'tipo obrigatório')
    pg.fill('#dsd','2026-11-20'); pg.select_option('#dst','encerr'); pg.fill('#dsm','Fim do contrato de prestação de serviços'); pg.click('[data-a=st-des-ok]')
    ok(pg.evaluate("D.equipe.find(p=>p.id==='E1').deslig")=='2026-11-20','desligamento registrado')
    ok(pg.evaluate("stOcupI('I6')")==oc-1,'vaga liberada')
    t=pg.inner_text('#app'); i=t.find('Desligados'); ok(i>0 and 'Sem prestação' in t[i:],'lista de desligados no fim da aba')
    ok(pg.locator('[data-a=stp-abrir][data-id=E1]').count()==1,'ainda presta contas do mês do desligamento')
    # rescisão PJ
    pg.click('[data-a=rs-abrir][data-id=E1]'); ok('Distrato' in pg.inner_text('.mb') and pg.locator('#rsf').count()==0,'PJ: distrato, sem FGTS')
    pg.fill('#rsd','2026-11-22'); pg.fill('#rsb','1000'); pg.fill('#rsx','0'); pg.fill('#rsl','900'); pg.locator('[data-a=rs-salvar]').first.click()
    ok('líquido deve ser' in pg.inner_text('#le'),'confere líquido = verbas − descontos')
    pg.fill('#rsl','1000'); up(pg,'#rst','rs_distrato','#rsfi','distrato.pdf'); up(pg,'#rst','rs_comp','#rsfi','pix.pdf')
    ok('completa' in pg.inner_text('#rsfalta'),'rescisão completa')
    pg.locator('[data-a=rs-salvar][data-env]').click()
    l=pg.evaluate("(()=>{const l=stRescL('E1');return [l.st,l.valor,l.i,!!l.orig.resc,l.orig.m]})()")
    ok(l==['lancado',1000,'I6',True,'2026-11'],'lançamento da rescisão em análise no centro de custo do cargo')
    ok(pg.evaluate("stLanc('E1','2026-11')===undefined||stLanc('E1','2026-11').orig.resc!==true"),'rescisão separada da prestação mensal')
    # analista aprova e reabre
    pg.select_option('#role','analista'); pg.click('.tabs >> text=Equipe'); pg.click('[data-a=rs-abrir][data-id=E1]'); pg.click('[data-a=rs-aprovar]')
    ok(pg.evaluate("stRescL('E1').st")=='aprovado','analista aprova a rescisão')
    pg.click('[data-a=rs-abrir][data-id=E1]'); pg.click('[data-a=rs-reabrir]'); pg.fill('#srm','Falta assinatura'); pg.click('[data-a=stp-recolher-ok]')
    ok(pg.evaluate("stRescL('E1').st")=='devolvido','analista reabre a rescisão')
    # lançamento no orçamento abre a rescisão
    lid=pg.evaluate("stRescL('E1').id"); pg.evaluate("STAFF_ACT.lanc('"+lid+"')"); ok(pg.inner_text('.mb h2').startswith('Rescisão'),'lançamento abre a tela da rescisão'); pg.click('.mb [data-a=fechar]')
    # CLT
    pg.select_option('#role','coord'); pg.click('.tabs >> text=Equipe')
    clt=pg.evaluate("D.equipe.find(p=>stAtivaHoje(p)&&moDe(p).regime==='CLT').id")
    pg.click('[data-a=st-desligar][data-id="'+clt+'"]'); ok(pg.locator('#dsa').count()==1,'CLT: aviso prévio')
    pg.fill('#dsd','2026-11-21'); pg.select_option('#dst','sjc'); pg.select_option('#dsa','inden'); pg.fill('#dsm','Redução do quadro'); pg.click('[data-a=st-des-ok]')
    pg.click('[data-a=rs-abrir][data-id="'+clt+'"]'); f=pg.inner_text('#rsfalta')
    ok('TRCT' in f and 'FGTS rescisório' in f and 'ASO' in f,'CLT exige TRCT, FGTS e ASO')
    pg.click('.mb [data-a=fechar]')
    pg.click('[data-a=st-desfazer][data-id="'+clt+'"]'); pg.fill('#dsm','Registrado por engano'); pg.click('[data-a=st-desf-ok]')
    ok(pg.evaluate("D.equipe.find(p=>p.id==='"+clt+"').deslig")=='','desligamento desfeito')
    pg.screenshot(path=SHOTS+'/desligados.png',full_page=True)
    b.close()
print('ERRS',errs)
