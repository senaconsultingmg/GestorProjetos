"""Caminhos comuns dos testes do protótipo: funciona em qualquer máquina."""
import os, tempfile
AQUI = os.path.dirname(os.path.abspath(__file__))
HTML = 'file://' + os.path.abspath(os.path.join(AQUI, '..', 'projetos-e-obras.html'))
SHOTS = os.environ.get('SHOTS', os.path.join(tempfile.gettempdir(), 'shots'))
os.makedirs(SHOTS, exist_ok=True)
