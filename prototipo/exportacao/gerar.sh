#!/bin/bash
# Gera a planilha de exportação de exemplo (layout v0.1) a partir dos dados do protótipo.
# Requisitos: python3 com playwright e openpyxl. Saída: prototipo/exportacao/exportacao-prototipo-v0.1.xlsx
set -e
cd "$(dirname "$0")"
../construir.sh >/dev/null
python3 - <<'PY'
import sys,json,os
sys.path.insert(0,'../testes')
from _base import HTML,entrar
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.goto(HTML);entrar(pg,'adm');pg.click('[data-a=abrir] >> nth=0')
    json.dump(pg.evaluate(open('extrai.js').read()),open('/tmp/exp_dados.json','w'),ensure_ascii=False)
PY
sed -e "s#/tmp/exp/dados.json#/tmp/exp_dados.json#; s#/tmp/exp/exportacao-prototipo-v0.1.xlsx#exportacao-prototipo-v0.1.xlsx#" monta.py | python3 -
