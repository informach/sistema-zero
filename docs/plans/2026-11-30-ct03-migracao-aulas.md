# CT03 — migração do armazenamento das aulas

A próxima integração usa um banco por perfil para as aulas (lesson-<viewerId>), mantendo os ids atuais por bloco/perfil. O host só muda de armazenamento depois de concluir a migração. O helper da nuvem recebe o namespace capturado e não usa o perfil global.

## Protocolo entre bancos

1. Conferir ownerId/blockId e derivar os dois ids autorizados (rascunho e outra versão). Preparar as migrações/recuperações existentes na origem padrão e recusar formatos futuros, incompletos ou pendências de saída. Não adotar um projeto de outro perfil.
2. Capturar por inteiro as partições, capa, progresso do jogo, histórico de aplicações e arquivos de recuperação pertencentes a esses dois ids. Usar o transporte de grafos existente. Conferir o projeto inteiro, metadados auxiliares e orçamento de histórico antes de escrever.
3. Criar no destino vazio uma preparação durável com identificação da origem, proprietário, bloco, hash integral e cópia dos dados. A gravação é condicional: não sobrescrever destino preexistente, outro proprietário, outra preparação ou nova revisão. Reabrir e conferir os dados do destino antes de prosseguir.
4. Conferir novamente toda a origem em uma transação condicional. Na mesma transação, guardar a recuperação integral e registrar o encaminhamento para o destino, retirando os registros ativos antigos e os valores correspondentes do orçamento compartilhado. Mudança em outra aba, saída ou quota interrompe sem confirmar o destino como ativo; as cópias permanecem recuperáveis.
5. Confirmar a preparação do destino como ativa. Uma interrupção depois do encaminhamento retoma pela mesma preparação e hash, sem repetir a importação ou substituir uma edição nova. A nova interface tem uma única origem ativa. Cópias históricas são recuperação, sem seletor de editor antigo.
6. Guardas devem detectar gravações tardias de páginas antigas. Não misturar placar antigo com o projeto novo nem apagar recuperação pendente. O corte compatível e as provas remotas devem preceder a ativação no host.

## Provas remotas necessárias

IndexedDB com bancos separados: origem completa, outra versão, capa, blocos e placar; outro perfil com mesmos ids; destino ocupado; formato futuro; recuperação pendente; alteração concorrente; quota antes/depois da preparação; interrupção entre encaminhamento e confirmação; repetição e reinício com destino já editado. Depois, integrar o host inteiro e testar a fila, nuvem, entrega e reabertura em contexto vazio. Nenhum processo pesado local e nenhum dado real migrado nesta implementação.

Estado de 30/11/2026, 10:23 UTC: fonte 12abd6b1b06afdc312164ba36663742b7b794ba8 / rodada 46398964199 aprovou seis provas funcionais, incluindo concorrência e quota depois do encaminhamento. Tipos ainda em andamento; formatação remota aplicada à candidata seguinte. A falha inicial do hash foi corrigida usando a lista de chaves e registros definidos, mantendo o codec JSON estrito. A revisão seguinte acrescenta retomada leve por marcadores, guarda das cabeças retiradas e recusa de gravação tardia da página antiga, preservando origem e destino. Nenhuma ativação no host. A recuperação visível de conflitos e o encaixe no host continuam pendentes.

Retomada de preparação desatualizada: se a origem ainda é ativa e mudou, o destino deve continuar em fase preparada e seus bytes precisam conferir com o hash anterior. Só então a preparação antiga é arquivada pelo mesmo formato de backup local já lido pelo Studio; a nova preparação conserva a origem atual. Um destino já ativo ou adulterado não pode ser substituído por esse percurso. A prova de edição concorrente passa a exigir que a tentativa seguinte retome e que o leitor existente consiga abrir o backup anterior. Esta extensão ainda não está qualificada. A rodada 46399547988 confirmou 7/7 provas da base com retomada leve e guarda de gravações tardias; formatação e tipos ainda devem fechar na fonte final.

Contrato público em preparação: studio/lesson-storage resolve os bancos pelo perfil/bloco e oferece exportação individual das versões anterior, atual e da outra cópia, usando exatamente sz-preserved-project do módulo de recuperação existente. A leitura não consulta contas nem muda o perfil global, e respeita cancelamento. Três provas remotas novas conferem preparação, formato, isolamento e cancelamento. O host ainda não usa este contrato.
