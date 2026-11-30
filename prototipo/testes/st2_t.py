from playwright.sync_api import sync_playwright
HTML='file:///home/claude/proto/obras2.html'
def F(n):return {'name':n,'mimeType':'application/pdf','buffer':b'x'}
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1440,'height':1000});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(HTML); pg.click('[data-a=abrir]'); pg.select_option('#role','assist'); pg.click('.tabs >> text=Equipe')
    print('status nov:',pg.inner_text('.card:has(h2:text("Prestação de contas da equipe")) .pill >> nth=0'))
    # Marta: completar benefício (VT) e encargo PIS
    pg.click('[data-a=stp-abrir][data-id=E3]')
    pg.fill('#spv_e2','7.60'); pg.fill('#spd_e2','2026-11-05'); pg.fill('#spv_b1','150'); pg.fill('#spd_b1','2026-11-05')
    pg.select_option('#sft','b1'); pg.set_input_files('#sfi',files=[F('vt marta.pdf')]); pg.click('button[data-a=arq-enviar]')
    pg.select_option('#sft','e2'); pg.set_input_files('#sfi',files=[F('guia pis.pdf')]); pg.click('button[data-a=arq-enviar]')
    pg.click('[data-a=stp-salvar]'); print('obs exigida:',pg.inner_text('#le').replace('\n',' ')[:120])
    pg.fill('#sob','VT menor: 3 faltas justificadas.'); pg.click('[data-a=stp-salvar]'); print(pg.inner_text('#toast'))
    print('L18:',pg.evaluate("JSON.stringify((({id,valor,st,i})=>({id,valor,st,i}))(D.lanc.find(l=>l.id==='L18')))"))
    print('enviar habilitado:',not pg.locator('[data-a=st-enviar]').is_disabled())
    # afastamento sem atestado
    pg.click('[data-a=stp-abrir][data-id=E2]'); pg.select_option('#sit','inss'); print('sit:',pg.inner_text('#sst_sit')); pg.click('[data-a=fechar]')
    pg.click('[data-a=st-enviar]'); print(pg.inner_text('#toast')); print('status:',pg.inner_text('.card:has(h2:text("Prestação de contas da equipe")) .pill >> nth=0'))
    # orçamento: realizado de novembro no item Gestor
    pg.click('.tabs >> text=Orçamento'); r=pg.evaluate("realF(l=>l.i==='I7'&&mesDe(l)==='2026-11')"); print('realizado I7 nov:',r)
    print('badge:',pg.locator('[data-a=st-ir]').first.inner_text())
    pg.click('[data-a=cel][data-id=I7][data-m="2026-11"]'); pg.wait_for_timeout(100); print('cel modal:',pg.inner_text('.mb')[:160].replace('\n',' | '))
    pg.locator('.mb [data-a=lanc]').first.click(); print('abre pessoa:',pg.inner_text('.mb h2'))
    pg.click('[data-a=fechar]')
    # + no item de mão de obra leva à equipe
    pg.click('[data-a=mais][data-id=I7][data-m="2026-11"]'); print('tab:',pg.evaluate('S.tab'))
    # analista devolve Juliana e aprova o resto
    pg.select_option('#role','analista'); pg.click('.tabs >> text=Equipe')
    pg.click('[data-a=stp-abrir][data-id=E2]'); pg.click('[data-a=stp-devolver]'); print('dev vazio:',pg.inner_text('#le'))
    pg.fill('#spar','Atestado ilegível; reenviar.'); pg.click('[data-a=stp-devolver]'); print(pg.inner_text('#toast'))
    pg.click('[data-a=st-aprovar-todos]'); print(pg.inner_text('#toast'),'| status:',pg.inner_text('.card:has(h2:text("Prestação de contas da equipe")) .pill >> nth=0'))
    pg.select_option('#role','assist'); pg.click('.tabs >> text=Equipe'); print('badge assist:',pg.inner_text('.tabs button:has-text("Equipe")'))
    pg.click('[data-a=stp-abrir][data-id=E2]'); print('parecer:',pg.inner_text('.mb .alert.bad'))
    pg.select_option('#sft','sit'); pg.set_input_files('#sfi',files=[F('atestado legivel.pdf')]); pg.click('button[data-a=arq-enviar]'); pg.click('[data-a=stp-salvar]'); print(pg.inner_text('#toast'))
    print('L17:',pg.evaluate("D.lanc.find(l=>l.id==='L17').st"))
    # prestação de contas mensal mostra os lançamentos da equipe
    pg.click('.tabs >> text=Prestação de contas'); print('pill equipe:',pg.locator('.pill:text("Equipe")').count())
    # lançamento manual em item de mão de obra bloqueado
    print('itens lanc:',pg.evaluate("(()=>{lancForm(null,'V3');const o=[...document.querySelectorAll('#li option')].map(x=>x.textContent);fechar();return o})()"))
    # orçamento: criar novo item mão de obra
    pg.select_option('#role','coord'); pg.click('.tabs >> text=Orçamento')
    pg.evaluate("itemForm('c')"); pg.select_option('#iv','V3'); pg.fill('#in','Monitores'); pg.check('#imo')
    pg.fill('#mc','Monitor(a)'); pg.fill('#mq','2'); pg.select_option('#mr','CLT'); pg.fill('#msl','1200'); pg.fill('#me','FGTS: 8%\nINSS patronal: 20%'); pg.fill('#mb','Vale-transporte: 200')
    pg.wait_for_timeout(50); print('calc:',pg.inner_text('#mcalc')); print('io:',pg.input_value('#io'),'cot oculto:',pg.eval_on_selector('#icw','e=>e.style.display'))
    pg.click('[data-a=item-salvar]'); pg.wait_for_timeout(100)
    if pg.locator('#cmd').count() or pg.locator('.mb textarea').count():
        t=pg.locator('.mb textarea').first; t.fill('Inclusão de monitores'); pg.locator('.mb .btn.p').last.click()
    print('novo item:',pg.evaluate("JSON.stringify(moItens().map(i=>[i.nome,i.mo.qtd,itemOrc(i)]))"))
    pg.click('.tabs >> text=Equipe'); pg.locator('[data-a=st-nova]').first.click(); print('pre:',pg.input_value('#ss'),pg.input_value('#se').replace('\n','|'))
    pg.click('[data-a=fechar]')
    pg.click('.tabs >> text=Plano de trabalho'); print('plano:',pg.locator('text=Profissionais da equipe').count())
    pg.click('.tabs >> text=Cadastro'); print('cad:',pg.locator('h3:text("Equipe (staff)")').count())
    print('ERRS',errs)
