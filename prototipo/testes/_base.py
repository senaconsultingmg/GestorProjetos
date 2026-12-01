"""Caminhos comuns dos testes do protótipo: funciona em qualquer máquina."""
import os, tempfile
AQUI = os.path.dirname(os.path.abspath(__file__))
HTML = 'file://' + os.path.abspath(os.path.join(AQUI, '..', 'projetos-e-obras.html'))
SHOTS = os.environ.get('SHOTS', os.path.join(tempfile.gettempdir(), 'shots'))
os.makedirs(SHOTS, exist_ok=True)

def entrar(pg, quem='gestor'):
    """Faz o login como administrador (conta com 'Ver como') e passa a ver o sistema como `quem`,
    o perfil que os testes antigos assumiam desde o início (gestor)."""
    pg.fill('#lgm', 'admin.do.portal@instituto.org.br'); pg.fill('#lgs', '1234'); pg.click('#lgf button[type=submit]')
    pg.wait_for_selector('#role')
    if quem != 'adm':
        pg.select_option('#role', quem)
