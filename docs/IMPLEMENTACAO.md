# Plano de implementação — Gestão de Projetos e Parcerias (React + TypeScript + Tailwind + PostgreSQL/Supabase)

Versão de 30/11/2026. Este documento diz **como** construir o que `ESPECIFICACAO.md` diz **o quê**. Ele foi escrito para ser executado por outro modelo (ou pessoa) **fase por fase, sem precisar adivinhar**. Quando algo aqui não bastar, a regra é: **parar e perguntar ao dono do produto**, nunca inventar regra de negócio.

Ordem de autoridade em caso de conflito: `ESPECIFICACAO.md` → este documento → protótipo → `DECISOES.md`.

---

## 1. Decisões fixadas (não reabrir sem o dono do produto)

| Tema | Decisão |
| --- | --- |
| Convivência com o portal | **App React separado**. O portal atual (JavaScript puro em `public.app_code`, servido pela Vercel) **não é alterado**, exceto por um link de menu (tarefa P0.9). |
| Banco | **Mesmo projeto Supabase** do portal: `sipoc-processos` (ref `tikjkwfedlsempnyigkm`, região sa-east-1, Postgres 17). Tabelas do módulo no **esquema `projetos`**, relacionais. O módulo **só lê** dados do portal, por visões. |
| Login | Supabase Auth do próprio projeto (os mesmos usuários do portal). |
| Homologação | **Ainda não decidida.** Até decidir: desenvolvimento local com Supabase CLI (`supabase start`). Antes da 1ª entrega em produção é obrigatório existir homologação (branch do plano Pro ou 2º projeto gratuito). |
| Ordem das fases | Base (cadastro + orçamento) → dinheiro (lançamentos, prestação, arquivos, equipe) → execução física (atendidos, calendário) → fechamento. |
| Linguagem | **TypeScript em modo estrito** (não JavaScript). |
| Visual | Tailwind CSS seguindo o protótipo (seção 6). |

## 2. Pilha e versões

Fixe as versões no `package.json` (sem `^`) e atualize só de propósito.

| Camada | Ferramenta |
| --- | --- |
| Build | Vite (última estável), Node 22 LTS, gerenciador **pnpm** |
| UI | React 19, React Router 7 (modo biblioteca, rotas em código) |
| Estado do servidor | TanStack Query 5 (cache, revalidação, mutações com invalidação) |
| Formulários | react-hook-form + zod (`@hookform/resolvers`) |
| Banco/API | `@supabase/supabase-js` 2; tipos gerados por `supabase gen types typescript --schema projetos,public` em `src/lib/database.types.ts` |
| Estilo | Tailwind CSS 4 com tokens da seção 6; ícones `lucide-react` |
| Datas | `date-fns` + `date-fns/locale/pt-BR`; fuso `America/Sao_Paulo` |
| Testes | Vitest + Testing Library (unidade/componente); **pgTAP** via `supabase test db` (regras e RLS); Playwright (ponta a ponta) |
| Qualidade | ESLint (`typescript-eslint` strict + `react-hooks`), Prettier, `tsc --noEmit` |
| CI | GitHub Actions: lint, tipos, unidade, `supabase test db`, Playwright, build |
| Hospedagem | Vercel (projeto novo `gestorprojetos`) |

## 3. Proteções contra erros críticos (obrigatórias)

1. **TypeScript estrito**: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`. Proibido `any` e `@ts-ignore` (lint falha). Use `unknown` + zod na fronteira.
2. **O banco é a última linha de defesa.** Toda regra crítica existe **no Postgres**, não só na tela:
   - RLS ligada em **todas** as tabelas do esquema `projetos`, sem exceção; nenhuma política `using (true)`.
   - Gravações com várias etapas ou com regra de negócio (lançar, enviar/aprovar prestação, remanejar, travar mês, salvar prestação da equipe) são **funções SQL (`rpc`)**, chamadas pelo front. O front nunca grava diretamente nessas tabelas.
   - Restrições (`check`, `unique`, FK, `not null`) e gatilhos para: mês travado, centro de custo bloqueado, saldo de rubrica, vagas da equipe, documentos obrigatórios no envio, estados válidos (máquina de estados).
3. **Dinheiro**: `numeric(14,2)` no banco; no TypeScript, **centavos inteiros** (`type Centavos = number & {__brand:'Centavos'}`), convertidos só em `src/lib/dinheiro.ts`. Proibido somar `number` de reais em ponto flutuante.
4. **Meses**: `date` no dia 1 (`2026-11-01`) no banco; no front, tipo `Mes = '2026-11'` com funções em `src/lib/mes.ts`.
5. **Nada é apagado**: sem `delete` nas tabelas de negócio; usar `ativo`/`situacao` + histórico. Gatilho genérico de auditoria (`projetos.auditoria`) grava quem, quando, antes e depois.
6. **Chave de serviço** (`service_role`) e segredos de destinos de arquivo **nunca** no front; só em Edge Functions.
7. **Migrações só para frente**: nunca editar migração já aplicada; cada mudança é uma nova migração com teste pgTAP.
8. **Teste antes de entregar**: cada regra da especificação tem teste pgTAP (banco) e, quando há tela, um teste Playwright equivalente ao do protótipo. Pull request não entra sem CI verde.
9. **Tipos gerados**: após qualquer migração, regenerar `database.types.ts` no mesmo commit.
10. **Erros visíveis e em português**: funções SQL levantam `raise exception` com mensagem pronta para o usuário (`using errcode='P0001'`); o front mostra a mensagem como no protótipo (`alert bad`).

## 4. Arquitetura e integração com o portal

- **Endereço**: o ideal é o módulo responder no **mesmo domínio do portal** (ex.: `portal.exemplo.com.br/projetos`) por *rewrite* da Vercel. Assim a sessão do Supabase (guardada no navegador por domínio) é compartilhada e o usuário não loga de novo. Se não for possível, o módulo fica em domínio próprio e pede login uma vez (mesmo usuário e senha). → pendência I1.
- **Leitura do portal (somente leitura)**, por visões no esquema `projetos` com `security_invoker = on`:
  - `projetos.v_usuarios`: `auth_id`, `nome` (`data->>'nome'`), `email`, `papel` (`Administrador`/`Diretor`/vazio), `ativo`.
  - `projetos.v_lotacoes`: uma linha por lotação de `usuarios.data->'lotacoes'` (`unidade`, `depto`, `subsetor`, `cargo`).
  - `projetos.v_unidades` e `projetos.v_departamentos`: de `cadastros` id `unidades` (`itens[]`, com `departamentos`).
  - `projetos.v_cargos_portal`: de `cadastros` id `funcoes`.
  O portal guarda tudo em JSON: as visões isolam o módulo dessa forma. **Se o portal mudar o JSON, só as visões mudam.**
- **"Empresa"** = unidade do portal (`cadastros.unidades`). Projeto tem `unidade_id` (texto, o `id` do item). **"Setor"** = departamento/subsetor. Não existe "grupo" no portal: o módulo usa os próprios **perfis** (seção 3 da especificação).
- **Permissões**: tabelas do módulo `funcoes` (catálogo, semeado por migração), `perfis`, `perfil_funcoes`, `usuario_perfis (auth_id, perfil_id)`, `usuario_projetos`. Função SQL `projetos.tem_funcao(p_codigo text, p_projeto uuid) returns boolean` (security definer, `search_path` fixo), usada por **todas** as políticas RLS e RPCs. Papel `Administrador` do portal recebe o perfil Administrador do módulo automaticamente (regra na visão/função).
- **Arquivos**: Edge Function `arquivos` recebe o envio, aplica o nome padrão, grava no destino principal (+ cópia) e devolve o registro em `projetos.arquivos`. Abrir/baixar: Edge Function gera **link assinado de curta duração** após checar `tem_funcao`. Na fase 1 só o destino **Supabase Storage** (bucket privado `projetos`); Drive e S3 entram na fase 2b.

## 5. Estrutura do repositório

```
app/                         aplicação React (pnpm)
  src/
    main.tsx  rotas.tsx
    lib/        supabase.ts database.types.ts dinheiro.ts mes.ts nomeArquivo.ts imagem.ts erros.ts
    ui/         componentes visuais genéricos (seção 6)
    layout/     Shell (barra lateral, topo, trilha, painel de resumo)
    acesso/     sessão, usuário atual, hook usePode(codigo)
    modulos/
      projetos/ orcamento/ lancamentos/ prestacao/ equipe/ atendidos/ calendario/ auditoria/ patrimonio/ admin/
        (cada um: api.ts  hooks.ts  schemas.ts  telas/  componentes/  *.test.ts)
  e2e/                       testes Playwright (um arquivo por fluxo; reaproveitar os roteiros de prototipo/testes)
supabase/
  migrations/                AAAAMMDDHHMM_descricao.sql
  tests/                     pgTAP: uma pasta por módulo
  functions/                 Edge Functions (arquivos, relatorios)
  seed.sql                   dados fictícios iguais aos do protótipo
docs/  prototipo/            (já existem)
.github/workflows/ci.yml
```

Regras: nomes de domínio em português (`lancamento`, `rubrica`, `itemOrcamento` — na tela "centro de custo"); código genérico em inglês do ecossistema (hooks, props). Um módulo não importa telas de outro; compartilha só `lib/`, `ui/`, `acesso/`.

## 6. Padrão visual (Tailwind)

Tokens (em `@theme` do Tailwind), copiados do protótipo (`prototipo/fonte/a_head.html`):

| Token | Valor | Token | Valor |
| --- | --- | --- | --- |
| `bg` | `#f3f6f9` | `accent` | `#004791` |
| `surface` | `#ffffff` | `accent-soft` | `#dce8f6` |
| `surface-2` | `#f0f3f6` | `ok` / `ok-bg` | `#17723a` / `#e1f4e8` |
| `ink` | `#17212b` | `warn` / `warn-bg` | `#8a5a00` / `#fff1d0` |
| `muted` | `#5b6b7a` | `bad` / `bad-bg` | `#a4262c` / `#fde4e4` |
| `line` | `#d9e0e7` | `info` / `info-bg` | `#2a6db5` / `#e2eefb` |
| `side` | `#0c2340` | `side-2` | `#13335a` |
| `side-tx` | `#c9d6e6` | `side-mut` | `#7f95b2` |

Fonte: pilha do sistema (`system-ui, Segoe UI, Roboto`), 15 px, entrelinha 1,45. Raio: cartões 14 px, botões 10 px, pílulas 99 px. Sombra de cartão `0 1px 3px #10223a12`.

Componentes de `ui/` (cada um com teste e exemplo): `Botao` (padrão, primário, perigo, pequeno), `Cartao`, `Pilula` (ok/warn/bad/info), `Kpi`, `Alerta`, `Modal`, `Tabela`, `Campo` (rótulo + erro), `Selecao`, `Etapas` (círculos numerados), `Abas`, `Chip`, `BarraProgresso`, `ValorMascarado` (R$ ••••• sem `ver_valores`), **`Anexador`** (escolher arquivo → categoria → **Enviar**; arquivo escolhido e não enviado bloqueia o salvar), **`PlanilhaOrcamento`** (colunas fixas, rolagem horizontal, ampliar em tela cheia). Layout: `Shell` com barra lateral agrupada (Gestão, Execução, Controle, Administração), topo com busca e usuário, trilha, painel "Resumo do projeto" em telas ≥ 1280 px.

Regra: **a tela React deve ficar visualmente equivalente à do protótipo**; diferenças só com aprovação.

## 7. Fases, tarefas e critérios de aceite

Cada fase termina com: CI verde, demonstração ao dono do produto em homologação (ou local, até existir homologação), atualização de `ESPECIFICACAO.md`/`HISTORICO.md` se algo mudou. **Uma fase por vez; uma tarefa por pull request.**

### P0 — Preparação (sem tela de negócio)

| # | Tarefa | Pronto quando |
| --- | --- | --- |
| P0.1 | Criar `app/` (Vite + React + TS estrito + Tailwind com tokens), ESLint, Prettier, Vitest, Playwright | `pnpm lint && pnpm typecheck && pnpm test` passam |
| P0.2 | `supabase init`; migração inicial: esquema `projetos`, extensão `pgtap` (teste), tabela `auditoria` + gatilho genérico | `supabase db reset` local sem erro |
| P0.3 | Visões do portal (seção 4) | pgTAP confirma colunas e que o módulo não consegue gravar no `public` |
| P0.4 | Acesso: `funcoes` (semear o catálogo inteiro da especificação, inclusive `staff_*`), `perfis`, `perfil_funcoes`, `usuario_perfis`, `usuario_projetos`, `tem_funcao()` | pgTAP: usuário sem função não lê/grava; Administrador do portal vira administrador do módulo |
| P0.5 | `lib/`: dinheiro, mês, nome de arquivo (regra da especificação 4.8, com testes dos exemplos), redução de imagem com EXIF, erros | testes de unidade cobrindo os exemplos do protótipo |
| P0.6 | `ui/` e `Shell` com os tokens | página de vitrine dos componentes; comparação visual com o protótipo aprovada |
| P0.7 | Login (Supabase Auth), sessão, `usePode()`, rota protegida, seletor de projeto | Playwright: entra, sai, perfil sem função não vê a aba |
| P0.8 | CI no GitHub Actions; projeto na Vercel; variáveis `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` | PR roda tudo; *preview* da Vercel abre o login |
| P0.9 | Link "Gestão de Projetos e Parcerias" no menu do portal (alteração mínima em `app_code`, com backup antes, como o portal já faz) | Do portal, um clique abre o módulo |
| P0.10 | Decidir e criar homologação (pendência I2) | Migrações aplicadas em homologação pelo CI |

### F1 — Base: projeto, plano de trabalho, orçamento, acessos

| # | Tarefa | Pronto quando |
| --- | --- | --- |
| F1.1 | Tabelas e RPCs de projeto e etapas (elaboração, parametrização, execução, encerramento), versões e histórico | pgTAP das transições; concluir etapa exige o checklist da especificação 4.1 |
| F1.2 | Telas: lista de projetos (ativos/inativos), cadastro em etapas, dados do recebimento, contas, critérios da auditoria | equivalente ao protótipo (aba Cadastro) |
| F1.3 | Plano de trabalho: ações (tipos), metas, indicadores | equivalente à aba Plano de trabalho |
| F1.4 | Orçamento: rubricas de despesa e de receita (com código), centros de custo e de receita (com código; mensal/único/personalizado), rendimentos, bloqueio de centro de custo, trava de mês, remanejamento, nova versão ao alterar em execução | pgTAP: trava, bloqueio, item abaixo do já lançado, versão; tela = planilha do protótipo com ampliação |
| F1.5 | Item de mão de obra (somente o **cadastro** do item: cargo, quantidade, contrato, carga horária, componentes com presta contas/documento/obrigatório, funções, ações) e cálculo do valor mensal | valor mensal = quantidade × (salário + encargos + benefícios), testado em SQL e no front |
| F1.5a | Catálogos da empresa: documentos comprobatórios, componentes de mão de obra e modelos de cargo (tabelas `catalogo_*` e `modelos_cargo*`, função `catalogo_edit`, tela Administração → Catálogos, sugestões nos formulários, inclusão de novo ao salvar, cópia no centro de custo, inativar) | pgTAP: só `catalogo_edit` inclui; nome fora do catálogo recusado para os demais; alterar o catálogo não muda centro de custo existente; tela = protótipo |
| F1.6 | Administração de acessos: usuários do portal, perfis e funções, escopo por projeto, histórico | equivalente à tela Acessos; toda alteração registrada |
| **Portão F1** | Totais do orçamento iguais à planilha real de 1 projeto; cada perfil vê só o permitido (inclusive pela API) | |

### F2 — Dinheiro e arquivos (subfases na ordem)

- **F2a Lançamentos e prestação mensal**: lançamento (rascunho, lançado, aprovado, devolvido), documentos exigidos do item, cotações (3 orçamentos, justificativa, dispensa pelo item, cotação por medição), saldo da rubrica, análise e parecer, prestação do mês (enviar/aprovar), prestadores e avaliação, relatório mensal em texto.
- **F2b Arquivos**: Edge Function de envio (nome padrão, imagem reduzida já no navegador, destino principal + cópia), links assinados, tela de destinos (Storage, Drive, S3) com teste de conexão, ZIP de comprovantes.
- **F2c Equipe (staff)**: pessoas nas vagas, documentos pessoais protegidos (`staff_dados`, senha/registro — no sistema real a "senha" vira **reautenticação** do usuário), prestação mensal por pessoa (situação, valores, documentos programados, líquido, outros ganhos, encargos), lançamento automático com o **salário líquido**, envio/análise por pessoa.
- **F2d Prestação por ação e relatório de execução** (PDF na Edge Function `relatorios`).
- **F2e Importação e exportação (Excel, seção 4.9 da especificação)**: exportação por visões `exp_*` (uma por aba, colunas estáveis e versionadas); importação em **área de preparação**: o arquivo vai para o Storage, uma Edge Function lê o .xlsx (biblioteca de leitura no servidor, nunca macro nem fórmula), grava as linhas em `importacao_linhas`, e uma função do banco valida tudo **dentro de uma transação desfeita ao final** (simulação), devolvendo erros por aba/linha; a confirmação roda a mesma função de verdade, numa transação só. Modo atualizar: confere a chave (`projetos.chave`), grava `importacao_copias` antes e respeita as mesmas travas do banco (aprovado, mês travado). Pronto quando: ida e volta sem perda (exportar → importar como novo → exportar dá o mesmo conteúdo), as recusas do teste `imp_t.py` do protótipo valem também pela API, e só `proj_importar` importa.
- **Portão F2**: saldos iguais ao financeiro em 1 mês real; arquivos chegam ao destino e abrem pelo link; folha real de 1 mês prestada pela tela Equipe.

### F3 — Execução física
Atendidos (categorias, dados e documentos protegidos com registro de acesso), turmas e vagas, inscrições, saídas e transferências, calendário (aulas, eventos, remarcação), presença e notas, acompanhamento (professor, psicologia, pedagogia), profissionais das ações vindos da equipe. **Portão**: log de acesso completo; status dos atendidos correto.

### F4 — Fechamento
Auditoria (critérios, notas, divergências, indicador), patrimônio (unificado com `ativos_*` do portal — exige análise das tabelas `ativos_bens` antes), encerramento, relatórios e indicadores, avisos no sistema e por e-mail. **Portão final**: relatório e ZIP aceitos; liberação para produção.

## 8. Como lidar com mudanças (o projeto ainda vai mudar)

1. Pedido novo → primeiro no **protótipo** e na **especificação** (com o dono do produto), depois no código. O código nunca é a primeira versão de uma regra nova.
2. Toda mudança de banco é **migração nova** + teste pgTAP + tipos regenerados.
3. Mudança que afeta fase já entregue entra como tarefa própria (`Fx.y-mudanca-nome`), com critério de aceite.
4. Funcionalidade grande e incompleta fica atrás de uma **chave de liga/desliga** (`projetos.recursos (codigo, ligado)`), para não bloquear entregas.
5. Registrar em `HISTORICO.md` o pedido e em `DECISOES.md` a decisão.

## 9. Como pedir cada tarefa ao modelo executor

Modelo de mensagem (uma tarefa por vez):

> Leia `CLAUDE.md`, `docs/IMPLEMENTACAO.md` (seções 1 a 6) e a parte da `docs/ESPECIFICACAO.md` citada na tarefa. Execute a tarefa **F1.4** do `IMPLEMENTACAO.md`. Use o protótipo (`prototipo/fonte/`, função X) como referência de comportamento. Siga as proteções da seção 3. Ao terminar: rode lint, tipos, testes de unidade, `supabase test db` e Playwright; abra um pull request com o que foi feito, como testar e o que ficou em aberto. Se a especificação não responder a alguma dúvida de regra de negócio, pare e pergunte.

Revisão (por outro modelo ou pessoa) antes de aceitar: as regras estão no banco? Há teste pgTAP para cada uma? A tela bate com o protótipo? Algum `any`, `delete` ou chave secreta no front?

## 10. Pendências para começar

| # | Pendência | Bloqueia |
| --- | --- | --- |
| I1 | Domínio do portal na Vercel e se o módulo pode ficar em `/projetos` no mesmo domínio | P0.8 (login compartilhado) |
| I2 | Homologação: plano Pro com branch ou 2º projeto gratuito | P0.10 e qualquer entrega em produção |
| I3 | Acesso da equipe de desenvolvimento ao time da Vercel e ao GitHub (quem revisa e aprova PR) | P0.8 |
| I4 | Planilha real de orçamento de 1 projeto e folha de 1 mês (para os portões) | Portões F1 e F2 |
| I5 | Confirmar que "empresa" = unidade do portal e "setor" = departamento/subsetor | P0.3 |
| I6 | Itens 13 a 15 da seção 9 da especificação (equipe) | F2c |
