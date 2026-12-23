# Trilhas, diagnósticos e acompanhamento do acervo

## Fluxo editorial

No Admin, **Faixas e trilhas → Matriz → Importar trilhas de um acervo** recebe o
`acervo/trilhas.json`. Primeiro são importadas as bibliotecas; depois a conferência resolve cada
chave editorial nos vínculos de manifesto existentes. O índice completo contém 14 trilhas e 432
referências ordenadas. O mesmo ID de atividade pode participar de mais de uma trilha sem copiar
conteúdo ou progresso.

A aplicação cria trilhas normais em **rascunho**, na área Matemática. O editor existente continua
responsável pela revisão e publicação. O importador não publica atividades ou bibliotecas, não
concede licenças e não premia participantes. Repetir o pedido devolve o recibo; nova importação
mantém as trilhas já criadas, inclusive a edição posterior da equipe. O índice integral fica no
ledger da operação, junto do recibo: ordem original, retomadas, investigações, diagnóstico,
simulado, faixa sugerida e identificação da fonte permanecem rastreáveis.

Uma chave ausente ou encontrada em dois destinos bloqueia a aplicação. Quando houver duplicidade,
a equipe seleciona as bibliotecas desejadas e confere novamente. Bancos reservados não podem
entrar na sequência de prática. Retomadas, investigações e bancos reservados continuam como
complementos editoriais; suas chaves não são anexadas artificialmente ao caminho principal.

A faixa sugerida na origem não altera as atividades importadas. Se todos os itens têm a mesma
faixa, essa faixa define a trilha. Itens de faixas distintas deixam a trilha livre para revisão.
O caso Canguru B é explícito na prévia: a origem sugere Arquiteto, mas as 36 referências do acervo
estão em Inventor. A trilha conserva Inventor, sem reclassificar os itens.

## Diagnósticos e simulados

No Kids, a biblioteca apresenta a seção de avaliações e a página
`/bibliotecas/:libraryId/avaliacoes`. A consulta exige uma licença atual de leitura da biblioteca;
somente revisões publicadas e não retiradas, com variante doméstica de avaliação, são listadas.
A ficha abre o player normal, cuja revisão é fixada ao iniciar a tentativa.

As respostas permanecem registradas durante a avaliação. O player e o acompanhamento omitem a
pontuação, os resultados dos itens, a explicação do gabarito e as rubricas até o encerramento.
O contrato do relatório também recusa pontuação de tentativa ainda não concluída. Depois da
conclusão, o resultado é apresentado e a tentativa não aceita novas respostas.

Novidade é calculada pelas famílias semânticas de problemas, dentro da mesma origem editorial.
**Abrir** uma tentativa já conta como exposição, mesmo sem enviar resposta. O catálogo e o
histórico distinguem famílias ainda não vistas, uma mistura de famílias novas e conhecidas, e
uma passagem em que todas já foram vistas. A última é apresentada como prática, sem alegar uma
avaliação inédita.

## O que o acompanhamento registra

O Kids e o Família exibem **O que foi praticado**. Os fatos vêm das tentativas e das respostas
existentes, pelas revisões fixadas; não há nova tabela de perfil ou inferência clínica. O
relatório distingue atividades iniciadas, concluídas, itens respondidos, envios, justificativas,
respostas com pista de solução, respostas com apoio de acesso e pistas abertas.

O apoio para ler ou usar os controles (`support.access`) não é contado como pista cognitiva.
`withSupport` continua representando pista de solução, inclusive para registros antigos. Pistas
abertas são cumulativas por etapa: o relatório usa a última contagem de cada tentativa/etapa e
não multiplica uma pista ao reenviar a mesma resposta.

Uma primeira resposta correta em prática independente, sem pista de solução, é um fato local.
Erro seguido de acerto, reapresentação do mesmo item, justificativa ou demonstração de adulto
não produzem novos primeiros acertos independentes. Famílias distintas e dias em São Paulo são
contados separadamente. Participar, concluir e acertar permanecem medidas diferentes, e nenhuma
delas atribui certificação de domínio. Resultados de avaliações ainda abertas não entram nos
agregados de habilidade.

O histórico de avaliações identifica atividade, revisão e número da revisão, tentativa, datas,
apoio e novidade. A paginação usa data UTC com microssegundos e ID; cada página traz até 20
avaliações. Os agregados de habilidades continuam correspondendo ao histórico completo, não à
página de avaliações. Um histórico com mais de 1.000 habilidades falha explicitamente, sem
apresentar silenciosamente um relatório incompleto.

## Identidade e transporte

| Caminho no Members | Autoridade |
| --- | --- |
| `GET /members/activity-learning` | Própria sessão de estudo, relida pelo caminho existente do aluno |
| `GET /members/activity-assessments?libraryId=…` | Própria sessão e licença atual de leitura |
| `GET /members/parents/children/:profileId/activity-learning` | Sessão regular do responsável e guarda atual `read_progress` |
| `POST /members/admin/activity-track-import/preview` | Equipe ativa, sem perfil infantil ou impersonação |
| `POST /members/admin/activity-track-import/apply` | Administração ativa, sem perfil infantil ou impersonação |

Gateway, serviço e BFF mantêm as respectivas verificações. O BFF vincula o documento à sessão e,
no Família, ao responsável. Respostas são `private, no-store`. Trocar criança ou responsável
remonta o componente; respostas tardias e eventos de mudança de sessão não repovoam a visão
anterior. As rotas familiares não ampliam a lista permitida do crachá escolar.

O índice tem teto de 256 KiB, com 64 KiB adicionais para o envelope de importação no BFF,
Gateway e Members. Respostas interativas usam o limite compartilhado de 128 KiB nesses três
pontos; as demais rotas mantêm seus limites anteriores. A confirmação da importação usa
fingerprint, trava das bibliotecas/área/trilhas e ledger idempotente.

## Verificação

- `core/tests/activity-learning.test.ts`: fatos de aprendizagem, diversidade, apoio de acesso,
  novidade, devolutiva adiada e índice completo.
- `members/tests/db/activity-learning.test.ts`: PostgreSQL com migrations oficiais, tentativas
  e respostas reais, licença, guarda revogada, isolamento e contadores de pistas.
- `members/tests/db/activity-track-import.test.ts`: importa os 18 manifestos do acervo, resolve
  as 14 trilhas/432 referências e prova ordem, replay, edição normal, prévia vencida, reserva de
  avaliações e escolha explícita entre destinos duplicados.
- `members/tests/activity-track-import-routes.test.ts`: permissões e limites no servidor HTTP
  completo, incluindo a manutenção do teto das outras rotas.
- Testes de Gateway, BFF Admin e member-shell cobrem contrato, identidade da resposta e
  recusa de pontuação prematura. O teste DOM do acompanhamento cobre troca de criança,
  responsável e sessão com respostas tardias.

As baterias `tests/db/` só qualificam o SQL quando executadas com PostgreSQL local descartável;
um teste pulado por ausência de `ACCESS_RIGHTS_TEST_DATABASE_URL` não é validação de banco.
