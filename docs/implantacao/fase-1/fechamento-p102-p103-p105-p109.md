# Fechamento P1-02, P1-03, P1-05 e P1-09

Direção da usuária em02/12: terminar implementação, revisão, integração e
entrega das quatro etapas. Este documento registra unidades verificadas e
pendências; não substitui o aceite final em execucao.json. P1-10 e P1-14
continuam com as frentes externas. Produção e venda permanecem sem liberação.

## Unidades verificadas pela coordenação

| Unidade | Evidência dirigida | Limite |
|---|---|---|
| Continuidade de B após remoção do comprador A | RED SQL reproduzido; GREEN1/8; scope Auth compartilha familyStudyStatePredicate | Não ativa remoção V2 |
| Bolsas: catálogo aberto e publicação real | SQL31/197 incluindo probe P1-09, fixture editorial compartilhada P1-05/P1-10; rotas/Gateway8/122 | Gate integrado/remoto ainda necessário |
| Disponibilidade concorrente do acervo | RED0/2→GREEN2/3, retirada real versus entrega; lock por ID antes de reler elegibilidade | Regra compartilhada também protege entrega de compra |
| Interface de bolsas | Admin16/77 e Kids8/38; preservação do escopo e paginação integral | Browser/CI final ainda necessário |
| Identidade, direitos e bolsas entre serviços reais | P1-02 e P1-09 integrada:2/51; Auth/Members/Hub compostos, PostgreSQL descartável, HTTP real | Identidade de transporte que viria do Gateway é explícita na fixture; não é prova de navegador/staging |
| Recibo parcial de limpeza não autoriza finalizar remoção | RED0/1→GREEN6/38 (SQL e Core) | Outros escritores/objetos retidos continuam em conferência |

A prova integrada verifica os cinco casos da P1-02 e, nas bolsas, responsáveis
e equipe atuais, indicador diferente do aprovador, concessão efetiva do jogo,
replay, renovação, compra independente preservada após revogação e perda atual
de permissões. Parar o Auth real conserva a recusa temporária, sem usar a compra
existente como identidade presumida. Avatar continua recurso nativo do perfil.

Novas opções do Admin vêm de bibliotecas publicadas com atividade vigente,
por ID e slug canônicos. A concessão confere essa referência de novo sob lock;
retirada/arquivamento não reescrevem recibos nem impedem revogação. Editar só
metadados de programa com escopo intacto não converte sua cobertura nem muda
bolsas já concedidas.

## Qualificação da destinação na remoção adulta

O finalizador exige política conhecida de cada par e inventário completo das
categorias declaradas. Dados adultos ou ambíguos sem destinação resolvida
produzem ADULT_REMOVAL_DESTINATION_REVIEW_REQUIRED e ficam na fila de revisão,
com o login ainda cercado; não produzem finalized. Categoria omitida ou nova,
mesmo declarada zero, não é evidência de limpeza.

A única retenção positiva aceita no contrato atual é a identidade mínima dos
bindings explicitamente classificados como adult_account: prova do namespace
encerrado, sem conteúdo ou credencial. Perfis e fatos qualificados de crianças
seguem preservados pelos pares, sem classificá-los pelo catálogo atual. Isso
não é uma regra genérica retained>0 e não dispensa limpeza/qualificação dos
objetos e jobs adultos. Recibos históricos não são reescritos.

## Trabalho ainda em execução

- P1-02: terminar E1–E8 da aprendizagem e preservar recompensas; executar o
  corte canônico das conversas, inbox, produtores e broadcasts; qualificar
  todos os escritores e objetos da remoção adulta, a operação de staging e
  as interfaces. A E0 externa foi preservada e está sob conferência.
- P1-03: concluir a prova de D1–D4 com as integrações reais, a ponte de direitos
  legados e o aceite dos consumidores deste recorte. Cortes previstos nas
  etapas seguintes continuam pertencendo a elas, sem licença presumida.
- P1-05: atestados atuais de família/seleção, cobertura real inclusive plano
  sem perfis alocados, cerca de retomada/dispatch, migração explícita legado,
  provas SQL/serviços e conciliação financeira integral. Preservar045/052.
- P1-09: concluir regressão do conjunto publicado, qualificação de interface
  e staging, integração com as três etapas acima e atualização do controle.

Os testes pesados de tipos/build/browser ficam no GitHub. Executar testes
dirigidos localmente em bancos GUID próprios; teste pulado não qualifica SQL.
Registrar SHA, resultado remoto e runtime efetivo antes do aceite de cada etapa.

## Conferência de validade e retorno de CI em02/12

O commit0314add5d corrige a declaração da dependência de teste do Admin e os
substitutos de fetch que não conservavam preconnect do Bun. Admin7/45 e
Kids5/33 passaram; instalação congelada sem atualização de dependências.
Tipos46966574773 e interfaces46966574766 passaram nesse SHA. SQL46962948010
passou na unidade funcional anteriorba3d880de; não é prova de mudanças futuras.
O CI completo46966574887 falhou no lint da evidência JSON de classificação.
A formatação foi corrigida e a equivalência do conteúdo JSON foi conferida;
o novo SHA ainda exige CI completo próprio.

Nova revisão temporal da coordenação, ainda sujeita à qualificação remota do
próximo SHA:

- Members: uma autorização calculada antes da auditoria não é devolvida como
  liberada se seu prazo terminar durante o SQL. Não renova identidade, política
  ou licença; o registro mantém o cálculo e seu instante original. RED1 e
  GREEN36/130 nas três suítes dirigidas de decisão/continuidade.
- Arquipélago: o transporte consome o prazo original, com limite total de2s;
  resposta tardia não libera nem entra no cache. Uma entrada não utilizável sai
  antes do RPC, impedindo reaparecimento depois de regressão do relógio.
  RED2 de transporte e RED1 encontrado por revisão independente; GREEN38/110
  em quatro suítes, incluindo HTTP. O apoio reviu o delta corrigido sem outro
  achado; os testes foram executados pela coordenação.
- Hub: o propósito Auth original atravessa os efeitos SQL e a gravação do
  recibo. Se vencer antes do recibo, a transação desfaz a limpeza e não grava
  sucesso. RED1 e GREEN4/20 no PostgreSQL GUID descartável, depois removido.
  Não acrescenta destinação nem cerca os demais escritores do Hub;046002
  continua aberta.

A sessão externa P1-10 permanece ativa. O repasse P1-14 está publicado e
registrado; não há confirmação de início da nova sessão. A coordenação mantém
as quatro etapas em andamento e não autoriza venda ou remoção V2 por estes
checks parciais.

## Fonte atual de prévia e diagnósticos da compra

A fonte Auth de prévia está descrita em previa-equipe.md: finalidade própria,
alvo course/lesson, sessão/papel atuais e prazo do refresh vivo. SQL14/80
qualifica a fonte e a regressão das primitivas compartilhadas. Falta aceite do
consumidor nativo e qualificação remota do novo SHA.

O checkout usa diagnósticos por categoria controlada. Texto remoto, exceção SQL
ou objeto arbitrário não é copiado para logs, lastError ou revisão do componente.
Os identificadores do pedido/operação continuam disponíveis para conferência.
RED2 unitários e RED1 SQL de persistência foram reproduzidos; GREEN27/76 nos
quatro arquivos unitários e3/16 no SQL dirigido. A frente de comércio executa a
regressão financeira integral antes do freeze, sem trocar as regras de cobrança.

P1-10 B4 foi integrado atée4e4336d5, preservando a autoria e os arquivos publicados
pela frente externa. Isso não declara aceite funcional do B4 pela coordenação.
A usuária confirmou a preparação da worktree externa da P1-14; a implementação
ainda não foi confirmada. Manter a tarefa e o núcleo nativo reservado à P1-02.

## Unidade comercial congelada para integração

A frente entregou62arquivos, detalhados em entrega-p1-05-autoridade-cobertura.md.
SQL Members80/338, revalidação final da cobertura4/6, Funnel64/477 e probe real
Auth/Funnel/Members/Payments+Gateway5/79 passaram. A coordenação revisou os fluxos
e os achados de namespace, recuperação familiar, autorização, prazo e privacidade.
A migração0207 é aditiva, gerada oficialmente e sem DML; precisa anteceder o
binário que consulta a coluna. O recorte não migra clientes automaticamente.

A interface de escolha de criança existente pela fonte, sem expor o pedido de
outro pagador, continua na P1-18. A criação mínima pela fonte já existe na D2.
Coortes V1 sem prova de período, namespace, origem ou pool de capacidade seguem
para prévia/migração P1-20. Não convertê-las em direitos inexistentes nem em
concessões manuais. O corte de clientes reais exige equivalência qualificada.

O apoio comercial passa a E6/E7 da P1-02, após este freeze; alterações da unidade
entregue e seu aceite integrado passam à coordenação. Nenhuma das quatro etapas
foi encerrada por testes isolados ou por este repasse.
