# Decisões e preferências do projeto

Registro de por que o sistema é como é. Complementa `ESPECIFICACAO.md`.

## Decisões de arquitetura
- (30/11) Módulo = app React + TypeScript estrito separado do portal (o portal é JS puro em `app_code`); mesmo projeto Supabase `sipoc-processos`, esquema `projetos`; portal lido só por visões; homologação a decidir; ordem: base → dinheiro → execução física → fechamento. Detalhes em `IMPLEMENTACAO.md`.
- Supabase (banco, login, funções de servidor); módulo dentro do Portal Processos com o mesmo login.
- Repositório `senaconsultingmg/GestorProjetos`; migrações SQL versionadas; homologação em ramificação (branch) do Supabase.
- Cadastros compartilhados com o portal: ver seção "Integração com o Portal Processos" da especificação.
- LGPD no padrão, com log de acesso a dados protegidos de atendidos; documentos de atendidos em área restrita com senha.
- Patrimônio do projeto unificado com o módulo Ativos do portal.
- Avisos no sistema agora; e-mail na fase 4. Integração RM/Fluig é fase opcional, somente leitura.

## Regras de negócio que surgiram da prática (não perder)
- **Orçamento** é planilha mensal (orçado × realizado, saldo acumulado, mês travável), com ampliação em tela cheia.
- **Vocabulário (01/12/2026):** verba → **rubrica de despesa**; item de custo → **centro de custo**; tipo de receita → **rubrica de receita**; item de receita → **centro de receita**. O centro de custo contábil foi **fundido** com o item do orçamento (sem cadastro separado). Rubrica e centro de custo têm código opcional. Nome do módulo: **Gestão de Projetos e Parcerias**. No código e no banco os nomes técnicos são `rubricas` e `itens_orcamento`.
- **Catálogos da empresa** (empresa inteira): documentos comprobatórios (lista única para lançamentos, mão de obra e categoria do anexo), componentes de mão de obra e modelos de cargo. Só coordenador e administrador (`catalogo_edit`) incluem; quem não tem só escolhe. O centro de custo guarda cópia; nada é apagado (inativa).
- **Centros de custo** definem os documentos que o lançamento deve ter: padrão Nota fiscal/recibo, Comprovante de pagamento e Foto, mais personalizados; cada um obrigatório ou opcional. Foto nem sempre é obrigatória.
- **Cotações:** compra/serviço a partir do valor mínimo exige 3 cotações ou justificativa aprovada; item com 3 cotações (ou justificativa) dispensa a cotação do lançamento, salvo "cotação por medição".
- **Nome do arquivo salvo:** `<processo sem o ano>_<ddmmaaaaHHMM>_<original>`, sem acentos, no máximo 80 caracteres, extensão mantida.
- **Imagens:** reduzidas no navegador (1600 px, JPEG 75%), preservando o EXIF; PDFs nunca são barrados.
- **Anexar:** escolher arquivo → conferir categoria → clicar em Enviar. Arquivo escolhido e não enviado impede salvar.
- **Atendidos:** categoria aluno/atendido, foto, documentos em área restrita, matrícula em várias ações; ação genérica com texto rico e anexos.
- **Acesso:** funções (catálogo) → perfis → usuários, com escopo por projeto; relatório emitido por quem tem a função `rel_emite`.
- **Equipe (staff):** o cargo é um centro de custo de mão de obra do orçamento (dentro de uma rubrica de despesa), com tipo de contrato, carga horária e componentes (salário, encargos, benefícios, documentos) que dizem o que é prestado mensalmente e qual documento é exigido (obrigatório ou não). Pessoas têm documentos pessoais protegidos (função `staff_dados`, senha, registro). A prestação mensal é feita na aba Equipe por mês → cargo → pessoa e termina com salário líquido, outros ganhos e encargos/despesas; **o salário líquido vai ao orçamento** como lançamento do item.
- **Correção da prestação da equipe:** recolher (em análise → rascunho, por quem presta contas) e reabrir (aprovada → devolvida, pelo analista), sempre com motivo e nunca em mês travado; troca de cargo só sem prestação em análise, e as prestações em aberto acompanham a pessoa.
- **Rescisão no catálogo:** categoria própria (documentos com contrato a que se aplica e obrigatoriedade); o cargo traz do modelo (ou do catálogo pelo contrato) os itens mensais e os de rescisão, e o coordenador acrescenta ou retira. Inclusão de item novo no catálogo segue `catalogo_edit`: **inicialmente só o administrador** (decisão de 01/12/2026), que pode dar a função a outros perfis em Perfis e funções; os demais escolhem do catálogo e ajustam o cargo.
- **Teste com várias pessoas (02/12/2026):** antes do React, o protótipo publicado guarda os dados no próprio claude.ai (sem tabelas no banco do portal e sem MockAPI), compartilhados entre as pessoas com acesso à página, por menos de 30 dias; todos com acesso total (perfil Administrador). Dados de partida: 5 projetos (P1 e P3 em execução, P4 em parametrização, P5 em elaboração, P2 encerrado completo). O banco definitivo nasce num projeto Supabase de homologação separado (pendência I2).
- **Importação e exportação do projeto (02/12/2026):** Excel normalizado (`GPP-PROJETO` v0.2, uma aba por tabela) por preferência do dono do produto, para compatibilidade. Importar cria projeto novo por padrão; atualizar o existente só pela mesma chave, com motivo, nome digitado, cópia de segurança e sem mexer em lançamento aprovado ou mês travado. Funções `proj_exportar` e `proj_importar`, inicialmente coordenação e administrador, concedidas em Perfis e funções.
- **Equipe — envio e desligamento:** prestação enviada por pessoa (ou todas as prontas de uma vez); barra do ciclo do mês; desligamento com tipo, aviso e motivo e prestação de rescisão própria (documentos por tipo de contrato, líquido = verbas − descontos, líquido vai ao orçamento); lista de desligados no fim da aba.
- **Armazenamento:** vários destinos (Storage, Drive, bucket), um principal e cópias, só ativados após teste de conexão; modelo de pastas com {processo},{ano},{mes},{ano-mes},{verba},{item},{acao}.
- **Login:** protótipo tem tela de entrada simulada (e-mail + senha 1234, senha provisória com troca obrigatória, bloqueio após 5 erros, Sair, registro no histórico); "Ver como" só para administrador de acessos. No sistema real o login é do Portal (mesma sessão); nada de senha guardada pelo módulo.
- **Layout:** barra lateral escura, topo com busca, trilha de navegação, etapas em círculos, painel de resumo (inspirado no Portal Tripolo).

## Como o dono do produto trabalha
- Fala português; quer relatórios curtos e que o trabalho siga de forma autônoma.
- Prefere que eu aja como engenheiro especialista: defina passos, aponte dúvidas restantes e só implemente ideias novas quando ele mandar ("analise e só implemente quando eu falar").
- Rejeita solução que simplifica demais o que pediu (ex.: documentos do item viraram lista de tipos com "obrigatório", não um campo de texto).
- Testa o protótipo e devolve ajustes finos; gosta de reduzir chance de erro do usuário (ex.: botão Enviar).

## Ideias analisadas e ainda NÃO implementadas
- **Importação e exportação:** implementada no protótipo em 02/12/2026 (ver Decisões).
- **Importação por planilha modelo** dentro do item do orçamento: o navegador não lê arquivos por link/caminho do Excel; o envio deve ser planilha + arquivos juntos (pasta ou ZIP), ligados pelo nome do arquivo, com tela de conferência antes de gravar. Implementar só quando o dono mandar.
- Integração RM/Fluig (ver seção 10 da especificação).

## Em aberto
Equipe (staff): confirmar (a) se outros ganhos e encargos/despesas também devem ir ao realizado do orçamento (hoje só o líquido vai, e o saldo do item fica maior que o real); (b) lançamento por pessoa/mês (atual) ou por cargo/mês; (c) provisões (13º, férias, rescisão).
Itens 5, 6, 7, 8, 10 e 11 da seção 9 da especificação. Além disso: como o Portal Processos modela empresas, grupos, setores e papéis (precisa ver o esquema do banco do portal para fechar a integração).
