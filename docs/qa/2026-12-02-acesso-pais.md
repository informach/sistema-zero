# Cursos para pais e sessão de suporte — 02/12/2026

## Resultado

Correção publicada e conferida em produção em Admin, Kids e Comunidade adulta, no commit `cb6ae83dbb86ae07e22aaee9c85c8b686b3013c4` ([PR 322](https://github.com/informach/sistema-zero/pull/322)). O [controlador oficial](https://github.com/informach/sistema-zero/actions/runs/47010462302) concluiu `PRODUCTION_WAVE_PASSED`. Os três deployments novos estão `SUCCESS` e os anteriores, `REMOVED`.

No suporte do Kids, a seleção oferece “Área dos pais”, inclusive para contas sem perfil infantil. As páginas parentais reconhecem o suporte da conta em modo somente leitura e exibem a faixa de identificação sem opção de ativar edição. Sessões de criança, suporte de perfil, contexto misto e suporte da conta em modo de escrita continuam recusados nessa superfície. As autorizações das APIs permanecem nas mesmas fronteiras.

O portal de Atendimento continua exclusivo da própria conta: no suporte, a página orienta a equipe a consultar os chamados no Helpdesk do Admin, sem montar nem consultar o portal do cliente. O responsável mantém seu atendimento normal.

## Conferência das duas contas

As duas contas informadas têm compra paga, matrícula ativa e curso “Como ajudar seu filho autista a lidar com frustrações e evitar crises” liberado. A consulta com a identidade de cada compradora lista e abre o curso e a primeira aula (200). As demais aulas seguem a conclusão sequencial (423). Os 12 vídeos estão disponíveis no Vimeo e autorizados para o domínio do Kids, com player 200.

Ambas tiveram entrada real de responsável em 30/11/2026. As sessões parentais tinham duração de 12 horas, estavam expiradas e não havia nova entrada real registrada na conferência inicial. Os e-mails do Helpdesk não informam a tela ou mensagem de erro; a causa específica da dificuldade de cada compradora continua sem confirmação. Um dos e-mails iniciais orientava preparar o acesso de uma criança, embora a compra fosse de curso para pais.

Foram preparados dois rascunhos individualizados com link direto, entrada por senha ou código, instruções para celular e computador e pedido de print e passo exato. Nenhum e-mail foi enviado. Nenhuma matrícula, senha, conclusão de aula ou regra de liberação foi alterada.

## Verificação

- [CI completo da candidata](https://github.com/informach/sistema-zero/actions/runs/47001963770): 17 verificações aprovadas, incluindo tipos, navegadores e provas com PostgreSQL.
- [Revisão específica](https://github.com/informach/sistema-zero/actions/runs/47001955753): 18 testes do Kids, 10 de bloqueios de escrita e 5 de impersonação do Admin, aprovados, e Biome limpo. O frame real falha na versão anterior e passa na corrigida; a página real de Atendimento é exercitada nos contextos de suporte e responsável. Os falsos externos ficam em processo isolado.
- [Integração de staging](https://github.com/informach/sistema-zero/actions/runs/47009642880), fixada em `5d37c89ce`: 18 testes aprovados e formatação dos dois arquivos integrados sem alterações. A prova preserva o `searchParams` dos canais de Atendimento dessa frente.
- Aceite em produção com a sessão oficial de suporte das duas contas: 12 páginas HTML responderam 200, incluindo seleção, início, lista de cursos, curso, primeira aula e orientação de Atendimento. O curso e a primeira aula aparecem, sem redirecionamento ao login. A faixa somente leitura permanece e não oferece edição nas páginas parentais. As duas consultas ao portal exclusivo do responsável continuam recusadas (403), como previsto.
- Somente as sessões de suporte criadas para as provas foram encerradas ao final. As sessões reais das compradoras foram preservadas. Recibos pessoais, provas e rascunhos ficam somente em `D:/parents-access-20261202`; nenhum token foi salvo no relatório. Testes e builds pesados exclusivamente remotos.

## Staging e trabalho concorrente

O código foi integrado à staging remota e local, preservando os canais de Atendimento, Famílias e Escolas e as demais alterações concorrentes. A promoção de main já é ancestral da staging, e a [sincronização oficial](https://github.com/informach/sistema-zero/actions/runs/47010406290) passou. A integração `49b1a8bf7` preservou `b9e54e2df`; depois foram recebidos os contratos de navegador de `197bb8c2f`.

O CI geral de staging é independente da candidata aprovada em produção. As rodadas de `552cef087` e `5d37c89ce` pararam por divergência no artefato de preços familiares e pelo texto do Atendimento adulto, antes de executar o pacote Kids. A última rodada concluída de `b9e54e2df` ([47007350168](https://github.com/informach/sistema-zero/actions/runs/47007350168)) parou na ordenação de exports de `packages/core/src/learning-identity/index.ts`. As alterações mais recentes dessa frente permanecem em qualificação, sem dispensa dos gates e sem promoção junto com esta correção.

## Vídeos de A Chave do Farol

A troca dos 19 vídeos permanece concluída nos quatro contextos (staging/produção, Kids/adulto), com capas, durações, legendas e Zappy conferidos. A publicação acima inclui e preserva o sincronizador corrigido de legendas do Admin. [Relatório da substituição](../aulas-interativas/arquivados/desafio-primeiro-jogo/troca-videos-2026-12-02.md).
