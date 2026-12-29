# P1-11 — revisão da entrega externa

Entrega: `D:/sz-p111-20261203`, `747bcfae4..c448dad63`, base `d7b33ee02`.
Estado: recebida para conferência, não publicada, sem aceite. Esta revisão é de
código; não representa execução de testes, Auth real, R2 ou aprovação visual.
Root mantém os ajustes, integração, implantação e aceite. O fechamento prioritário
de P1-02/P1-03/P1-05/P1-09 continua.

## Parecer

O player oferece um percurso compreensível e preserva a separação entre biblioteca
e gamificação. Os commits e os limites declarados permitem revisar a entrega.
Entretanto, não basta acrescentar uma migration: há bloqueios funcionais e de
integração com a identidade e os direitos atuais. A composição que já monta o
player no checkout externo não deve entrar ativa antes dessas correções.

## Achados consolidados

| Prioridade | Problema e referência no checkout externo | Ajuste necessário |
|---|---|---|
| Alta | `activity-attempt.service.ts:199` descarta contexto/janela; `activity-attempts.repository.ts:193` grava em outra TX sem a cerca compartilhada. A dupla também perde as duas janelas de guarda. | Levar os contextos qualificados até o último SQL/COMMIT, com orçamento original e ordem de travas compatível com P1-02. Espera por lock não renova autorização. |
| Alta | `schema.ts:5918` e os demais registros guardam IDs, mas não origem/geração Auth UTC6 com FK para a âncora atual. | Proveniência explícita nas tentativas, participantes, autoria de revisões, operações e Jornada. Um perfil recriado ou outro namespace não pode receber o histórico anterior. |
| Alta | `journey-execution.service.ts:54` e `:95` usam criador A na consulta comercial, em vez de C factual. | Reutilizar autorização qualificada de curso e V1 com sombra. B autoriza, A é origem histórica e C é a fonte comercial factual; não intercambiar. |
| Alta | `activity-attempt.service.ts:345` exige `familyId`; a entrada da dupla repete a suposição. | Representar `legacy_private` qualificado com família nula, sem fabricar família ou pagador. Aplicar as regras de dupla conforme a autoridade realmente disponível. |
| Alta | Leitura de retirada por segurança precede a TX que salva, confere ou conclui; não há trava comum com a retirada P1-10. | Serializar pela atividade/revisão e reler após a espera, nas duas ordens da corrida. Um 410 posterior não desfaz o efeito já gravado. |
| Alta | `activity-player-route.ts:370` grava R2 e depois confirma metadados; falta intenção exata, prova de bytes e integração com retirada/purga. Leituras não conservam a fronteira factual até os efeitos. | Protocolo contextual de arquivo por tentativa/sujeito/geração, com aceite e confirmação qualificados. Não emprestar a licença de editor livre nem confiar em SHA/bytes enviados pelo browser. |
| Alta | `activity-attempt.service.ts:395` chama continuidade após COMMIT; `:528` engole falha sem obrigação durável de reparo. | Gravar início coberto atomicamente, ou obrigação durável na mesma TX que preserve fonte e prazo originais. Replay precisa reparar sem exigir compra novamente. |
| Alta | `core/activity-attempts/index.ts:319` transforma `native_check` sem projeto associado em declaração da criança. | Recusar associação editorial incompatível ou vincular explicitamente ao projeto verificável. Nunca rebaixar o critério automático silenciosamente. |
| Média | Conclusão da dupla em `activity-attempt.service.ts:965` não fixa projetos/evidências usados. A leitura usa a última revisão compartilhada. | Fixar referências e hashes na conclusão; a edição posterior do irmão não modifica o resultado histórico já concluído. |
| Média | Catálogo e opções de dupla cortam as primeiras 24 bibliotecas antes de verificar cobertura. | Paginação completa e correlacionada: possuir somente a biblioteca 25 não pode produzir acervo vazio. |
| Média | `core/activity-attempts/index.ts:460` usa a primeira declaração correspondente e pode ignorar ajuda posterior da mesma revisão. | Definir consolidação factual que preserve ajuda válida e autoria. Testar declarações repetidas, sem transformar participação assistida em independente. |

As referências completas e os cenários foram conferidos nas duas revisões
independentes. Root deverá reproduzir os bugs com provas dirigidas ao corrigir;
os cenários desta revisão não são resultados de execução.

## Decisões sobre F1, F2, F3 e F5

**F1 — migration.** A reserva de integração é 0229, após a 0228 da coordenação.
Não gerar no snapshot antigo, renomear SQL ou copiar o schema inteiro do checkout
externo. As sete tabelas não duplicam nomes atuais, mas precisam das correções de
proveniência e coerência antes de transpor suas definições/exports ao schema atual.
A geração oficial cabe à coordenação, com revisão do delta e prova desde zero.
Se outra base P1-02 precisar de DDL antes, Root comunicará a sequência revisada;
uma reserva não justifica criar migration vazia ou furar o prefixo oficial.

**F2 — arquivos.** Confirmado o bucket privado. `activity-materials/<sha256>`
coincide com a autoria atual: só leitura e somente material `learner` citado pela
revisão. `activity-attempts/` é um prefixo de recurso contextual, não uma concessão
de acesso: a liberação depende do protocolo corrigido de sujeito, tentativa,
geração, revisão e bytes. Não usar bucket público, prefixo arbitrário do cliente
ou editor livre como atalho.

**F3 — regras nativas.** Root fechará a ligação entre revisão publicada, critério,
regra imutável e etapa/projeto, usando o avaliador existente. É necessário registro
versionado de definição executável, validação editorial da associação, resolução
no servidor e evidência vinculada ao hash/revisão e à versão do avaliador.
Testar baseline incompleto, solução válida, projeto incorreto e indisponibilidade.
O resolver que sempre retorna indisponível permanece uma pendência; não substituir
critérios automáticos por autodeclaração para contorná-lo.

**F5 — publicação.** Sem janela de push/deploy neste recebimento. Integração
controlada e gates do SHA integrado precedem a publicação. Preservar os commits
locais; não há necessidade de a frente externa disputar os arquivos Root.

## Outros critérios de aceite ainda abertos

- Pinta, Molda e Pensa no player conforme a capacidade publicada da atividade.
- Exportação do projeto, com as regras de continuidade aplicáveis.
- Auth/Study/guarda e arquivos reais; dublês não fecham essas integrações.
- Navegador com editor real e revisão visual nas larguras previstas; tablet
  físico é evidência complementar, sem fingir que já foi executada.
- Ajuda contextual, origem dos recados e moderação coerentes com P1-14.

Concluir em pausa permanece permitido conforme a proposta; isso, por si só,
não é achado. Ajuda declarada também não reduz mérito, mas precisa ser preservada
corretamente no registro de participação.
