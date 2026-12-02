# Eficiência da implementação — decisão de01/12/2026

A direção mudou a organização em01/12: duas sessões Claude Code implementam
e esta sessão coordena, revisa, valida, corrige e integra. A sessão da P1-10
assume fechar P1-02 como prioridade, preservando sua P1-10; a outra continua
P1-05. O estado local foi integrado conforme solicitação expressa, sem aceite
presumido. Repasse em repasse-implementacao-p1-02.md; coordenação compartilhada
em coordenacao-frentes.md. Esta decisão substitui a orientação anterior de
manter a distribuição até fechar P1-02. Não contornar dependências de identidade.

## Gargalos medidos

| Parte | Evidência | Consequência |
|---|---|---|
| Tipos globais | Run46669436899:52 scripts,24min43s em sequência | Ocupa o caminho serial do CI; uma falha aparece depois de testes caros |
| Testes web/serviços | Mesmo run:11min38s; run46673751316:14min41s | Trabalho pesado permanece no GitHub |
| Studio e navegador | Studio8–11min; shard Chromium até26min no run46673751316 | Validação completa tem custo real; não usar como espera entre tarefas independentes |
| Tipos antecipados | Run46692266042:11min23s total; interfaces10min09s | Acompanhar o job do domínio afetado assim que terminar, sem aguardar a interface para corrigir erro backend |
| SQL dirigido local | Última regressão de família:252 testes em47s | Não é o principal gargalo; usar casos dirigidos durante construção e regressão no fechamento do bloco |
| Fila global | Concorrência por branch preserva um CI/deploy ativo; novos pushes substituem pendentes | Código e revisão continuam enquanto a execução termina; integrar consumidor só após produtor realmente implantado |
| Processo de implementação | Muitos componentes preparatórios e registros repetidos sem fechamento do fluxo inteiro | Reduzir fragmentação e documentação repetida; priorizar conclusão do caminho funcional |

Esses dados não permitem atribuir um percentual exato à escrita, análise ou
revisão. Não foi encontrada justificativa para retirar testes ou declarar uma
etapa concluída por componentes isolados.

## Ajuste concreto do CI

Os52 pacotes com script typecheck são descobertos dos manifests, distribuídos
em quatro jobs e executados sequencialmente dentro de cada runner de16GB, com
heap de8GB. As durações reais do run46669436899 servem apenas para balancear:
pacotes novos continuam obrigatórios mesmo sem duração registrada. Falhar um
pacote não impede verificar os seguintes nem os outros grupos.

O check obrigatório ci depende dos quatro grupos e executa sempre sua barreira
inicial: qualquer resultado diferente de success falha o check, incluindo skip
e cancelamento. O deploy continua dependendo desse check e dos outros jobs.
Concorrência da staging, validações, comandos de implantação e gates não mudam.

Prova de equivalência contra984273efa:64 outros passos do job ci idênticos,11
outros jobs idênticos,52 pacotes exatamente uma vez e nenhuma redução de escopo.
SHA dos64 passos: b6a687f5c277d91b21beb96b146b61e54308b24f2d529fa2e81f298e43bd059b.
Testes27/176 verificam o comando real em fixture com lock exclusivo de compilador,
continuação após falha, cobertura independente e a barreira do check obrigatório.
Revisão independente limpa. Nenhum typecheck pesado foi executado localmente.

Estimativa usando a carga medida: grupos370,54/371,17/370,52/371,21 segundos,
contra1.483,44 segundos antes. Isso projeta cerca de6,2min para a etapa de tipos,
mais preparação/fila. É estimativa; o novo tempo real e a redução do CI total
precisam ser medidos na execução GitHub. Os outros testes continuam custando tempo.

## Protocolo de execução a partir de agora

O recorte novo de recuperação Admin foi antecipado no workflow suplementar de
interfaces, mantendo as demais suítes. Em920, o passo passou antes do término
do conjunto. O CI25dd revelou depois uma espera E2E caduca no envio Pinta:
o trace mostra document-delivery200, mas a espera ainda procurava submission.
Correção só do predicado e provaart-slots também antecipada no suplemento;
instalação usa a CLI do consumidor correto. Não aumentar timeout, retirar teste,
cancelar CI ativo ou interpretar sucesso do passo como deploy/aceite da fase.
Os artefatos dessa prova passam a ser guardados no suplemento também.

### Falha transitória de leitura do GitHub

O deploy do run46700393677 falhou em01/12 às18:31UTC, antes de acessar os
provedores: HTTP502 ao ler jobs da tentativa2 do run42395459881, requisição51.
O job ci havia passado; não foi um cancelamento por mudança de HEAD.
O adapter agora repete apenas GETs500/502/503/504, mesma URL, no máximo três
tentativas e pausas250/1000ms. HTTP permanente, limite de uso, rede, JSON e
paginação inválidos continuam recusados. Não troca baseline, não reduz histórico,
não repete mutações nem muda gates. Diagnóstico conserva só campos permitidos.
Prova dirigida RED0/1→GREEN99/0/242; revisão independente limpa. Evidências em
processo-ci-baseline-502-{red,green}.log. Publicação não comprova novo deploy.

No run46711273374, os quatro jobs de tipos levaram7min02s,9min00s,10min21s e
8min52s incluindo preparação, contra24min43s da execução serial medida antes.
Um grupo falhou no teste legado da P1-03 que ainda fornecia degrau ao jogo;
o check ci recusou corretamente a implantação. Não é aceite de tipos desse SHA.

- Concluir blocos funcionais ligados aos aceites da P1-02. Criar auxiliares somente quando necessários ao fluxo; não abrir novas frentes de recursos.
- Enquanto CI ou review de um bloco roda, construir o próximo bloco independente, com contratos estáveis. Falha que invalide esses contratos tem prioridade sobre trabalho dependente.
- Manter no máximo dois blocos funcionais em construção ou revisão. A fila de CI global do mesmo conjunto não é autorização para acumular implementação sem revisão.
- Durante construção, executar os testes específicos das mudanças. Rodar a regressão do domínio no fechamento do bloco; repetir quando houver mudança funcional, falha ou preocupação concreta nova.
- Revisar o fluxo completo e os riscos reais, em paralelo ao desenvolvimento independente. Não repetir a mesma revisão integral a cada ajuste de tipagem ou comentário; revisar o delta correspondente.
- Registrar acompanhamento em execucao.json e checkpoint por bloco. Atualizar CLAUDE/ADRs apenas para invariantes ou arquitetura duráveis, sem copiar contagens de cada rodada para todos os documentos.
- Separar implementado, validado, integrado e implantado. A espera pelo CI não paralisa código independente, e código preparado não comprova fluxo integrado ou produtor implantado.

P1-02 permanece aberta. O próximo trabalho é concluir a desvinculação Auth e
os consumidores/purgas por namespace, integrar o fluxo preservando B e realizar
o aceite completo da etapa. Sem confirmar/remover contas reais ou operar produção.
