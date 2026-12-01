import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _base import HTML, SHOTS
from playwright.sync_api import sync_playwright
errs=[]
def ok(c,m):
    print(('ok   ' if c else 'FALHA ')+m)
    if not c: raise AssertionError(m)
def login(pg,em,pw):
    pg.fill('#lgm',em); pg.fill('#lgs',pw); pg.click('#lgf button[type=submit]')
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1300,'height':900})
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(HTML)
    ok(pg.is_visible('#lgf') and not pg.is_visible('#side'),'sem sessão só aparece o login')
    pg.screenshot(path=SHOTS+'/login1.png')
    login(pg,'admin.do.portal@instituto.org.br','errada'); ok('incorretos' in pg.inner_text('#lge'),'senha errada recusada')
    login(pg,'ninguem@x.com','1234'); ok('incorretos' in pg.inner_text('#lge'),'e-mail inexistente com a mesma mensagem')
    # demonstração: usar conta
    pg.click('[data-a=lg-usar][data-id=gestor]'); ok(pg.input_value('#lgm').startswith('marcos.lima'),'conta de demonstração preenche o e-mail')
    pg.fill('#lgs','1234'); pg.click('#lgf button[type=submit]'); pg.wait_for_selector('#side')
    ok(not pg.is_visible('#vercomo'),'perfil comum não vê "Ver como"')
    ok('Marcos Lima' in pg.inner_text('#unm'),'nome na barra superior')
    ok(pg.locator('[data-a=acessos]').count()==0,'sem menu de administração')
    pg.click('#sair'); ok(pg.is_visible('#lgf') and not pg.is_visible('#side'),'Sair volta ao login')
    # bloqueio por tentativas (Paula Reis)
    for i in range(5): login(pg,'paula.reis@instituto.org.br','x'+str(i))
    ok('bloqueado' in pg.inner_text('#lge'),'bloqueio após 5 erros')
    login(pg,'paula.reis@instituto.org.br','1234'); ok('bloqueado' in pg.inner_text('#lge'),'senha certa não entra enquanto bloqueado')
    # admin: ver como, novo usuário, primeiro acesso, desbloqueio
    login(pg,'admin.do.portal@instituto.org.br','1234'); pg.wait_for_selector('#role')
    ok(pg.is_visible('#vercomo'),'administrador vê "Ver como"')
    pg.select_option('#role','coord'); ok('vendo como' in pg.inner_text('#unm'),'indica que está vendo como outro perfil')
    pg.select_option('#role','adm')
    pg.click('[data-a=acessos]'); pg.click('[data-a=user-reset][data-id=analista]')
    sp=pg.locator('.alert.info').first.inner_text().strip(); pg.click('text=Fechar') if pg.locator('text=Fechar').count() else pg.keyboard.press('Escape')
    pg.click('#sair')
    login(pg,'paula.reis@instituto.org.br','1234'); ok('incorretos' in pg.inner_text('#lge'),'senha antiga não vale após redefinição')
    login(pg,'paula.reis@instituto.org.br',sp); pg.wait_for_selector('#lgt')
    ok(pg.is_visible('#lgn'),'senha provisória exige nova senha')
    pg.fill('#lgn',sp); pg.fill('#lgc',sp); pg.click('#lgt button[type=submit]'); ok('diferente' in pg.inner_text('#lge'),'não aceita repetir a provisória')
    pg.fill('#lgn','curta'); pg.fill('#lgc','curta'); pg.click('#lgt button[type=submit]'); ok('8 caracteres' in pg.inner_text('#lge'),'senha fraca recusada')
    pg.fill('#lgn','Nova1234x'); pg.fill('#lgc','Nova1235x'); pg.click('#lgt button[type=submit]'); ok('iguais' in pg.inner_text('#lge'),'confirmação diferente recusada')
    pg.fill('#lgn','Nova1234x'); pg.fill('#lgc','Nova1234x'); pg.click('#lgt button[type=submit]'); pg.wait_for_selector('#side')
    ok('Paula Reis' in pg.inner_text('#unm'),'entra após definir a nova senha')
    pg.click('#sair'); login(pg,'paula.reis@instituto.org.br','Nova1234x'); pg.wait_for_selector('#side'); ok(True,'nova senha vale nos próximos acessos')
    pg.click('#sair')
    # usuário inativo
    login(pg,'admin.do.portal@instituto.org.br','1234'); pg.wait_for_selector('#role'); pg.click('[data-a=acessos]')
    pg.click('[data-a=user-tog][data-id=prof]'); pg.click('#sair')
    login(pg,'rodrigo.pires@instituto.org.br','1234'); ok('inativo' in pg.inner_text('#lge'),'usuário inativo não entra')
    # log de acesso
    login(pg,'admin.do.portal@instituto.org.br','1234'); pg.wait_for_selector('#role'); pg.click('[data-a=acessos]')
    pg.click('text=Histórico') if pg.locator('text=Histórico').count() else None
    t=pg.inner_text('body'); ok('Entrou no sistema' in t or 'Tentativa de entrada' in t,'entradas registradas no histórico')
    pg.screenshot(path=SHOTS+'/login2.png')
    b.close()
print('ERRS',errs)
