import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _base import HTML, SHOTS, entrar
from playwright.sync_api import sync_playwright
import openpyxl
errs=[]
def ok(c,m):
    print(('ok   ' if c else 'FALHA ')+m)
    if not c: raise AssertionError(m)
def ler(pg,arq):
    pg.click('[data-a=lista]') if pg.locator('[data-a=lista]').count() else None
    pg.click('[data-a=importar]'); pg.set_input_files('#impf',arq); pg.click('[data-a=imp-ler]'); pg.wait_for_selector('#impr .alert,#impr .err,#impr ul',timeout=10000); pg.wait_for_timeout(100)
    return pg.inner_text('#impr')
def edita(src,dst,fn):
    wb=openpyxl.load_workbook(src); fn(wb); wb.save(dst)
def acha(ws,col,val):
    h=[c.value for c in ws[1]]; j=h.index(col)
    for r in ws.iter_rows(min_row=2):
        if r[j].value==val: return r,h
COMPARA="(()=>{const a=expTabelas(PROJ.find(p=>p.id==='P1')),b=expTabelas(PROJ.find(p=>p.nome.startsWith('%s')));delete a.controle;delete b.controle;a.projeto[0].id=b.projeto[0].id='';a.projeto[0].versao=b.projeto[0].versao=0;a.projeto[0].nome=b.projeto[0].nome='';const d=Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));return d})()"
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(accept_downloads=True); pg=ctx.new_page(); pg.set_viewport_size({'width':1360,'height':950})
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(HTML); entrar(pg,'adm'); N0=pg.evaluate('PROJ.length'); pg.click('[data-a=abrir] >> nth=0')
    with pg.expect_download() as dl: pg.click('[data-a=exportar]')
    X=SHOTS+'/exp.xlsx'; dl.value.save_as(X); ok(dl.value.suggested_filename.startswith('projeto_escola_de_futebol'),'exporta: '+dl.value.suggested_filename)
    wb=openpyxl.load_workbook(X); ok(len(wb.sheetnames)==27 and wb.sheetnames[1]=='controle','27 abas (leia_me + 26 tabelas)')
    ok(wb['lancamentos'].max_row-1==pg.evaluate("D.lanc.length"),'uma linha por lançamento')
    ok([c.value for c in wb['valores_mes'][1]]==['centro_id','mes','valor'],'valores por mês normalizado')
    ok(pg.evaluate("D.log.some(x=>x.tipo==='Planilha')"),'exportação registrada no histórico')
    # importar como novo: duplicado exige confirmação
    t=ler(pg,X); ok('conferido' in t and 'mesma chave' in t,'arquivo conferido e duplicado detectado')
    pg.click('[data-a=imp-aplicar]'); ok('Confirme' in pg.inner_text('#le'),'criar outro exige confirmação')
    pg.check('#impc'); pg.click('[data-a=imp-aplicar]'); pg.wait_for_timeout(150)
    ok(pg.evaluate("PROJ.length")==N0+1,'projeto novo criado')
    ok(pg.evaluate("D.nome").startswith('Escola de Futebol Bairro Esperança (importado'),'nome do novo projeto sinaliza importação')
    ok(pg.evaluate(COMPARA%'Escola de Futebol Bairro Esperança (importado')==[],'ida e volta sem perda (todas as tabelas iguais)')
    ok(pg.evaluate("D.uid!==PROJ[0].uid"),'projeto novo tem chave própria')
    # atualizar: recusa mexer em lançamento aprovado
    def f1(wb):
        r,h=acha(wb['valores_mes'],'centro_id','I1'); 
        for row in wb['valores_mes'].iter_rows(min_row=2):
            if row[0].value=='I1' and row[1].value=='2027-01': row[2].value=900
        r,h=acha(wb['lancamentos'],'id','L1'); r[h.index('valor')].value=9999
    X2=SHOTS+'/exp2.xlsx'; edita(X,X2,f1)
    ok('conferido' in ler(pg,X2),'planilha editada no Excel é lida (com compressão)')
    pg.check('[name=impm][value=atualizar]'); pg.fill('#impmot','Ajuste do orçamento'); pg.fill('#impconf','nome errado'); pg.click('[data-a=imp-aplicar]')
    ok('Digite exatamente' in pg.inner_text('#le'),'confirmação pelo nome do projeto')
    pg.fill('#impconf','Escola de Futebol Bairro Esperança'); pg.click('[data-a=imp-aplicar]')
    ok('L1' in pg.inner_text('#le') and 'aprovado' in pg.inner_text('#le'),'lançamento aprovado não muda por planilha')
    pg.click('.mb [data-a=fechar]')
    def f2(wb):
        for row in wb['valores_mes'].iter_rows(min_row=2):
            if row[0].value=='I1' and row[1].value=='2027-01': row[2].value=900
    X3=SHOTS+'/exp3.xlsx'; edita(X,X3,f2)
    al0=pg.evaluate("PROJ[0].alunos.length"); v0=pg.evaluate("PROJ[0].ver")
    ler(pg,X3); pg.check('[name=impm][value=atualizar]'); pg.fill('#impmot','Ajuste do orçamento'); pg.fill('#impconf','Escola de Futebol Bairro Esperança'); pg.click('[data-a=imp-aplicar]'); pg.wait_for_timeout(150)
    ok(pg.evaluate("PROJ[0].verbas[0].itens[0].mensal['2027-01']")==900,'atualização aplicada')
    ok(pg.evaluate("PROJ[0].ver")==v0+1 and pg.evaluate("PROJ.length")==N0+1,'nova versão, sem projeto novo')
    ok(pg.evaluate("PROJ[0].alunos.length")==al0,'áreas fora da planilha mantidas (atendidos)')
    ok(pg.evaluate("IMPBK.length")==1,'cópia de segurança guardada')
    # restaurar
    pg.click('[data-a=lista]'); pg.click('[data-a=importar]'); pg.click('details summary'); pg.click('[data-a=imp-restaurar]'); pg.wait_for_timeout(100)
    ok(pg.evaluate("PROJ[0].verbas[0].itens[0].mensal['2027-01']")==750,'cópia de segurança restaurada')
    # arquivos com problema
    wb=openpyxl.Workbook(); wb.active.title='dados'; wb.active['A1']='x'; X4=SHOTS+'/estranho.xlsx'; wb.save(X4)
    ok('não reconhecido' in ler(pg,X4),'planilha estranha é recusada'); pg.click('.mb [data-a=fechar]')
    def f3(wb):
        r,h=acha(wb['centros'],'id','I1'); r[h.index('rubrica_id')].value='V99'
        r,h=acha(wb['valores_mes'],'centro_id','I2'); r[h.index('mes')].value='2030-01'
    X5=SHOTS+'/exp5.xlsx'; edita(X,X5,f3); t=ler(pg,X5)
    ok('impedem' in t and 'V99' in t and 'fora do período' in t,'erros por aba e linha, nada gravado'); pg.click('.mb [data-a=fechar]')
    ok(pg.evaluate("PROJ.length")==N0+1,'nada gravado com erro')
    pg.screenshot(path=SHOTS+'/imp.png')
    # permissões
    pg.select_option('#role','gestor'); ok(pg.locator('[data-a=importar]').count()==0,'gestor não importa')
    pg.click('[data-a=abrir] >> nth=0'); ok(pg.locator('[data-a=exportar]').count()==0,'gestor não exporta')
    pg.select_option('#role','coord'); ok(pg.locator('[data-a=exportar]').count()==1,'coordenação exporta')
    b.close()
print('ERRS',errs)
