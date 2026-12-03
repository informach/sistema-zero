# Resolução operacional do legado de conversas

**Escopo:** inventariar resíduos da remoção adulta V3 sem atribuir um namespace por UUID, papel atual, audiência do espaço ou criador de uma criança. Este procedimento não executa classificações nem autoriza SQL manual de alteração. Nenhum dado operacional foi consultado nesta entrega.

## Inventário antes de finalizar

1. Ler o recibo Members pelo fluxo de remoção autorizado e conferir política, hashes, operação e alvo. `qualifyAdultRemovalPeerDestination` exige todas as chaves da política exata. Não reescrever recibos V2 para V3 e não reinterpretar categorias desconhecidas como zero.
2. Para cada categoria `requires_resolution` positiva, abrir um caso com IDs de artefato, tipo, contagem e hash da projeção exata. A consulta ocorre sob acesso operacional autorizado, em snapshot consistente, sem copiar texto, e-mail ou credenciais para logs/tickets. O recibo é um inventário histórico; também conferir o estado atual quando houver uma resolução posterior.
3. Para `legacy_broadcast_author_unknown`, o conjunto inicial é `members.teacher_broadcasts` cujo `author_id` coincide com o alvo. Isso é apenas um seletor de candidatos. Enumerar IDs ordenados e SHA-256 de cada linha/projeção versionada; não concluir que são adultos. Para contatos, conferir `adult_namespace_purge_artifacts` e os campos redigidos, mantendo fora da projeção o nome e a identidade da criança.
4. Conversas V1 não classificadas seguem o fluxo histórico de captura/classificação/importação já existente e a sua pausa da fonte. Não reabrir `canonical`, remover triggers ou adotar mensagens por UUID para resolver um caso. Uma raiz de conversa apagada é conferida pelo tombstone e recibo; jamais se reimporta para reconstruir o conteúdo.

## Contrato mínimo de uma decisão sobre autor V1

A entrega atual não possui produtor factual histórico que prove o namespace de todo autor V1, nem endpoint para registrar e executar essa decisão. Se houver candidatos reais, registrar a pendência e submeter à coordenação o seguinte contrato antes de implementar ou executar qualquer efeito:

- Operação própria, alvo da remoção, IDs ordenados de artefatos e SHA-256 de suas imagens/projeções versionadas; nenhuma seleção aberta por `author_id` no momento do efeito.
- Fatos Auth correlacionados ao sujeito e ao instante relevante; sessão própria atual de administrador para confirmar a decisão. Papel atual do autor, audience atual e conta pagadora não substituem proveniência histórica.
- Resultado explícito por artefato: `adult_account` comprovado, `learner_profile` comprovado ou `unresolved`. A ausência de prova continua `unresolved`; não se exige que o operador escolha um dos dois namespaces.
- Revisão das finalidades de cada campo: conteúdo adulto encerrado, registro operacional infantil, auditoria mínima e dado misto. O texto livre não vira tombstone por conveniência. A redação registra hashes original e redigido distintos, sem fingir que o hash antigo valida a nova imagem.
- Efeito sob locks do sujeito e da fonte, releitura integral das imagens/heads, comparação exata com o manifesto confirmado e janela original até o recibo. Mudança concorrente exige nova revisão; repetir a operação confirma somente o recibo original.
- Preservação explícita de crianças com UUID igual ao adulto ou criadas por ele. Nenhuma cascata por criador, nenhuma adoção por nome/e-mail e nenhuma alteração de mensagens já destinadas a um sujeito infantil comprovado.

Essa futura unidade precisa de reprodução SQL positiva e negativa, corrida nas duas ordens e replay antes de entrar em operação. O contrato não é uma API já implementada nem substitui o produtor factual ausente.

## Condição de saída

Inventário real vazio pode seguir a revisão da remoção, sem criar intervenção humana desnecessária. Qualquer ambiguidade positiva mantém `review_required/unresolved_data`; os outros resíduos de ferramentas/armazenamento também obedecem às suas categorias. A coordenação decide e revisa a unidade de resolução necessária. Não zerar contadores manualmente, não omitir categorias, não apagar dados infantis e não liberar Auth apenas porque a purga transacional de conversas passou nos testes.
