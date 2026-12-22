# Automação com teste

Gerar uma rotina de emissão de senhas, inspecionar a execução e distinguir limites de um teste.

EM13CO04 · EM13CO01 · EM13CO02 · EM13CO05

## Um programa que cria alarmes

computacao-realizador-a10-p01

[engaging, energetic, conversational voice] O médico receitou à Débora um remédio de 8 em 8 horas, por 2 dias. No celular, ela abriu o aplicativo de lembretes, informou o horário da primeira dose, o intervalo e os dias, e ele criou sozinho a lista de alarmes. Quem toca, depois, é o relógio do celular, seguindo essa lista. [curious] De 8 em 8 horas, por 2 dias, quantos alarmes o aplicativo precisa criar? Diga o número. [short pause] [pleased, lively voice] Seis: três por dia, em dois dias. [engaging, energetic, conversational voice] Repare que um programa produziu instruções para outro programa executar. Isso tem nome, metaprogramação: um programa cuja saída é um programa. Já um bilhete com 8 em 8 horas, colado na geladeira, é só um dado, e não toca nada. [thoughtful] Por que conferir a lista de alarmes que o aplicativo criou, antes de confiar nela? [short pause] [upbeat, encouraging voice] Guarde essa ideia, porque daqui a pouco é você quem vai gerar as senhas da oficina.

**Na tela.** No "O médico receitou à Débora um remédio de 8 em 8 horas", a Débora na cozinha, com uma receita médica desenhada, sem texto legível, uma caixa de remédio e o celular. No "ele criou sozinho a lista de alarmes.", no celular, três campos com ícones (primeira dose, intervalo e dias) entram numa caixa de engrenagem; dela sai uma lista de alarmes, com os horários escondidos. No "Quem toca, depois, é o relógio do celular", a lista de alarmes desliza para um relógio, que a recebe; uma seta liga a engrenagem ao relógio. No "quantos alarmes o aplicativo precisa criar?", a lista de alarmes com as linhas escondidas, sem contagem; câmera parada, e a cena espera. No "Seis: três por dia, em dois dias.", seis linhas de alarme acendem, três sob um dia e três sob o outro, com reloginhos sem números. No "metaprogramação", o esquema se completa: o programa que gera, à esquerda; a lista de instruções, no meio; o programa que executa, à direita. No "é só um dado, e não toca nada.", lado a lado: o bilhete preso à geladeira, parado, e a lista de alarmes ligada ao relógio. No "Por que conferir a lista de alarmes que o aplicativo criou", a lista de seis alarmes parada, com uma lupa vazia ao lado; câmera parada, e a cena espera. No "Guarde essa ideia", corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, um emissor de senhas e um contador com o número escondido. Plano a plano em [aula-10.storyboard.md](../producao-flat2d/aula-10.storyboard.md).

**Faça você.** Gere e execute a sequência de senhas 41, 42 e 43.

**Rever.** Um programa pode produzir instruções para outro executar, e isso se chama metaprogramação: o aplicativo de lembretes da Débora criou a lista de alarmes que o relógio do celular toca. Um bilhete com um número é só um dado e não executa nada.

**Pistas.** Uma etiqueta com um número consegue emitir uma senha? Quantas senhas o pedido lista? Cada uma precisa de quê?

## Travou ou está demorando?

computacao-realizador-a10-p02

[engaging, energetic, conversational voice] O celular do André está atualizando o sistema, e a barra parou em 99 por cento há vinte minutos. [curious] Dá para ter certeza de que travou? Pense e responda. [short pause] [pleased, lively voice] Não dá. Pode estar só demorando. [engaging, energetic, conversational voice] Por isso os sistemas usam um limite de tempo: passou do limite, interrompem. Mas parar no limite não prova que o programa nunca terminaria. [excited] Põe um programa para vigiar o outro e avisar se travou! [engaging, energetic, conversational voice] Muita gente já pensou nisso, Zappy. Só que está provado que não existe um vigia que acerte sempre, para qualquer programa e qualquer entrada. Esse é um limite da computação, e não falta de esforço. [thoughtful] Então, por que os sistemas usam um limite de tempo, mesmo sabendo que ele pode cortar um programa que ia terminar? [short pause] [upbeat, encouraging voice] Agora é a sua vez: gere as senhas da oficina e, depois, interprete um teste que parou no limite.

**Na tela.** No "O celular do André está atualizando o sistema", o André no sofá, com o celular na mão; na tela, uma barra de progresso quase cheia, parada; um relógio de parede ao fundo. No "a barra parou em 99 por cento há vinte minutos.", o ponteiro do relógio de parede anda vinte minutos; a barra continua no mesmo lugar. No "Dá para ter certeza de que travou?", a barra parada e o relógio parado; câmera parada, e a cena espera. No "Não dá.", ao lado da barra, dois futuros desenhados em balões: num, a barra chega ao fim; no outro, continua parada; nenhum é marcado. No "os sistemas usam um limite de tempo", uma ampulheta com uma linha de corte desenhada; quando a areia chega à linha, uma tesoura corta a barra. No "Põe um programa para vigiar o outro e avisar se travou!", o Zappy, pousado na ponta do sofá, longe da barra, fala, animado; o resto da cena fica parado. No "Muita gente já pensou nisso, Zappy.", Helena sorri para o Zappy; ele fica na pose pensando. No "não existe um vigia que acerte sempre", um vigia desenhado diante de uma fila sem fim de programas diferentes, com um ponto de interrogação sobre a cabeça; nenhum programa é marcado. No "mesmo sabendo que ele pode cortar um programa que ia terminar?", a ampulheta com a linha de corte e a barra parada ao lado; câmera parada, e a cena espera. No "Agora é a sua vez", corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, o emissor de senhas e um verificador com uma ampulheta. Plano a plano em [aula-10.storyboard.md](../producao-flat2d/aula-10.storyboard.md).

**Faça você.** Conclua o lote e interprete o limite da primeira tentativa.

**Rever.** Parar num limite de tempo não prova que um programa nunca terminaria: a atualização do celular do André, parada em 99 por cento, podia estar só demorando. E não existe um vigia que decida sempre, para qualquer programa e qualquer entrada, se ele vai terminar.

**Pistas.** Quantos pedidos faltavam quando o teste parou? O que esta execução mostra sobre outros programas, com outras entradas?

## Para observar

Compare uma etiqueta com um programa produzido pelo gerador. Troque o tamanho do lote. Como aprofundamento, diferencie uma rotina lenta da impossibilidade de um verificador geral de parada.
