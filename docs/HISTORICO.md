# Histórico de pedidos e decisões

Linha do tempo de como o protótipo e a especificação chegaram ao estado atual. Serve para quem continuar entender **por que** algo é como é, sem precisar da conversa original. O detalhe de cada regra está em `ESPECIFICACAO.md`; aqui fica o caminho.

## Novembro de 2026 — protótipo e especificação

| # | Pedido do dono do produto | O que foi feito |
| --- | --- | --- |
| 1 | Protótipo do módulo Projetos e Obras (cadastro em etapas, plano de trabalho, orçamento mensal, lançamentos, prestação, calendário, alunos, acompanhamento, auditoria, patrimônio, prestadores) | Protótipo de página única com dados fictícios e perfis de acesso |
| 2 | Imagens grandes, relatório de execução, armazenamento de arquivos | Redução de imagens no navegador mantendo EXIF; relatório por ação e período (`rel_emite`); tela de destinos de arquivo (Storage, Drive, bucket) com principal, cópia e teste de conexão |
| 3 | Planilha do orçamento ampliável e pergunta sobre a pilha | Botão "Ampliar planilha" (tela cheia); pilha definida: React + TypeScript + Tailwind + Supabase |
| 4 | Criar a especificação | `ESPECIFICACAO.md` (escopo, arquitetura, permissões, regras, modelo de dados, LGPD, fases com portões, testes, decisões) |
| 5 | Correções na especificação e pergunta sobre RM/Fluig | Seção 10: integração opcional, somente leitura |
| 6 | Atendidos e ação genérica | Categoria aluno/atendido, foto, documentos em área restrita, matrícula em várias ações; ação genérica com texto rico e anexos |
| 7 | Cotação: item com 3 orçamentos dispensa cotação no lançamento | Regra `cotDispI`/`reqCot`; exceção "cotação por medição" |
| 8 | Documentos exigidos por item (1ª versão recusada: campo de texto livre) | Lista de documentos por item: padrão NF/recibo, comprovante, foto + personalizados, cada um obrigatório ou opcional |
| 9 | Nome do arquivo muito longo | `<processo sem ano>_<ddmmaaaaHHMM>_<original>`, máx. 80 caracteres |
| 10 | Anexo: escolher arquivo → categoria → **Enviar** | Fluxo em três passos em todas as telas; arquivo escolhido e não enviado impede salvar |
| 11 | Ler/baixar anexo no navegador? Importar lançamentos por planilha com links para arquivos? | Resposta: no sistema real, link assinado (abrir e baixar). Planilha: o navegador não segue links do Excel; solução = planilha + arquivos juntos, ligados pelo nome. **Só analisado, não implementado** |
| 12 | Layout com barra lateral (referência: Portal Tripolo) | Barra lateral escura, topo com busca, trilha, etapas em círculos, painel de resumo |
| 13 | Módulo compartilhando empresas, usuários, grupos, setores e papéis do portal; continuar em outro chat | Seção 2.1 da especificação; `CLAUDE.md`, `DECISOES.md`, fonte e testes do protótipo no repositório |
| 14 | Staff: vagas no cadastro e prestação mensal | 1ª versão separada do orçamento (substituída) |
| 15 | Reformular staff ligado ao orçamento, com situação mensal (trabalhando/afastado), funções e ações | Cargo = item de mão de obra; prestação por pessoa gera lançamento no item |
| 16 | Item de mão de obra com contrato, carga horária, encargos/benefícios com documento exigido e obrigatoriedade, rubrica; documentos pessoais protegidos; prestação com líquido, outros ganhos e encargos | Estado atual (seção 4.6a). **O salário líquido vai ao orçamento.** Função `staff_dados` |
| 18 | Preparar a geração do React (Opus especifica, Sonnet executa) | Análise do portal real (JS puro em `app_code`, dados em JSON); decisões: app React separado, mesmo Supabase em esquema `projetos`, homologação a decidir, base primeiro. `IMPLEMENTACAO.md` com fases e critérios |
| 17 | Revisar o material de continuidade | Testes portáveis (`prototipo/testar.sh`), `HISTORICO.md`, especificação e `CLAUDE.md` revisados |
| 19 | Criar a página de login do protótipo para simular os acessos | Tela de entrada (`h_login.js`): e-mail + senha, contas de demonstração, senha provisória com troca no primeiro acesso, bloqueio após 5 erros, Sair, registro no histórico; "Ver como" só para administrador; teste `login_t.py` |
| 20 | Vocabulário do mercado: verba → rubrica de despesa, item → centro de custo, tipo/item de receita → rubrica/centro de receita; título "Gestão de Projetos e Parcerias"; reutilizar encargos, benefícios e documentos | Troca só nos textos da tela (nomes internos mantidos); **centro de custo contábil fundido com o item** (escolha do dono); código opcional em rubrica e centro de custo; campo "Rubrica" do cargo retirado (usa a rubrica do grupo); **catálogos da empresa** (documentos únicos, componentes, modelos de cargo) com `catalogo_edit` só para coordenador e administrador; teste `cat_t.py`. Corrigido conflito de id do "Ver como" que impedia salvar rubrica nova |
| 21 | Prestação da equipe enviada com a pessoa no cargo (rubrica) errado: após trocar o cargo, o lançamento ficou preso no cargo antigo e não havia como voltar para correção | Defeito reproduzido. Criados **Recolher para correção** (pessoa ou mês, em análise → rascunho) e **Reabrir para correção** (analista, aprovada → devolvida), com motivo e histórico; troca de cargo bloqueada com prestação em análise e, sem ela, a prestação em aberto acompanha a pessoa (centro de custo, rubrica, valores e anexos); teste `rec_t.py` |
| 22 | Enviar a prestação da equipe pessoa por pessoa; indicador do ciclo ao lado do mês (sem prestação, preenchendo, enviados, aprovados) em barras; cadastro de demitidos com prestação de contas da demissão e relação de demitidos no fim da aba | Envio individual e "enviar as prontas"; barra do ciclo com 6 situações; "Desligar" (data, tipo, aviso, motivo; desfazer); prestação de rescisão com documentos por contrato e líquido no orçamento; lista "Desligados"; teste `des_t.py` |
| 23 | Categoria Rescisão no catálogo (depósito da multa, aviso prévio indenizado, TRCT, termos de rescisão de convênio médico, odontológico e seguro, personalizáveis); cargo de mão de obra já traz do modelo os itens mensais e os de rescisão; usuário acrescenta ou retira | Aba "Rescisão" nos catálogos; itens de rescisão no cargo (do modelo ou do catálogo pelo contrato); prestação da rescisão usa a lista do cargo; teste `res_t.py` |
| 24 | Catálogo administrado inicialmente só pelo administrador, que pode dar acesso em Perfis e funções; estratégia de importação e exportação de dados (planilhas e outros sistemas) | `catalogo_edit` só no perfil Administrador; importação/exportação analisada (DECISOES, ideias) e não implementada |
| 25 | Montar uma planilha de exportação protótipo com os dados gerados, para criticar e orientar a planilha de importação | Layout v0.1 com 15 abas (Leia-me, projeto, rubricas, centros de custo, orçado e realizado por mês, lançamentos, recebimentos, plano, equipe, catálogo, modelos); cabeçalho azul = importável, cinza = calculado; publicado como Sheet; arquivo e geração em `prototipo/exportacao/` |
| 26 | Implementar importação e exportação de projetos via Excel, versão normalizada; não sobrescrever projeto existente sem confirmação (qual a prática segura?); acesso de coordenação e administração, concedível no painel | `k_planilha.js`: leitor/gerador de .xlsx sem biblioteca, layout v0.2 com 26 tabelas, ler → conferir → prévia → confirmar; criar novo (padrão) ou atualizar a origem com motivo, nome digitado, cópia de segurança e travas; restaurar cópia; funções `proj_exportar`/`proj_importar`; teste `imp_t.py` (ida e volta sem perda) |

## Lições sobre como o dono do produto trabalha

- Prefere ver funcionando no protótipo antes de discutir; responde com ajustes finos.
- Recusa simplificações do que pediu (item 8 e 14 são exemplos). Na dúvida, implemente a versão mais completa e pergunte só o que é decisão de negócio.
- Ideias novas: analisar e **só implementar quando ele mandar** (item 11).
