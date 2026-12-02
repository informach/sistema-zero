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
