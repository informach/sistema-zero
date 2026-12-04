# Aplicação nativa de criações livres

Recorte aprovado Root: aplicação/regras/contrato FREE mínimo, sem DI, rotas, BFF, R2 ou DDL.
Pinta causal/graph, fachada/budget congelados e fila de limpeza Root não são alterados.

## Regra compartilhada e fronteira

Extrair literalmente de `creations.service.ts` validação/normalização, limites e projeção de
paginação, reserva, confirmação, download e remoção para `creation-application-rules.ts`.
Serviços legados mantêm suas assinaturas, guards/ordem/cache/Jornada e fluxo lesson-*; delegam
somente regras/projeções. Tipos e constantes continuam reexportados pelo caminho antigo.

Novo `NativeFreeCreationsService` recebe `LearningDeliveryActor`, `FreeToolAccessService` e
`LearningCreationsRepository<LearningCreationContext>`. Aceita somente studio/pinta/molda, clona
comando antes de qualquer RPC e deriva P/A/namespace da fonte nominal, nunca de C, audiência
visual ou privileged no corpo. Sem adaptador que passe privileged:true para serviços antigos.

Reserva usa operação reserve; guard V1 atual está ligado por Root na mesma TX da fachada,
com licença compartilhada atéCOMMIT. Operação aditiva `confirm_accepted` usa identidade/geração/
terminalidade atuais e contexto de operação exata, mas não consulta novamente compra/Jornada.
CanReserve permanece null; não pode virar reserve ou remove_own. A confirmação ainda exige no
SQL a intenção/revisão/prova realmente aceita. Replays não criam intenção nem licença nova.

Listar/uso/heads/tickets/baixar/remover usam operações próprias do contexto. Resposta preparada
separa result de readReceipt privado. **Recibo genérico de ferramenta não autoriza arquivo/item
específico**; Root deve compor prova exata de item/revisão/hash antes de ativar assinatura/R2.

Chaves derivadas usam as primitivas existentes e `canonicalCreationObjectKey` (já suporta Molda).
Chaves persistidas em storageRef são preservadas; só partes/endereços derivados recebem prefixo
canônico uma vez. Não há novo namespace, resolução paralela, presign ou execução de remoção R2.

## Provas e entrega

- Legado HTTP após extração:56/577 verdes; mantém autenticação/posse/cache, lesson-*, partes,
  limites, paginação/lápides, protocolos, quota, normalização e descargas existentes.
- Core/FREE/helper BFF:13/49 verdes, incluindo confirm_accepted sem reader comercial, operação
  exata e impossibilidade de converter em reserva/remoção.
- Aplicação Members SQL real:3/21 verdes com frames Auth sintéticos declarados. Reserva→vencimento
  da compra→confirmar/ACK/download/lápide, SID recusado pela fixture, adulto/perfil UUID igual e
  mutação do comando durante a fonte. Não é emissão de Auth nem prova de bytes R2.
- Probe Auth HTTP/Study e Members SQL reais:1/9 verde. P/A/B/C distintos, A/C removidos só na
  fixture descartável, C licencia somente aceite, status revoked impede reserva nova, confirma/
  replay/download permanecem próprios e revogação real do SID recusa confirmação. Primeiro log
  preservado é falha de fixture (revokedAt sem status revoked), não RED produtivo.
- Biome9arquivos/import reais limpos. Sem tipos/build/browser/global local; estática remota e
  revisão final Root pendentes. Todos os GUIDs/processos limpos e sem DDL desta unidade.

Manifesto `.tmp/native-free-creations-application-manifest.json`. A aplicação permanece preparada:
Root integra chaves/arquivos/codec/prova exata/intenção aceita/R2 e composição antes do corte.
Sem afirmar U2/046002/P1-02 concluídos por este bloco.
