import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _base import HTML, SHOTS, entrar
from playwright.sync_api import sync_playwright
def F(n):return {'name':n,'mimeType':'application/pdf','buffer':b'x'}
def up(pg,sel_t,val,inp,nome):
    pg.select_option(sel_t,val); pg.set_input_files(inp,files=[F(nome)]); pg.click('button[data-a=arq-enviar][data-id='+inp[1:]+']')
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1440,'height':1000});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(HTML); entrar(pg); pg.click('[data-a=abrir]')
    # 1) coordenador cria item de mão de obra com documentos programados
    pg.select_option('#role','coord'); pg.click('.tabs >> text=Orçamento')
    pg.evaluate("itemForm('c')"); pg.select_option('#iv','V3'); pg.fill('#in','Monitores'); pg.check('#imo')
    pg.fill('#mc','Monitor(a) esportivo(a)'); pg.fill('#mq','1'); pg.select_option('#mr','Diarista'); pg.fill('#mhd','6'); pg.fill('#mhs','30'); pg.fill('#mhm','120')
    pg.fill('#mrows .mrow[data-id=sal] .mv','1400'); pg.fill('#mrows .mrow[data-id=sal] .md','Recibo de diárias')
    pg.click('[data-a=mo-add]'); r=pg.locator('#mrows .mrow').nth(1); r.locator('.mn').fill('INSS'); r.locator('.mv').fill('20'); r.locator('.mp').check(); r.locator('.md').fill('Guia do INSS')
    pg.click('[data-a=mo-add]'); r=pg.locator('#mrows .mrow').nth(2); r.locator('.mt').select_option('ben'); r.locator('.mn').fill('Alimentação'); r.locator('.mv').fill('300'); r.locator('.mob').uncheck(); r.locator('.mpr').uncheck()
    pg.click('[data-a=mo-add]'); r=pg.locator('#mrows .mrow').nth(3); r.locator('.mt').select_option('doc'); r.locator('.mn').fill('Folha de frequência')
    pg.wait_for_timeout(50); print('calc:',pg.inner_text('#mcalc'))
    pg.click('[data-a=item-salvar]'); print('sem rubrica:',pg.inner_text('#le').replace('\n',' ')[:90])
    pg.fill('#irub','3.1.3 Diaristas'); pg.click('[data-a=item-salvar]'); pg.wait_for_timeout(100); print('le2:',pg.inner_text('#le')[:300] if pg.locator('#le').count() else '', pg.inner_text('.mb h2') if pg.locator('.mb').count() else 'sem modal')
    if pg.locator('.mb textarea').count(): pg.locator('.mb textarea').first.fill('Inclusão de monitor'); pg.locator('.mb .btn.p').last.click()
    print('item:',pg.evaluate("JSON.stringify(moItens().map(i=>[i.nome,i.rub,itemOrc(i)>0,i.mo.comp.map(c=>c.tipo+':'+c.nome+':'+(c.prest?'P':'-')+(c.obrig?'O':'-')+':'+c.doc)]).slice(-1))"))
    # 2) staff: cadastrar pessoa com documento pessoal
    pg.click('.tabs >> text=Equipe'); pg.locator('.card:has(h2:text("Monitor(a) esportivo(a)")) [data-a=st-nova]').click()
    pg.fill('#sn','Lucas Mendes'); pg.fill('#sa','2026-11-02'); up(pg,'#sdt','Comprovante de endereço','#sdi','conta luz lucas.pdf'); up(pg,'#sdt','Comprovante de escolaridade','#sdi','diploma lucas.pdf')
    print('pdocs:',pg.inner_text('#sdl').replace('\n',' ')); pg.click('[data-a=st-salvar]'); print(pg.inner_text('#toast'))
    # documentos protegidos: senha + log
    pid=pg.evaluate("D.equipe.find(p=>p.nome==='Lucas Mendes').id")
    pg.click('[data-a=st-edit][data-id="'+pid+'"]'); pg.click('[data-a=stdoc-senha]'); pg.fill('#ssn','x'); pg.click('[data-a=stdoc-abrir]'); print('senha:',pg.inner_text('#le'))
    pg.fill('#ssn','1234'); pg.click('[data-a=stdoc-abrir]'); print('docs:',pg.inner_text('.mb table').replace('\n',' | ')[:200]); pg.locator('[data-a=stdoc-ver]').first.click(); pg.click('[data-a=fechar]')
    print('log:',pg.evaluate("D.logAcesso.slice(-2).map(x=>x.aluno).join(' / ')"))
    pg.select_option('#role','assist'); pg.click('.tabs >> text=Equipe'); pg.click('[data-a=st-edit][data-id="'+pid+'"]') if pg.locator('[data-a=st-edit]').count() else None
    print('assist edita?',pg.locator('[data-a=st-edit]').count(),'| func no catálogo:',pg.evaluate("FUNC.flatMap(g=>g[1]).some(f=>f[0]==='staff_dados')"))
    # 3) prestação do Lucas
    pg.click('[data-a=stp-abrir][data-id="'+pid+'"]'); print('falta:',pg.inner_text('#sfalta')[:200])
    pg.fill('#spdt','2026-11-20'); pg.fill('#spv_sal','1400'); vid=pg.evaluate("D.equipe.find(p=>p.nome==='Lucas Mendes')&&moDe(D.equipe.find(p=>p.nome==='Lucas Mendes')).comp.map(c=>c.id)")
    print('comp ids',vid); enc=vid[1]; doc=vid[3]
    pg.fill('#spv_'+enc,'280'); up(pg,'#sft','sal','#sfi','recibo diarias.pdf'); up(pg,'#sft',enc,'#sfi','guia inss.pdf')
    print('falta2:',pg.inner_text('#sfalta')); up(pg,'#sft',doc,'#sfi','frequencia.pdf')
    pg.fill('#spliq','1288'); pg.fill('#spout','0'); pg.fill('#spenc','392'); print('falta3:',pg.inner_text('#sfalta'))
    pg.click('[data-a=stp-salvar]'); print(pg.inner_text('#toast'))
    print('lanc:',pg.evaluate("(()=>{const l=stLanc('"+pid+"','2026-11');return l.id+' '+l.valor+' '+l.st+' '+l.i})()"))
    # Marta: incompleta -> completar
    pg.click('[data-a=stp-abrir][data-id=E3]'); print('marta falta:',pg.inner_text('#sfalta'))
    up(pg,'#sft','e1','#sfi','fgts.pdf'); up(pg,'#sft','d1','#sfi','ponto.pdf'); pg.fill('#spliq','653.60'); pg.fill('#spout','171.60'); pg.fill('#spenc','128.40'); pg.click('[data-a=stp-salvar]'); print(pg.inner_text('#toast'))
    print('enviar on:',not pg.locator('[data-a=st-enviar]').is_disabled()); pg.click('[data-a=st-enviar]'); print(pg.inner_text('#toast'))
    print('orc I7 nov:',pg.evaluate("realF(l=>l.i==='I7'&&mesDe(l)==='2026-11')"))
    pg.select_option('#role','analista'); pg.click('.tabs >> text=Equipe'); pg.click('[data-a=st-aprovar-todos]'); print(pg.inner_text('#toast'))
    pg.click('.tabs >> text=Orçamento'); pg.click('[data-a=cel][data-id=I7][data-m="2026-11"]'); pg.locator('.mb [data-a=lanc]').first.click(); print('abre:',pg.inner_text('.mb h2'))
    print('ERRS',errs)
