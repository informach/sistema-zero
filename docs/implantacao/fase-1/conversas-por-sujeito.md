# Conversas por sujeito — P1-02 em implementação

O armazenamento canônico está preparado para separar o aprendiz, a origem
histórica e o espaço de atendimento. A composição pública permanece no caminho
existente até concluir o importador e converter todos os consumidores.

## Modelo e comprovações

Migration gerada pelo CLI `0190_thankful_baron_strucker`: somente três tabelas
novas, CHECKs, FKs entre elas e índices dessas tabelas. Não altera os índices ou
as tabelas produtivas de recados. As duas versões provisórias anteriores da0190
foram retiradas pelo `drizzle-kit drop` antes de aplicação/publicação; nenhuma
migration publicada foi reescrita.

- `learning_conversations`: UUID real, sujeito discriminado, origem histórica,
  vitrine, escopo operacional, contexto, snapshots de apresentação e workflow.
- `learning_conversation_messages`: mensagens, autoria, fala, contexto de ajuda,
  sequência e recibo integral do comando do aprendiz.
- `learning_conversation_staff_reads`: marcas individuais da equipe, preparadas
  para a futura porta de leitura autorizada por finalidade.

A mesma chave completa aparece em UNIQUE, advisory e lookup:
`subjectKind/subjectId/audience/scopeKey/contextType/contextRef`. Uma criança,
um adulto e um responsável no Kids podem compartilhar o mesmo UUID sem usar a
mesma conversa. O contexto geral continua criando conversas independentes.
`scopeKey` é construído pelo servidor para um contexto operacional real; não é
identidade ou permissão fornecida pelo cliente.

Postagem e marca de leitura usam a janela Auth capturada até depois do efeito
SQL. Mensagem, conversa, sequência, workflow e watermark são atômicos. Alterar o
responsável não muda a origem. A cerca de login do criador não apaga a criança;
o encerramento do perfil infantil bloqueia novas operações. O recibo compara o
comando inteiro e não marca mensagens novas como lidas ao repetir uma postagem.
Metadados de apresentação do servidor ficam no primeiro snapshot da conversa;
editar o título do catálogo não transforma o mesmo pedido em outra mensagem.

Paginação e não lidas usam sequências por conversa. Novas mensagens com a mesma
data da marca de leitura continuam não lidas. As datas antigas serão copiadas
por SQL com sua precisão original; não passam por Date do JavaScript no importador.

## Histórico e corte

O inventário somente leitura está em `evidencias/p1-02/thread-namespace-preflight.json`.
Produção possui 14 conversas e 28 mensagens; duas conversas não têm origem
histórica preenchida. Esses números não autorizam classificar identidades.
Os dados reais não foram migrados ou corrigidos.

A cerca de preparação verifica se o histórico antigo tem correspondência
canônica de ID, sujeito e vitrine. Uma correspondência parcial mantém revisão
obrigatória. Não lê o conteúdo antigo como fallback, não o classifica no GET e
não preenche a origem com o responsável atual. Essa cerca não substitui o
importador auditado ou permite manter writers antigos e novos simultaneamente.

O corte exige coorte/provas/checkpoints, preservação dos mesmos IDs e datas,
freeze/drain de requests e workers, delta final, conferência de igualdade e
troca conjunta de rotas, serviços, broadcasts, badges, relatórios, webhooks,
contagem de respostas e purga. Equipe, responsáveis e jobs usam autoridades
próprias por finalidade. As tabelas antigas só são retiradas após a reconciliação.

## Evidências e pendências

A porta própria de armazenamento da equipe está preparada: leitura, resposta e
marca individual, com prova de sessão própria atual e alvo explícito. Não usa
StudySID nem marca a leitura da criança. O gateway correlaciona o pedido com o
produtor privado Auth. O destino precisa de autorização de atendimento antes
de integrar a borda pública; o seletor de armazenamento não a substitui.
Detalhes e limites em `autoridade-equipe-recados.md`. SQL160/753, gateway/HTTP
29/118 e revisão independente sem novos achados. Sem DDL ou DI nova de consumidor.

A caixa de entrada canônica agora lista somente o sujeito/vitrine/escopo
capturados, com preview, papel da última mensagem, contagem e não lidas. Usa
cursor `(lastMessageAt,id)` com os seis dígitos de microssegundos devolvidos pelo
SQL; não reconstrói o cursor a partir da Date de apresentação. A leitura não
altera workflow, perfil ou watermark. A consulta da última mensagem usa JOIN e
as contagens usam subqueries do builder para conservar a correlação explícita.

Dois testes adicionais verificam paginação com diferenças de um microssegundo,
separação entre sujeitos, contagens, preview e não lidas no mesmo instante.
Regressão SQL147/695 e review independente sem novo achado. Sem DDL, rota ou DI
nova. Os badges, leitores de equipe e integração pública ainda permanecem pendentes.

O repositório antigo reproduziu a colisão de namespace em banco próprio:RED0/1.
A nova implementação passou com SQL145 testes/684 asserções, incluindo upgrade
populado189→190, precisão de microssegundos, preservação integral do legado,
concorrência, nonce, paginação, terminal infantil e prazo vencido durante INSERT.
O journal passou em3/3. Review027: uma falha adicional na correspondência histórica
reproduzida RED0/1, corrigida e confirmada independentemente;1/1/0.

Ainda faltam importador, composição das portas de equipe e portas de jobs/responsáveis, integração de inbox/badges,
composição com licença e roteamento reais, efeitos de entregas, UI, remoçãoV2 e
cutover. Este componente não encerraP1-02 ou021001. A reconciliação do journal de
produção de Members é gate separado da P1-20; o upgrade isolado não a comprova.
