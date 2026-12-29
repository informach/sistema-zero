# Regularização etária parental — A7/P1-02

Executar como um percurso completo, com revisão independente e verificações
dirigidas; tipos/build/navegador no GitHub. Não aprova política operacional,
ativa coorte, remove pessoas nem encerra P1-02.

## Resultado

O principal autorizado consegue conferir a situação educativa da idade de um
perfil canônico existente e, quando cabível, declarar o nascimento já persistido
sob a política publicada. A declaração permanece inconclusiva/insuficiente.
Revisão humana, consentimento, guarda, licença e admissão continuam distintos.
Caso exija revisão da equipe, a tela explica isso sem afirmar que enviou um
pedido inexistente ou que já conferiu a idade.

Referências: propostas originais somente leitura, capítulo02 e privacidade;
ADR003, afericao-etaria.md e regularização pendente da A7 em coordenacao-frentes.md.
Principal B pode agir sem compra/criador A presente. Não usar seleção financeira.

## Fatos e limites confirmados

- initial-profile-age-declaration fixa ageVersion1 e só serve à criação atômica.
  Não chamá-lo diretamente para um perfil existente nem alterar seus recibos.
- O ledger assuranceEvidence/Decisions já suporta sujeito, versão, nonce/hash,
  método e período. Não criar outra autoridade nem aceitar resultado/validade
  escolhidos pelo cliente.
- O qualificador recusa mais de uma decisão não revogada. Substituição de uma
  declaração elegível exige encerramento explícito na mesma transação.
- recordReviewed é administrativo e revoga fatos anteriores. Não chamá-lo por
  uma sessão parental nem promover declared_age a revisão humana.
- ProfileAdministration já resolve principal+organize_activities, SID próprio e
  custódia family_account/recovery_pending, inclusive perfil ainda pendente.
- O Admin já lê/revisa o sujeito educativo. Um novo workflow de solicitação
  humana durável não deve ser simulado por uma declaração ou por uma mensagem.

## Decisões do comando

1. Ator/SID/contexto vêm da sessão própria do responsável. Leitura exige
   principal+organize_activities; gravação exige também autenticação recente.
   Acompanhante/pagador/suporte/estudante não adquirem essa ação pelo diretório.
2. Alvo é learner_profile existente. A data vem da linha atual travada; corrigir
   nascimento continua sendo a operação de cadastro com seu CAS próprio.
3. Comando estrito: requestId, expectedProfileAgeVersion, versão esperada da
   guarda e política/versão/hash/método exibidos, com confirmação literal.
   Não recebe faixa, nascimento alternativo, confiança, resultado ou validade.
4. Só educational_access/profile, método declared_age e política publicada.
   Regras e prazo vêm do documento real. Rascunho/retirada/ambiguidade recusam.
5. Não substituir avaliação humana por declaração, não selecionar um positivo
   antigo mais favorável e não reabrir evidência deliberadamente revogada.
   Esses estados orientam revisão administrativa. Uma declaração fraca atual
   ainda válida não exige repetição; mostrar a situação atual sem novo efeito.
6. A nova declaração só substitui declaração anterior elegível, ou trata a
   ausência comprovada. Estado incoerente falha fechado. O qualificador atual
   continua decidindo educação restrita conforme a política; não há admissão
   automática, fonte paga, permissão social ou consentimento novo.
7. Recibo histórico e qualificação atual são respostas distintas. Hash estável
   do comando normalizado, com domínio próprio, sem SID renovável ou horário
   calculado. Sob autoridade atual, replay precede exigência de nova versão/
   política e não renova a avaliação. Colisões com revisão/revogação conflitam.

## Ordem transacional existente

Conta advisory profile:ator → users do ator → profiles alvo FOR UPDATE →
withCurrentParentCommand/guarda atual → age-assessment-op:ator:requestId →
age-assessment:profile:perfil:educational_access →
assurance-policy:educational_access:profile.

Conservar a janela original até o efeito/projeção final. Não fazer HTTP sob
locks. Expiração após INSERT desfaz substituições, evidência, decisão e auditoria.
O replay continua exigindo autoridade atual sobre o perfil, sem depender do
login do cadastrador ou da capacidade financeira de B.

## Implementação e aceite do bloco

- [x] Contratos Core mínimos de revisão/comando/recibo, com invariantes de
  perfil/versão/política e separação entre declarado, revisão necessária e
  indisponibilidade. Não expor notas administrativas, autor ou prova bruta.
- [x] Extrair somente validação comum de política declaratória e primitivas
  necessárias. Manter os protocolos distintos de criação inicial, declaração
  existente e revisão administrativa. Não duplicar regras pedagógicas/etárias.
- [x] Porta e serviço parental próprios; reader RRreadonly com autoridade até
  o retorno. Writer sobre ledger existente, locks/CAS/nonce e substituição
  atômica apenas dos fatos elegíveis. Gerar migration oficial somente se a
  inspeção provar necessidade de persistência adicional, nunca SQL improvisado.
- [x] Compor Auth/rota/Gateway/BFF com sessão do documento, no-store,
  validação do alvo e falhas explícitas. Não reutilizar endpoint administrativo.
- [x] Integrar à ficha nativa somente para principal autorizado. Reusar
  ParentShell/kids-carta/fontes/tokens/consent cards e o fluxo de conflito/retry;
  preservar comando e nonce após perda de ACK. Não alegar verificação humana.
- [x] Cobrir dados antigos sem declaração, declaração vencida, política trocada,
  nascimento alterado e perfil pendente; avaliação humana ou revogação anterior
  permanecem intactas quando a autodeclaração não cabe. Mostrar encaminhamento
  administrativo real, sem criar concessão para contornar pendência.
- [ ] SQL real: B principal sem A; acompanhante/pagador/perda de principal/SID
  negados; corrida com nascimento, revisão humana e retirada de política;
  revisão humana intacta; nonce divergente e entre finalidades; replay após
  SID/cadastro/política novos; expiração durante INSERT com rollback integral.
- [ ] HTTP/transportes/páginas reais e navegador320/390/768/1280; privacidade,
  recuperação, foco e erros. Não confundir transporte controlado com implantação.
- [ ] Revisão independente, correções, CI do SHA e registro de limites. Concluir
  este bloco somente com percurso inteiro; A1+A2/046002/003/A8 permanecem próprios.

Implementação preparada de ponta a ponta, sem DDL novo nem política publicada
em staging. SQL12/61 dirigido, regressões anteriores345/1949+62/298, UI40/155,
transportes34/254, Core3/22, domínio18/48 e Gateway3/170. Revisão independente
encontrou uma classificação indevida de404 desconhecido; corrigida. Corrida
real com nascimento e substituição atômica têm prova; ampliar interleavings
de revisão/retirada continua como qualificação complementar. Browser e tipos
do novo SHA, inspeção visual e aceite integrado permanecem pendentes.
Guia: [regularização etária parental](../../implantacao/fase-1/regularizacao-etaria-parental.md).
