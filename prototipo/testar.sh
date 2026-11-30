#!/bin/bash
# Monta o protótipo e roda todos os testes de navegador. Sai com erro se algum teste quebrar
# (exceção Python, timeout ou erro de JavaScript na página).
# Requisitos: python3, node, pip install playwright && playwright install chromium
cd "$(dirname "$0")"
./construir.sh || exit 1
falhas=0
for t in testes/*_t.py; do
  saida=$(timeout 180 python3 "$t" 2>&1); cod=$?
  if [ $cod -ne 0 ] || echo "$saida" | grep -qE "Traceback|TimeoutError|ERRS \[.+\]|pageerror|TypeError|ReferenceError|is not defined|Cannot read"; then
    echo "FALHOU  $t"; echo "$saida" | tail -15; falhas=$((falhas+1))
  else
    echo "ok      $t"
  fi
done
[ $falhas -eq 0 ] && echo "Todos os testes passaram." || { echo "$falhas teste(s) falharam."; exit 1; }
