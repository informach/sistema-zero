# Admin: proposta de melhoria (implantação)

Frente aberta em 03/12/2026 pela direção (Helena). A fonte é a proposta de melhoria do admin
(canvas "Admin: proposta de melhoria", 14 telas em 5 páginas). Ela parte da proposta consolidada
do Família (`docs/propostas/sistema-zero-familia-2026-12-03`).

O plano foi aprovado em 03/12/2026: execução em lotes seguidos, com revisão entre um lote e outro
e revisão completa no fim. A base é a `origin/staging` (início em `22e046e19`) e o trabalho é
feito na worktree `D:/sz-admin-20261203`.

## O que o admin passa a responder

| Pergunta | Onde |
|---|---|
| O que precisa de mim hoje? | Hoje e Caixa |
| Quem é esta família? | Famílias e ficha da família |
| O conteúdo está pronto? | Publicação, Cursos e trilhas, aba Saúde do curso |
| Estamos indo bem? | Indicadores e Revisão da semana |

## Lotes

| Lote | Escopo | Serviços | Estado |
|---|---|---|---|
| 0 | Preparação, registro na coordenação | docs | publicado (c815541df) |
| 1 | Menu de 21 itens, público como filtro, abas que juntam telas | admin | publicado |
| 2 | Filas da equipe: dono, substituto, prazo, ausências, "Passar para" | helpdesk, core, gateway | publicado |
| 3 | Configuração › Equipe e filas | admin | publicado |
| 4 | Caixa única | admin, members (leitura) | pendente |
| 5 | Hoje | admin | pendente |
| 6 | Leituras da família para a equipe | auth, members, payments, gateway | pendente |
| 7 | Famílias, ficha, conceder acesso só na ficha, "O que aconteceu" | admin | pendente |
| 8 | Esteira de publicação, qualificação e autoria | members, core, gateway, admin | pendente |
| 9 | Trilhas editoriais por referência | members, admin | pendente |
| 10 | Dúvidas das aulas por minuto e triagem | members, member-shell, admin | pendente |
| 11 | Aba Saúde do curso | members, admin | pendente |
| 12 | Leituras de negócio, contas de teste fora da conta | payments, referrals, funnel, gateway | pendente |
| 13 | Indicadores (Negócio, Aprendizagem, Operação) | members, helpdesk, admin | pendente |
| 14 | Revisão da semana | helpdesk, admin | pendente |
| 15 | Horas da equipe e gatilho de reforço | helpdesk, admin | pendente |
| 16 | Papel Professor | core, auth, gateway, members, admin | pendente |
| final | Revisão completa, CI, documentação e entrega | todos | pendente |

## Arquivos comuns e migrations

Esta frente registra em `docs/implantacao/fase-1/coordenacao-frentes.md` o que toca nos arquivos
comuns da Fase 1:
- Core: subpaths novos e aditivos (`team-operations`, `editorial`) e, no Lote 16, o valor
  `professor` em `USER_ROLES` com a lista nova `TEACHING_ROLES`, sem mexer em `TEAM_ROLES`.
- Gateway: só arquivos de rota novos em `src/infrastructure/config/`, cada um importado numa
  linha do `gateway.config.ts`.
- Members: tabelas novas no `schema.ts` e composição das rotas novas.

Ordinais na abertura (journals da `origin/staging` em `22e046e19`):

| Serviço | Último publicado | Esta frente usa |
|---|---|---|
| Helpdesk | 0022 | 0023_clean_killmonger (Lote 2); próximos livres nos Lotes 14 e 15 |
| Members | 0234 | próximos livres a partir de 0235 (Lotes 8, 9, 10, 11) |
| Auth | 0051 | próximo livre a partir de 0052 (Lote 16) |
| Payments | 0035 | próximo livre a partir de 0036 (Lote 12) |

Regras:
- antes de cada `db:generate`, fazer `git fetch` e conferir o journal remoto;
- gerar só pelo gerador oficial do serviço;
- não editar migration publicada;
- número ocupado por outra frente faz esta frente pegar o seguinte, sem renomear o dela.

## Provas e limites

Cada lote registra aqui:
- o sha publicado;
- o que rodou na máquina: Biome e testes de um arquivo;
- o que ficou com o CI: suítes, tipos, SQL e navegador.

### Lote 1: menu, filtro de público e abas

O que entrou:
- `nav.ts` com as cinco partes, as listas `*_TABS` de cada item e `RESTRICTED_PATHS` para as abas
  só da administração (Origem e Histórico de aprendizagem);
- `hrefFor`, que leva quem não abre a primeira aba para a que pode abrir;
- o filtro "Público" ao lado do título (`community-chip.tsx`), que substitui a chave do topo da
  coluna. Usa o mesmo `platform-store` e o mesmo cookie;
- Hoje em `/admin/hoje`. `/`, `/admin` e `/admin/professor` redirecionam para lá;
- a antiga Visão geral virou Vendas › Resumo.

Até o lote que constrói cada tela, o menu tem os itens que já existem:
- Caixa abre Projetos e junta as filas como abas;
- Famílias abre a lista de alunos.

Revisão (`code-review` high): 3 achados importantes e 6 menores, todos tratados.
- Mapa de habilidades segue o filtro.
- Moderação tem chip próprio na Comunidade.
- Atendimento virou aba da Caixa.
- Direitos tem selo fixo da Comunidade dos Criadores.
- Os índices de Vendas e de Ofertas abrem a primeira aba nova.
- Preços familiares fica visível à equipe.
- O título de Análises foi corrigido.
- Hoje repete o gate por seção.
- O chip diz o público.

A ficha da conta (`/admin/membros/[userId]`) continua sem filtro de público, por decisão
registrada em teste: a conta pode estar nas duas comunidades. A escolha fica resolvida no Lote 7,
na ficha da família.

Provas na máquina:
- `nav.test.ts` 18/18;
- `platform`, `admin-header`, `platform-provider`, `turma-community-scope`;
- 15 arquivos de tela tocados: jornada, campanhas, curso, desafio, ranking, origem, habilidades,
  ficha, políticas, histórico, maestrias, moderação;
- Biome nos 44 arquivos.

Suítes, tipos e navegador ficam com o CI.

### Lote 2: filas da equipe no Helpdesk

O que entrou:
- `@sistemazero/core/team-operations`:
  - filas da Caixa;
  - contratos do cadastro da equipe, filas, ausências e "Passar para";
  - `resolveTeamOwner`, que decide quem cuida do item;
  - prazo pelo calendário de São Paulo;
  - chave do item com a fila.
- Helpdesk:
  - migration 0023 com as tabelas `team_members`, `team_queues`, `team_absences` e
    `team_item_assignments`;
  - `TeamService` e rotas `/helpdesk/team/*`;
  - retenção de 90 dias para as passagens.
- Gateway: `team-operations-routes.ts`. A equipe lê, registra a própria ausência e passa itens.
  O cadastro e as filas são da administração.

Regras:
- toda pessoa citada precisa estar no cadastro, ativa, e o nome gravado é o do cadastro;
- a fila do item vem da chave;
- a fila de casos protegidos é invisível para a equipe comum;
- a nota da ausência aparece só para a administração e para a própria pessoa;
- a passagem perde efeito quando o item reabre.

Revisão (`code-review` high): 5 achados importantes e 3 menores, todos corrigidos.
- A brecha de declarar outra fila para um caso protegido foi fechada.
- Datas que não existem são recusadas com 400.
- O teto da consulta subiu para caber as 300 chaves.
- Item passado a quem saiu sem cobertura volta ao dono.
- As pessoas vêm do cadastro da equipe.
- A lista do CHECK vem do core.
- A nota é privada.
- As passagens antigas são apagadas pela retenção.

Provas na máquina:
- core `team-operations` 17/17;
- Helpdesk `team` 15/15, `team-schema` 2/2, `auth` 7/7;
- gateway `team-operations-routes-config`, `role-lists` e `route-registry`.

O teste do banco real (`drizzle-team.repository.test.ts`) fica com o CI.

### Lote 3: Configuração › Equipe e filas

O que entrou:
- tela `/admin/equipe` com três blocos:
  - filas da Caixa: dono, substituto e prazo;
  - ausências, com quem cobre;
  - cadastro da equipe, com as horas planejadas e de reserva e a capacidade somada;
- BFF `/api/team/*`, que remonta cada resposta pelo contrato do core;
- `/api/team/candidates`, que lê as contas ativas da equipe no Auth página por página, sem lista
  pela metade;
- item "Equipe e filas" no menu, aberto à equipe em só leitura. Os botões ficam apagados, e cada
  pessoa registra a própria ausência.

Revisão (`code-review` high): 3 achados importantes e 5 menores, todos corrigidos.
- Mudar só o prazo não apaga mais o dono e o substituto. As opções mantêm quem já está na fila,
  e "Mudar" espera o cadastro carregar.
- Dono e substituto, ou quem sai e quem cobre, não ficam com a mesma pessoa escondida.
- "Adicionar pessoa" só abre com o cadastro carregado.
- A lista de contas é lida página por página.
- Os botões de quem só lê ficam apagados.
- Os números são conferidos em português, na tela e no core.
- O nome sugerido não vira e-mail.
- A ausência não pode começar nem terminar no passado.

Provas na máquina:
- `team-bff` 8/8, `equipe-client` 9/9, `nav` 18/18;
- core 17/17;
- Helpdesk `team` 15/15.
