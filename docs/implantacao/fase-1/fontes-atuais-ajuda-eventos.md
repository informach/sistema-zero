# Fontes atuais para ajuda e eventos de aprendizagem

Estas leituras privadas do Auth fornecem fatos atuais. Não concedem um plano,
permissão parental, licença de curso ou aprovação de um trabalho assíncrono.
Não há migration, variável nova, seed comercial nem ativação de venda neste recorte.

## Vínculos usados pela ajuda

`POST /auth/internal/profile-help-affiliations` recebe
`{purpose: 'profile_help_affiliations', profileId}`. Responde o mesmo pedido,
todos os IDs de instituições com vínculo de aluno ativo e no prazo, em ordem,
`checkedAt` e `validUntil`. A consulta exige perfil ativo e admitido, usa o
namespace de perfil e não depende do login do criador histórico.

A lista abreviada do JWT deixa de participar da decisão. Um vínculo criado
depois do login aparece na próxima consulta. Até uma lista vazia exige Auth
disponível. Falha, resposta de outro perfil, expiração ou resposta incompleta
nunca significam ausência de vínculo. A proteção de recursos de 100 vínculos
retorna indisponibilidade ao ser excedida; não devolve os primeiros 100 como
se fossem toda a lista. Esse teto não é uma limitação de plano comercial.

A leitura usa um snapshot SQL e prazo de até dois segundos, iniciado antes de
esperar uma conexão. O próximo início ou fim de um vínculo pode abreviar esse
prazo. O consumidor preserva o menor prazo entre identidade, origem de aula,
transporte, vínculos e ciclo do perfil até a transação que aceita o pedido.

Essa fonte não escolhe a instituição principal. Na fase 1, sem vínculo ativo,
a ajuda geral segue ao Sistema Zero; com vínculo e sem principal comprovada,
o pedido permanece privado com a família. A escolha e o destino institucional
pertencem ao contrato da fase 2. Não selecionar automaticamente a única
instituição e não redistribuir conversas antigas por uma mudança de vínculo.

## Ciclo atual para eventos aceitos

`POST /auth/internal/learning-event-delivery-lifecycle` tem propósito próprio,
nonce de operação e seleção ordenada de sujeitos discriminados. Conta adulta
e perfil infantil com UUID igual são dois sujeitos diferentes. A resposta
correlaciona a seleção, conserva a geração do cadastro com microssegundos,
informa o estado atual e tem hash canônico e prazo original de até dois segundos.

O serviço que executa o evento ainda deve comprovar seu recibo durável de
origem, comparar o sujeito e a geração aceitos, aplicar as cercas locais e
gravar o efeito com sua confirmação na mesma transação. Uma sessão ou licença
antiga não vira autorização durável de job; uma leitura nova não muda o dono
do recibo aceito. O encerramento adulto não cerca uma criança pelo criador.

O novo propósito distingue o registro privado legado comprovado de uma
custódia explícita e de um registro inconclusivo. `legacy_private` exige os
predicados reais já usados na área parental: perfil ativo e admitido, sem
custódia explícita, sem qualquer histórico de guarda e com a conta criadora
atualmente ativa. `custody = null` sozinho não comprova essa condição.
A forma e os bytes canônicos da fonte de conversas v1 permanecem preservados.

## Conferência e limites

As rotas exigem token interno, recusam Bearer e cabeçalhos de identidade
injetada e respondem sem cache. Não expõem nomes, e-mails ou textos de recados.
As provas SQL/HTTP usam bancos GUID descartáveis e migrations oficiais:

- `auth/tests/db/profile-help-affiliations.test.ts`: lista vazia, 12 vínculos,
  vínculo pós-login, fim/início próximo, namespace distinto, criador removido,
  perfil pendente/arquivado, limite, rota privada e expiração sob lock.
- `auth/tests/db/learning-event-delivery-lifecycle.test.ts`: geração,
  namespaces, ciclo atual, registro legado, hash, rota privada e timeout SQL.
- `core/tests/learning-event-delivery-lifecycle.test.ts` e regressão da fonte
  de conversas: seleção fechada e preservação do contrato anterior.

Os consumidores nativos de ajuda/eventos e o corte conjunto têm qualificação
própria. Publicar estas fontes não conclui P1-02, P1-03 ou P1-14 e não ativa a
remoção adulta. Na configuração de acesso parental, conferir a permissão
`communicate`: ela deve vir da política e da autoridade realmente aceitas;
nunca ampliar automaticamente uma guarda ou convite já emitidos.
