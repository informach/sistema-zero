# P1-02 — sessão atual nos comandos dos responsáveis

Preparação do Auth, sem registrar novas rotas públicas, executar backfill ou ativar a oferta. Este bloco integra a etapa de família e responsáveis; não conclui a P1-02.

## Autoridade na gravação

Criar família recebe o ator parental completo. Emitir, reemitir, retirar e aceitar convite e retirar acompanhante levam conta e SID reais até a porta de persistência. O booleano de autenticação recente da borda continua servindo para recusar cedo; não é prova suficiente para gravar.

Depois das cercas de contas e perfil, `withCurrentParentCommand` trava a sessão, lê novamente a conta e o contexto parental e obtém a hora atual. Sessão revogada, de outra conta, de suporte, desktop, infantil ou com autenticação no futuro não autoriza o comando. Convites e retirada de acompanhante exigem login com menos de quinze minutos; criar uma família exige sessão parental vigente. Bootstrap/backfill internos conservam suas próprias credenciais e não usam essa entrada pública.

A operação inteira respeita o menor prazo entre dois segundos desde a decisão, expiração da sessão, recência exigida, guarda/prova usadas e validade do convite quando aplicável. A hora é conferida também após as escritas. Expiração nessa janela lança `FAMILY_AUTHORITY_UNAVAILABLE`/503 e desfaz a transação, incluindo auditoria, retirada da geração anterior, nova prova, guarda e encerramento de estudo. SID já revogado gera401; login antigo gera `PARENT_REAUTH_REQUIRED`. A recência é exclusiva na borda exata de quinze minutos.

Os timestamps persistidos vêm da decisão atual dentro da transação. A porta não aceita mais uma hora capturada pelo controller como autoridade temporal. O requestId/hash da operação continua independente do SID: reautenticar não transforma o mesmo pedido em uma nova emissão. Repetição de emissão não entrega o segredo novamente.

## Leituras relacionadas

O diretório administrativo de famílias recebe o ator completo e usa a mesma leitura parental readonly/repeatable-read do diretório de crianças. Verifica SID, conta, prazo da associação e janela de dois segundos até o retorno, incluindo a linha adicional de paginação. Não usa somente a identidade financeira como prova de sessão atual. A guarda de cada criança permanece separada das permissões administrativas da família.

`readCurrentParentSession` reside em módulo próprio, consumido por família, consentimentos e estudo. Isso evita dependência circular entre o repositório familiar e a cerca dos comandos. A extração conserva as regras dos leitores de consentimento e estudo.

## Evidência e ativação

Os quatro casos iniciais reproduziram escrita com SID encerrado antes da correção. A bateria SQL agora cobre rejeição dos comandos com sessão encerrada/antiga e rollback por expiração de prova, guarda, sessão, recência, convite e janela máxima durante o SQL; cobre também preservação do estudo após rollback da retirada. O teste da borda de sete dias usa uma sessão recém-autenticada naquele instante, para comprovar a expiração do convite sem confundi-la com a expiração do login.

Regressão local focada: PostgreSQL154testes/669asserções; HTTP59/240; estudo legado28/151; unidades7/22. A revisão independente somente leitura não encontrou novos achados neste bloco. Qualificação remota e implantação são registradas no checkpoint com o SHA correspondente. Nenhum resultado local equivale a implantação. A migration0038 publicada permanece inalterada; este bloco não contém DDL.

Antes de abrir famílias canônicas: confirmar o produtor preparado implantado, retirar os escritores anteriores conforme o runbook de aparelhos e integrar leitores, edição, admissão e interface. Falta concluir BFF/UX, admissão por fonte/capacidade, aferição e remoção adultaV2; a P1-02 permanece ativa.
