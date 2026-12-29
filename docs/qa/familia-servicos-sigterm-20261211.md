# Entrega de SIGTERM aos serviços

O diagnóstico do Multiplayer recebido de staging apontou que o comando
`bun run --filter ... start` não entregava SIGTERM ao processo do servidor.
A revisão encontrou o mesmo lançamento em onze outras configurações de serviço.

A reprodução usa contêineres descartáveis, sem rede, credenciais, volumes ou portas
publicadas. Cada um executa somente um servidor sintético com encerramento
assíncrono conhecido. Os runtimes vêm das imagens dos Dockerfiles de Auth,
API Gateway e Multiplayer. O script não importa os serviços nem consulta bancos.

RED49a2bf3c89/48703960972/job149710277602: o comando de workspace nas versões
Bun1.4.4,1.4.5 e1.3.11 iniciou o servidor no PID8 e terminou por SIGKILL/137,
sem `drained`. A entrada direta executou no PID1, registrou `drained` e saiu0
nas três imagens. O prazo de parada do fixture foi3s; os166/164/173ms da entrada
direta são medidas deste fixture e não representam a latência dos aplicativos.
A tentativa anterior2c31f9 falhou no leitor do próprio teste, pois o workspace
prefixa a saída. O leitor foi corrigido antes da reprodução acima.

Os onze serviços agora iniciam pelo arquivo do servidor, com o mesmo comando
no Dockerfile e no Railway. Arquipélago passa a conservar também no Dockerfile
o launcher de manutenção já usado pela sua configuração; ele importa o serviço
no mesmo processo. O Multiplayer conserva Bun1.3.11 e ganha o digest consultado
no registro oficial, sem trocar sua versão.

Regressão permanente: `scripts/ci/service-launch.test.ts` confere os quinze
lançamentos configurados; `scripts/qa/service-signal.mjs` roda no `ci-sandbox`
com as três versões e também observa o comando intermediário para comparação.
O mapa de passos do CI foi atualizado. Focais:22 casos/470 asserções, zero falhas.

GREEN600863425a/48704983130/job149713765593: as três entradas configuradas
executaram no PID1, confirmaram suas versões de runtime, registraram `drained`
e saíram0. O fixture levou135/134/139ms; o workspace de comparação continuou
terminando137 sem drenagem. Workflow temporário retirado após coleta.

O CI consolidado e o deploy ainda precisam ser conferidos. Depois da publicação é necessário observar o shutdown
real nos serviços e a drenagem das salas. Esta correção não publica produção.
