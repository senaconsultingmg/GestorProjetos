import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _base import HTML, SHOTS, entrar
from playwright.sync_api import sync_playwright
errs=[]
def ok(c,m):
    print(('ok   ' if c else 'FALHA ')+m)
    if not c: raise AssertionError(m)
def confirma(pg):
    pg.wait_for_timeout(80)
    if pg.locator('.mb textarea').count() and 'Alteração' in pg.inner_text('.mb h2'):
        pg.locator('.mb textarea').first.fill('Ajuste de orçamento'); pg.locator('.mb .btn.p').last.click(); pg.wait_for_timeout(80)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1360,'height':950})
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(HTML); entrar(pg,'adm'); pg.click('[data-a=abrir] >> nth=0'); pg.click('.tabs >> text=Orçamento')
    t=pg.inner_text('#app')
    ok('RUBRICA / CENTRO DE CUSTO' in t.upper() and '+ Rubrica de despesa' in t and '+ Centro de receita' in t,'novos nomes no orçamento')
    ok('3.3 · Mão de obra' in t,'rubrica com código na planilha')
    ok('Gestão de Projetos e Parcerias' in pg.inner_text('#side'),'novo título na barra lateral')
    # rubrica nova com código
    pg.click('[data-a=verba-nova][data-k=c]'); pg.fill('#vcod','3.9'); pg.fill('#vn','Transporte'); pg.click('[data-a=verba-salvar]'); confirma(pg)
    ok('3.9 · Transporte' in pg.inner_text('#app'),'rubrica 3.9 criada')
    # centro de custo comum com código e documento novo do catálogo
    pg.evaluate("itemForm('c')"); pg.select_option('#iv',label='3.9 · Transporte'); pg.fill('#icod','3.9.1'); pg.fill('#in','Van escolar'); pg.fill('#io','800')
    pg.click('[data-a=idoc-add]'); pg.locator('#idl .idn').last.fill('Laudo técnico'); pg.fill('#cjt','Serviço contratado por credenciamento público.')
    ok('novo' in pg.locator('#idl .mnv').last.inner_text(),'documento fora do catálogo marcado como novo')
    pg.click('[data-a=item-salvar]'); confirma(pg)
    ok(pg.evaluate("DOCCAT.some(d=>d.nome==='Laudo técnico')"),'documento novo entrou no catálogo')
    ok('3.9.1 Van escolar' in pg.inner_text('#app'),'centro de custo com código na planilha')
    # mão de obra a partir de modelo + componente novo
    pg.evaluate("itemForm('c')"); pg.select_option('#iv','V3'); pg.check('#imo'); pg.select_option('#mmod','MD1')
    ok(pg.input_value('#mc')=='Professor(a)' and pg.locator('#mrows .mrow').count()==6,'modelo de cargo preenche o cargo')
    ok(pg.input_value('#in')=='Professor(a)','nome do centro de custo vem do cargo')
    pg.click('[data-a=mo-add]'); r=pg.locator('#mrows .mrow').last; r.locator('.mn').fill('FGTS')
    ok(r.locator('.mv').input_value()=='8' and r.locator('.mp').is_checked() and r.locator('.md').input_value()=='Guia do FGTS Digital','componente do catálogo traz os padrões')
    r.locator('.mt').select_option('ben'); r.locator('.mn').fill('Auxílio-creche'); r.locator('.mv').fill('150'); r.locator('.md').fill('Recibo do auxílio-creche')
    pg.wait_for_timeout(50); ok('novo' in r.locator('.mnv').inner_text(),'componente novo marcado')
    pg.fill('#mmn','Professor(a) com creche'); pg.click('[data-a=mo-modelo-salvar]')
    ok(pg.evaluate("MODCAT.some(m=>m.nome==='Professor(a) com creche')"),'cargo salvo como modelo')
    ok(pg.evaluate("COMPCAT.some(c=>c.nome==='Auxílio-creche')&&DOCCAT.some(d=>d.nome==='Recibo do auxílio-creche')"),'componente e documento novos no catálogo')
    pg.click('[data-a=item-salvar]'); confirma(pg)
    ok(pg.evaluate("moItens().some(i=>i.mo.cargo==='Professor(a)')"),'centro de custo de mão de obra salvo')
    # cópia: mudar o catálogo não altera o cargo já criado
    pg.evaluate("compCat('FGTS').valor=9")
    ok(pg.evaluate("moItens().find(i=>i.mo.cargo==='Professor(a)').mo.comp.find(c=>c.nome==='FGTS').valor")==8,'cargo guarda cópia do catálogo')
    # tela de catálogos
    pg.click('[data-a=cat]'); t=pg.inner_text('#app'); ok('Auxílio-creche' in t and 'INSS patronal' in t,'tela de catálogos: componentes')
    pg.locator('tr',has_text='Plano de saúde').locator('[data-a=cat-tog]').click()
    ok(pg.evaluate("compCat('Plano de saúde').ativo===false"),'componente inativado')
    pg.click('[data-a=cx][data-id=docs]'); ok('Laudo técnico' in pg.inner_text('#app'),'tela de catálogos: documentos')
    ok(pg.locator('tr',has_text='Nota fiscal / recibo').locator('[data-a=cat-tog]').count()==0,'documentos padrão não podem ser inativados')
    pg.click('[data-a=cx][data-id=mod]'); ok('Professor(a) com creche' in pg.inner_text('#app'),'tela de catálogos: modelos')
    pg.screenshot(path=SHOTS+'/catalogo.png',full_page=True)
    # sem permissão: gestor
    pg.select_option('#role','gestor'); ok(pg.locator('[data-a=cat]').count()==0,'gestor não vê os catálogos')
    pg.click('[data-a=abrir] >> nth=0'); pg.click('.tabs >> text=Orçamento')
    pg.evaluate("itemForm('c')"); pg.select_option('#iv','V3'); pg.fill('#in','Apoio'); pg.check('#imo'); pg.fill('#mc','Apoio'); pg.fill('#mrows .mrow[data-id=sal] .mv','1000'); pg.fill('#mrows .mrow[data-id=sal] .md','Holerite / recibo de pagamento')
    pg.click('[data-a=mo-add]'); r=pg.locator('#mrows .mrow').last; r.locator('.mn').fill('Bônus especial'); r.locator('.mv').fill('100'); r.locator('.md').fill('Holerite / recibo de pagamento')
    ok(pg.locator('#mmn').count()==0,'gestor não salva modelo')
    pg.click('[data-a=item-salvar]'); ok('não está no catálogo' in pg.inner_text('#le'),'gestor não cadastra componente novo')
    ok(not pg.evaluate("COMPCAT.some(c=>c.nome==='Bônus especial')"),'catálogo intacto')
    pg.screenshot(path=SHOTS+'/catalogo2.png')
    # coordenador não vê o catálogo até o administrador dar a função
    pg.keyboard.press('Escape'); pg.select_option('#role','coord'); ok(pg.locator('[data-a=cat]').count()==0,'coordenador não administra o catálogo por padrão')
    ok(pg.evaluate("MODCAT.length")>0,'modelos continuam disponíveis para escolher')
    pg.select_option('#role','adm'); pg.click('[data-a=acessos]'); pg.click('[data-a=ax][data-id=perfis]'); pg.click('[data-a=perfil-edit][data-id=coord]')
    pg.check('input.pfn[value=catalogo_edit]'); pg.click('[data-a=perfil-salvar]')
    pg.select_option('#role','coord'); ok(pg.locator('[data-a=cat]').count()==1,'administrador dá a função ao coordenador em Perfis')
    b.close()
print('ERRS',errs)
