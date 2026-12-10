# Regressões da integração de 04/12/2026

A rodada global `47397541925`, no SHA `70227c955`, ficou reprovada. Todos os grupos de tipos, Multiplayer e Estúdio passaram; houve duas falhas nas regressões gerais. Este registro não transforma aquela execução em aprovada.

## Autorização do material do responsável

`parent-material-session.test.ts` criava `checkedAt` e `validUntil` com duas leituras do relógio. Uma virada de milissegundo fazia a janela ultrapassar os 2.000 ms aceitos pelo contrato. O teste isolado reproduziu HTTP 503 em vez de 302. A fixture agora deriva as duas datas de um único instante, como as demais fixtures do download. Nenhuma proteção do produto foi alterada.

A execução isolada depois da correção passou: dois testes, três asserções. No GitHub passaram também os quatro testes de proteção do download e os seis de sessão parental: 12 testes, 34 asserções em três processos.

## Teclas no percurso da ilha

O trace do Chromium mostra o primeiro `ArrowLeft` às 251.832 ms e o `ArrowDown` às 251.969 ms. A resposta deste último demorou até 252.652 ms. O herói andou com a primeira seta antes do acorde e saiu da faixa da ponte. Depois ficou preso em x=4, oscilando perto de z=0, sem voltar à ilha.

O condutor do teste agora envia as duas teclas sem aguardar uma resposta entre elas e solta todas em `finally`. Continua usando teclado real, posições observadas e o mesmo limite de 90 segundos. Geometria, colisões, velocidade e regras do jogo não mudaram.

## Conferência congelada

- Branch: `qa/multiplayer-integration-regressions-20261204`.
- SHA: `f3fa62c5a1778b19c44a931ada7de3946fd28dac`.
- Execução: https://github.com/informach/sistema-zero/actions/runs/47407221959
- Materials: 12 testes passam, 34 asserções.
- Chromium: quatro percursos da Ilha repetidos três vezes, 12 casos passam em 2,5 minutos.
- Biome: os dois arquivos passam. Os blobs integrados foram comparados com o SHA congelado.

A suíte global deve rodar novamente no commit integrado. Estas correções não encerram nenhuma MP-30 a MP-38 nem aprovam a nova prévia Multiplayer.
