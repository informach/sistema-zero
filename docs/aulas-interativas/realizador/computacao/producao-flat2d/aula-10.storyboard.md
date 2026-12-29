# Aula 10 · Automação com teste

Objetivo observável: Gerar uma rotina de emissão de senhas, inspecionar a execução e distinguir limites de um teste. · BNCC: EM13CO04 · EM13CO01 · EM13CO02 · EM13CO05 · Faça você: Gerar o programa que emite três senhas, e não uma etiqueta; depois, liberar o passo que faltava e interpretar o alcance de um teste interrompido no limite.

Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-10.md). Voz da professora: [aulas-realizador.elevenlabs.txt](../vozes/aulas-realizador.elevenlabs.txt). Alcance na BNCC: [ALINHAMENTO.md](ALINHAMENTO.md). Acervo e poses: [README](README.md).

## Clipe computacao-realizador-a10-p01 · Um programa que cria alarmes

Duração estimada: 70 s (pela fala) · Elenco: Helena, Débora adulta · Cenário: `cozinha-da-debora`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O médico receitou à Débora um remédio de 8 em 8 horas,” | conjunto | A Débora na cozinha, com uma receita médica desenhada, sem texto legível, uma caixa de remédio e o celular. | Helena `apresentar`; Débora `apresentar` | cozinha | situar |
| 2 | “ele criou sozinho a lista de alarmes.” | detalhe | No celular, três campos com ícones (primeira dose, intervalo e dias) entram numa caixa de engrenagem; dela sai uma lista de alarmes, com os horários escondidos. | Helena `apontar-d`, câmera parada no celular | receita | o gerador |
| 3 | “Quem toca, depois, é o relógio do celular,” | detalhe | A lista de alarmes desliza para um relógio, que a recebe; uma seta liga a engrenagem ao relógio. | Helena `apontar-d` | gerador | quem executa |
| 4 | “quantos alarmes o aplicativo precisa criar?” | detalhe | A lista de alarmes com as linhas escondidas, sem contagem; câmera parada. **Pausa de 4 s.** | Helena `escuta`; Débora `pensar`, boca em repouso | tudo | prever a saída |
| 5 | “Seis: três por dia, em dois dias.” | detalhe | Seis linhas de alarme acendem, três sob um dia e três sob o outro, com reloginhos sem números. | Helena `contar-dedos` | relógio | confirmar o aquecimento |
| 6 | “metaprogramação:” | comparação | O esquema se completa: o programa que gera, à esquerda; a lista de instruções, no meio; o programa que executa, à direita. | Helena `apresentar` | celular | nomear a ideia |
| 7 | “é só um dado, e não toca nada.” | comparação | Lado a lado: o bilhete preso à geladeira, parado, e a lista de alarmes ligada ao relógio. | Helena `apontar-e` | esquema | dado não é instrução |
| 8 | “Por que conferir a lista de alarmes que o aplicativo criou,” | detalhe | A lista de seis alarmes parada, com uma lupa vazia ao lado; câmera parada. **Pausa de 7 s.** | Helena `escuta`, boca em repouso | tudo | testar o programa gerado |
| 9 | “Guarde essa ideia,” | médio da professora | Corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, um emissor de senhas e um contador com o número escondido. | Helena `apresentar` | tela | passar a vez |

**Termina em:** o emissor de senhas e o contador com o número escondido; Helena olha para quem assiste.

**Acervo usado:** `helena`, `debora`; cenário `cozinha-da-debora`; objetos `receita-e-celular`, `gerador-de-alarmes`, `relogio-do-celular`, `bilhete-na-geladeira`, `senhas-da-oficina`.

## Clipe computacao-realizador-a10-p02 · Travou ou está demorando?

Duração estimada: 69 s (pela fala) · Elenco: Helena, André adulto, Zappy · Cenário: `sala-do-andre`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O celular do André está atualizando o sistema,” | conjunto | O André no sofá, com o celular na mão; na tela, uma barra de progresso quase cheia, parada; um relógio de parede ao fundo. | Helena `apresentar`; André `pensar` | sala | situar |
| 2 | “a barra parou em 99 por cento há vinte minutos.” | detalhe | O ponteiro do relógio de parede anda vinte minutos; a barra continua no mesmo lugar. | André `pensar`, câmera parada na barra | barra | a dúvida |
| 3 | “Dá para ter certeza de que travou?” | detalhe | A barra parada e o relógio parado; câmera parada. **Pausa de 4 s.** | Helena `escuta`, boca em repouso | tudo | separar demora de travamento |
| 4 | “Não dá.” | detalhe | Ao lado da barra, dois futuros desenhados em balões: num, a barra chega ao fim; no outro, continua parada; nenhum é marcado. | Helena `apresentar` e `joinha-baixo` | relógio | confirmar o aquecimento |
| 5 | “os sistemas usam um limite de tempo:” | detalhe | Uma ampulheta com uma linha de corte desenhada; quando a areia chega à linha, uma tesoura corta a barra. | Helena `apresentar` | barra | o limite prático |
| 6 | “Põe um programa para vigiar o outro e avisar se travou!” | próximo | O Zappy, pousado na ponta do sofá, longe da barra, fala, animado; o resto da cena fica parado. | Zappy `falando` | barra | a ideia tentadora |
| 7 | “Muita gente já pensou nisso, Zappy.” | médio da professora | Helena sorri para o Zappy; ele fica na pose pensando. | Helena `apresentar`; Zappy `pensando` | barra | acolher a ideia |
| 8 | “não existe um vigia que acerte sempre,” | comparação | Um vigia desenhado diante de uma fila sem fim de programas diferentes, com um ponto de interrogação sobre a cabeça; nenhum programa é marcado. | Helena `apresentar` | sala | o limite da computação |
| 9 | “mesmo sabendo que ele pode cortar um programa que ia terminar?” | comparação | A ampulheta com a linha de corte e a barra parada ao lado; câmera parada. **Pausa de 7 s.** | Helena `escuta`, boca em repouso | tudo | justificar o limite prático |
| 10 | “Agora é a sua vez:” | médio da professora | Corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, o emissor de senhas e um verificador com uma ampulheta. | Helena `apresentar` | tela | passar a vez |

**Voz do Zappy:** “Põe um programa para vigiar o outro e avisar se travou!” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Termina em:** o emissor de senhas e o verificador com a ampulheta na tela grande; Helena olha para quem assiste.

**Acervo usado:** `helena`, `andre`, `zappy`; cenário `sala-do-andre`; objetos `atualizacao-do-celular`, `limite-de-tempo`, `vigia-impossivel`, `senhas-da-oficina`.
