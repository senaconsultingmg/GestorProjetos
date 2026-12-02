# GestorProjetos — contexto para quem continuar o trabalho

Módulo **Gestão de Projetos e Parcerias** (antes "Projetos e Obras") do Portal Processos (Sena Consulting). Estado em 01/12/2026: **especificação e protótipo em validação com o dono do produto; código do sistema real ainda não iniciado.** O próximo passo é a fase **P0 — Preparação** de `docs/IMPLEMENTACAO.md`; as pendências para começar estão na seção 10 dele.

## Leia nesta ordem antes de qualquer mudança

1. `docs/ESPECIFICACAO.md` — especificação completa. **É a fonte da verdade**: onde divergir do protótipo, vale ela.
2. `docs/DECISOES.md` — decisões tomadas, regras que surgiram da prática, preferências do dono do produto e o que está em aberto.
3. `docs/IMPLEMENTACAO.md` — **como** construir: pilha, proteções obrigatórias, integração com o portal, estrutura, padrão visual, fases com tarefas e critérios de aceite. Para executar uma tarefa, siga a seção 9 dele.
4. `docs/HISTORICO.md` — linha do tempo dos pedidos: explica por que cada regra existe e o que já foi recusado.
5. `prototipo/projetos-e-obras.html` — protótipo navegável (abra no navegador; troque o perfil em "Ver como"). Mostra o comportamento esperado de cada tela.

## Estrutura

```
docs/                     especificação, plano de implementação, decisões, histórico
prototipo/
  projetos-e-obras.html   gerado por construir.sh — não edite à mão
  fonte/                  código do protótipo, concatenado nesta ordem:
    a_head.html             estilos e esqueleto (barra lateral, topo)
    b_data.js               catálogo de funções, perfis, usuários e dados de exemplo
    c_logic.js              regras: saldos, cotações, documentos exigidos, nomes de arquivo, imagens
    d_views.js              telas (abas do projeto, orçamento, administração)
    e_forms.js              formulários (lançamento, item do orçamento, atendidos…)
    g_staff.js              equipe (staff): item de mão de obra, pessoas, prestação mensal
    h_login.js              login simulado: entrar, primeiro acesso, bloqueio, sair
    i_catalogo.js           catálogos da empresa: documentos, componentes de mão de obra, modelos de cargo
    j_rescisao.js           desligamento, prestação da rescisão e lista de desligados
    k_planilha.js           exportação e importação do projeto em Excel (layout normalizado v0.2), leitor/gerador de .xlsx
    l_exemplos.js           projetos de exemplo P3–P5 (derivados do P1) e dados completos da Horta (P2, encerrado)
    m_compartilhado.js      teste com várias pessoas: dados salvos no claude.ai (capacidade db da página publicada)
    f_actions.js            eventos (cliques, mudanças, envio de arquivos)
    z_tail.html
  construir.sh            junta a fonte e confere a sintaxe
  testar.sh               constrói e roda todos os testes; sai com erro se algum falhar
  testes/                 testes de navegador (Playwright, Python); _base.py resolve os caminhos
  exportacao/             planilha de exemplo v0.1 (antiga, para leitura); o layout oficial é o v0.2 gerado pelo botão Exportar
```

## Pilha alvo
React + TypeScript + Tailwind + PostgreSQL no Supabase, dentro do Portal Processos e com o mesmo login; cadastros de empresas, usuários, grupos, setores e papéis vêm do portal (seção 2.1). Regras críticas (saldos, travas de mês, permissões, cotações, documentos obrigatórios, vagas da equipe) também no banco (RLS, restrições, funções), não só na tela.

## Vocabulário
Na tela: **rubrica de despesa** (no código `verba`), **centro de custo** (no código `item`), **rubrica de receita** e **centro de receita**. Os nomes internos do protótipo não foram renomeados de propósito; no sistema real use `rubricas` e `itens_orcamento`.

## Como trabalhar
- Português do Brasil em tudo que o usuário vê, nas mensagens e nos commits.
- Mudou comportamento? Na mesma mudança: edite `prototipo/fonte/`, rode `prototipo/testar.sh`, atualize `docs/ESPECIFICACAO.md`, `docs/DECISOES.md` (se for decisão) e acrescente uma linha em `docs/HISTORICO.md`.
- Ideia nova do dono do produto: analise e responda; **implemente só quando ele mandar**.
- O protótipo simplifica de propósito: dados em memória (no protótipo **publicado**, salvos no armazenamento da página no claude.ai e compartilhados entre os testadores; botão "Reiniciar dados de teste" em Acessos), só nomes de arquivos, senha fixa `1234` nas áreas protegidas, hoje = 23/11/2026. Não leve essas simplificações para o sistema real.
- Nada é apagado de verdade nos dados do negócio (histórico e log de acesso); seção 6 da especificação.
- Commits terminam com as linhas de coautoria combinadas na sessão.

## Rodar
```
pip install playwright && playwright install chromium   # uma vez; precisa também de node
./prototipo/testar.sh                                    # constrói e testa tudo
```

## Onde mais existe material (e o que vale)
- Protótipo publicado como artifact no claude.ai (mesmo HTML deste repositório).
- Havia uma cópia da especificação no Claude Docs; ela **não é mais atualizada**. Vale a deste repositório.
