import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _base import HTML, SHOTS, entrar
from playwright.sync_api import sync_playwright
errs=[]
def ok(c,m):
    print(('ok   ' if c else 'FALHA ')+m)
    if not c: raise AssertionError(m)
def conf(pg):
    pg.wait_for_timeout(100)
    if pg.locator('.mb textarea').count() and 'Alteração' in pg.inner_text('.mb h2'): pg.locator('.mb textarea').first.fill('Novo cargo'); pg.locator('.mb .btn.p').last.click(); pg.wait_for_timeout(100)
R=lambda pg:pg.evaluate("[...document.querySelectorAll('#mrres .rn')].map(x=>x.value)")
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':1000})
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(HTML); entrar(pg,'coord')
    # catálogo: categoria Rescisão
    pg.click('[data-a=cat]'); pg.click('[data-a=cx][data-id=res]'); t=pg.inner_text('#app')
    ok('Termo de rescisão do convênio médico' in t and 'odontológico' in t and 'seguro de vida' in t and 'multa' in t,'categoria Rescisão com os itens padrão')
    pg.click('[data-a=cat-res-novo]'); pg.fill('#kn','Termo de rescisão do vale-alimentação'); pg.select_option('#ka','clt'); pg.uncheck('#ko'); pg.click('[data-a=cat-res-salvar]')
    ok(pg.evaluate("COMPCAT.some(c=>c.tipo==='res'&&c.nome==='Termo de rescisão do vale-alimentação')&&DOCCAT.some(d=>d.nome==='Termo de rescisão do vale-alimentação')"),'novo item de rescisão no catálogo (e nos documentos)')
    # centro de custo de mão de obra: padrão por contrato
    pg.click('[data-a=lista]'); pg.click('[data-a=abrir] >> nth=0'); pg.click('.tabs >> text=Orçamento')
    pg.evaluate("itemForm('c')"); pg.select_option('#iv','V3'); pg.check('#imo')
    n=pg.evaluate("resPadrao('CLT').length"); r=R(pg)
    ok(len(r)==n and 'Termo de rescisão do vale-alimentação' in r,'CLT traz %d itens de rescisão do catálogo'%n)
    pg.select_option('#mr','PJ'); r=R(pg); ok(len(r)==2 and any('Distrato' in x for x in r),'PJ troca para distrato + comprovante')
    # modelo traz os itens; remover e acrescentar
    pg.select_option('#mmod','MD1'); r=R(pg); ok(any('seguro' in x for x in r) and len(r)==8,'modelo de cargo traz os itens de rescisão dele')
    pg.locator('#mrres tr',has_text='').filter(has=pg.locator('input[value*="seguro"]')).locator('[data-a=mo-res-rm]').click()
    pg.click('[data-a=mo-res-add]'); pg.locator('#mrres .rn').last.fill('Termo de rescisão do plano funeral')
    ok('novo' in pg.locator('#mrres .mnv').last.inner_text(),'item novo marcado')
    pg.select_option('#mr','CLT'); ok(not any('seguro' in x for x in R(pg)),'trocar contrato não desfaz o que foi ajustado')
    pg.fill('#in','Professor(a) titular'); pg.fill('#mc','Professor(a) titular'); pg.click('[data-a=item-salvar]'); conf(pg)
    it=pg.evaluate("moItens().find(i=>i.mo.cargo==='Professor(a) titular')")
    nomes=[x['nome'] for x in it['mo']['resc']]
    ok('Termo de rescisão do plano funeral' in nomes and not any('seguro' in x for x in nomes),'cargo guarda a lista ajustada')
    ok(pg.evaluate("COMPCAT.some(c=>c.tipo==='res'&&c.nome==='Termo de rescisão do plano funeral')"),'item novo entrou na categoria Rescisão')
    # pessoa, desligamento e rescisão com a lista do cargo
    pg.click('.tabs >> text=Equipe'); pg.locator('[data-a=st-nova][data-id="'+it['id']+'"]').click()
    pg.fill('#sn','Ana Lima'); pg.fill('#sa','2026-09-15'); pg.click('[data-a=st-salvar]')
    pid=pg.evaluate("D.equipe.find(p=>p.nome==='Ana Lima').id")
    pg.click('[data-a=st-desligar][data-id="'+pid+'"]'); pg.fill('#dsd','2026-11-20'); pg.select_option('#dst','sjc'); pg.fill('#dsm','Fim do projeto'); pg.click('[data-a=st-des-ok]')
    pg.click('[data-a=rs-abrir][data-id="'+pid+'"]'); t=pg.inner_text('.mb')
    ok('plano funeral' in t and 'seguro de vida' not in t and 'convênio médico' in t,'rescisão usa os itens do cargo')
    pg.click('.mb [data-a=fechar]')
    # gestor não inclui item novo
    pg.select_option('#role','gestor'); pg.click('.tabs >> text=Orçamento')
    pg.evaluate("itemForm('c','"+it['id']+"')"); pg.click('[data-a=mo-res-add]'); pg.locator('#mrres .rn').last.fill('Documento inventado')
    pg.click('[data-a=item-salvar]'); ok('não está no catálogo' in pg.inner_text('#le'),'sem catalogo_edit não inclui item de rescisão novo')
    pg.screenshot(path=SHOTS+'/res.png',full_page=True)
    b.close()
print('ERRS',errs)
