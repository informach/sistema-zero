# Corte dos escritores antes de ativar a remoção adulta

Inventário da coordenação para046002, conferido em01/12 por revisão de código.
O núcleo nativo descrito abaixo foi corrigido em02/12; a issue continua aberta
até fechar todos os escritores e a implantação, sem homologação global da cerca.
O propósito comercial é preservar a identidade, o trabalho e o estudo da
criança com B depois da saída de A, inclusive quando os UUIDs coincidem.

## Decisões obrigatórias do corte

1. O sujeito dos dados precisa ser discriminado como `adult_account/A` ou
   `learner_profile/P`. Ator que autoriza, criador histórico e conta financeira
   permanecem distintos. Igualdade de UUID, audiência atual do curso/espaço e
   ausência de um campo não classificam sujeito. Não introduzir fallback.
2. A cerca terminal adulta deve ser persistida na mesma transação da limpeza
   e usar o mesmo protocolo de locks de todos os escritores. O namespace é
   parte da chave. Não usar a cerca antiga de conta inteira para remover
   seletivamente o adulto: vários escritores infantis a consultam pelo criador.
3. Revalidar o sujeito e a cerca dentro do efeito SQL, depois da espera pelos
   locks. Uma checagem HTTP anterior não impede uma escrita atrasada. Onde há
   uma janela de autoridade atual, preservar o prazo original até o último
   efeito; não renovar a prova depois de esperar.
4. Colisões físicas de adulto e perfil precisam ser tratadas na persistência.
   Não basta acrescentar um argumento à função se a chave única continua
   confundindo os dois sujeitos. Legado sem classificação exige revisão;
   não preencher namespace pelo catálogo atual durante migração ou GET.
5. Jobs, callbacks, commits de arquivo e efeitos da moderação entram no corte.
   Trabalho infantil financiado/criado por A continua pertencendo à criança.
   Reconciliação financeira e limpeza precisam de propósito operacional próprio;
   uma exceção genérica à cerca não é aceitável.

## Members: caminhos que precisam fechar juntos

| Conjunto | Código e situação confirmada |
|---|---|
| Contexto preparado | `learning-storage-context.ts` e `learning-lesson-context.ts` já levam identidade infantil, janela, binding e proveniência ao efeito. O recibo local agora cerca somente adult_account, e a purga toma members-account:A → creation-quota:A na ordem dos writers nativos. Não substituíram todos os consumidores legados. |
| Contrato legado | `domain/ports/learning-repository.port.ts:LearningOwner` contém apenas usuário e conta. `learning-owner-lock.ts` usa members-account → creation-quota e consulta a cerca global. Precisa ser substituído pelo caminho qualificado no corte A1+A2. |
| Jornada adulta | `adult-profile.repository::save` e `adult-journey.repository::freezeGranted` agora consultam a cerca adulta depois do lock de conta. O segundo cobre as concessões adultas de `creator-journey-course-grants`. Captura coletiva toma SHARE da tabela de recibos antes das outras fontes; a purga toma ROW EXCLUSIVE antes de conta/quota. Não adicionar conta depois dos locks coletivos. Provas abaixo; qualificação remota do novo SHA pendente. |
| Gamificação | `award`, `claimMission`, férias, liga e gasto de moedas possuem proteções diferentes. Incluir a concessão idempotente de inventário; audiência do curso em AwardInput não prova namespace do ator. |
| Avatar e quarto | `avatar.repository`, `room.repository` e `morada-house.repository` ainda têm escritas diretas. Arquipélago reutiliza lockLearningOwner e precisa preservar a criança mesmo quando o UUID coincide. |
| Aprendizagem antiga | `learning.repository`, quiz e submissão usam o lock antigo; progresso, posição de vídeo, certificado e avaliação têm caminhos sem a mesma barreira. restorePrevious/markReviewed perdem a identidade discriminada. |
| Arquivos | `creations.repository`, `pinta-causal-store`, `pinta-palette-write-state` e `studio-sealed-write-state` precisam cercar reserva e commit/publicação tardia, não só o upload. Métodos que recebem apenas usuário/item precisam de sujeito qualificado. |
| Pensa e IA | Projetos, operações, equipe, voz, checkpoints, recompensas, builder e uso de IA possuem ordens de locks e papéis financeiros próprios. Audience opcional em PensaActor/StudioAiActor não deve virar classificação implícita. |

A composição ainda usa os repositórios antigos de aprendizagem em caminhos
reais. Não fechar046002 por alterar apenas os adapters preparados. A integração
de leitores/escritores A1+A2 continua conjunta, incluindo os demais produtores
de fatos acima e os efeitos que ocorrem sem request de navegador.

### Núcleo nativo corrigido em02/12

`adult_removal_peer_receipts` já é gravado atomicamente com os DELETEs. Sua
existência para o alvo é cerca terminal exclusivamente no ramo adult_account
de withLearningStorageRead/Write. A purga trava operação → conta → quota antes
de conferir replay/propósito/efeitos. Writer anterior termina antes da limpeza;
writer posterior espera e recusa ao ver o recibo. Não instalar cerca global da
conta criadora: learner_profile mantém seu ciclo, mesmo com UUIDigualA.

Provas reais Members: RED3 confirmou recriação tardia e ausência dos locks
compartilhados; GREEN8/51 cobre ambas as ordens, replay preservando a criança
com origemA/autorizadorB e propósito que vence durante espera sem deixar cerca.
Regressão do armazenamento:274pass/0fail/1220asserts, sem skips. Revisão
independente do delta sem achado novo; tipos/SQL do novo SHA ainda obrigatórios.
Plano: `docs/superpowers/plans/2026-12-02-cerca-terminal-aprendizagem-adulta.md`.

Este recorte não prova writers legados, jobs/R2 ou Hub e não autoriza V2. A
guarda local também não substitui a autoridade Auth, licença ou corte A1+A2.

### Perfil adulto e concessões da Jornada corrigidos em02/12

O predicado adulto compartilhado reúne a cerca histórica de conta inteira e o
recibo terminal local. O perfil adulto recusa save403 após os locks existentes;
freezeGranted retornafalse antes de gravar capacidades, piso ou cursos. Não
alterar a Jornada Kids nem aplicar essa regra ao criador de um perfil infantil.

A captura coletiva exclui encerrados antes da paginação. A matrícula financeira
preservada não pode recolocar alguém removido na coorte pedagógica. Ela toma
SHARE da tabela de recibos como primeira barreira; a purga toma ROW EXCLUSIVE
nessa tabela antes de conta/quota/dados. A publicação continua sem locks de
conta por participante. Ambas as ordens esperam antes de cruzar o efeito.

RED4 reproduziu save tardio, concessões recriadas pela matrícula e falta da
barreira nas duas ordens. GREEN12/80 na suíte de remoção; regressão nativa274/1220
e Jornada/captura14/76 em dois bancos próprios, depois removidos. Sem skips.
Plano: `docs/superpowers/plans/2026-12-02-cerca-jornada-perfil-adultos.md`.
Revisão independente sem achado novo no delta; qualificação remota ainda pendente.

046002 continua aberta: demais produtores da tabela, legados, jobs/R2 e Hub
ainda precisam do protocolo completo;046003 e A1+A2 também continuam necessários.

## Hub: identidade, estado e arquivos

O Actor atual tem userId/accountId/kidsContext e papel/status derivados dos
headers confiáveis. Ainda não oferece um sujeito discriminado com proveniência
Auth atual e janela. Portas de escrita reduzem esse contexto a IDs/snapshots.

| Conjunto | Escritores a abranger |
|---|---|
| Conteúdo | create/update de thread e comentário; adoção, atualização, movimentação e toque de showcase. |
| Interação | add/remove de reação e markSeen. Reação trava conteúdo; leitura faz UPSERT direto. Ambos têm chaves físicas que não distinguem sujeito adulto/perfil. |
| Moderação | Report, appeal, visto, mute/ban e respectivas remoções. Moderador e sujeito alvo são identidades diferentes. Não classificar o alvo pela audiência atual do espaço. |
| Anexos | register/create e vínculo aos posts/comentários. ownerId sem namespace não basta para a remoção seletiva. |
| Publicação e jobs | prepare/finalizeStudioPublication, showcase-delivery, studio-event, notificações e recompensas. Proteção parcial por conta não cobre todos os caminhos. |

`content-lock.ts` organiza conta/reserva → thread → comentário/interação.
`assertStudioAccount` e a cerca antiga são usados apenas em parte da publicação;
o guard global antes do handler não serializa o efeito. O protocolo novo precisa
de ordem comum pelo sujeito, preservando a ordem de conteúdo já existente.

R2 faz parte da transação operacional: há upload de imagem anterior ao registro
de metadados e PUTs já assinados podem chegar depois da requisição. Exigir
intentos vinculados ao sujeito e compensação/limpeza de objetos tardios.
Não apagar prefixos do criador A para limpar trabalhos de crianças.

## Provas de fechamento

- Escritor real iniciado antes da cerca termina antes da limpeza; uma escrita
  posterior não recria dados, mesmo com autorização/URL de upload anterior.
- Repetição devolve resultado terminal idempotente. Não transformar um resíduo
  que reapareceu em sucesso pelo recibo antigo.
- UUID adulto igual ao perfil: adulto é cercado; infantil continua operando.
  Perfil criado ou pago por A continua com B, sem usar B como novo criador.
- Captura coletiva da Jornada não ressuscita concessões nem inverte locks.
  Jobs infantis continuam e reconciliação financeira pode encerrar obrigações.
- Objetos R2 tardios são identificados e limpos por intento/sujeito; nenhuma
  limpeza alcança material infantil por coincidência de UUID ou origem.
- Todos os escritores antigos são retirados ou seguem o protocolo completo.
  Conferir DI, rotas, workers e versões realmente implantadas, além dos testes.

046003 é outra barreira: definir a destinação dos dados retidos e a política
qualificada antes de aceitar um recibo como finalização. Preservação infantil
comprovada não é resíduo adulto; contagem retained>0 não pode ser tratada sem
classificação. A existência das credenciais do worker não qualifica a política.

O teste real A→B e a limpeza de QA já foram solicitados pela direção, mas
continuam pendentes dessas garantias e da implantação dos SHAs/migrations.
As variáveis de staging estão preparadas e a execução automática permanece false.
