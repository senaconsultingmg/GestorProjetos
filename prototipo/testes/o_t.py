import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _base import HTML, SHOTS, entrar
from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1300,'height':800})
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(HTML); entrar(pg); pg.click('text=Escola de Futebol Bairro Esperança >> nth=0'); pg.click('.tabs >> text=Orçamento')
    print('main w',pg.evaluate("document.querySelector('main').offsetWidth"))
    pg.click('[data-a=orc-full]'); print('full',pg.evaluate("[document.querySelector('.gxc').getBoundingClientRect().width,document.querySelector('.gxw').getBoundingClientRect().height]"))
    pg.screenshot(path=os.path.join(SHOTS,'orcfull.png'))
    pg.keyboard.press('Escape'); print('after esc',pg.locator('.gxc.full').count())
    pg.click('[data-a=orc-full]'); pg.click('[data-a=orc-full]'); print('toggle',pg.locator('.gxc.full').count(), pg.evaluate("document.body.className"))
print(errs)
