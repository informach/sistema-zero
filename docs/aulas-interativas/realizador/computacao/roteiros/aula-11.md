# Um carrinho na oficina

Programar trajetos e ajustar o comportamento de um robô simulado diante de uma barreira.

EM13CO16 · EM13CO02 · EM13CO01

## Uma rota antes de soltar o robô

computacao-realizador-a11-p01

[engaging, energetic, conversational voice] O André ganhou um robô aspirador. Pelo aplicativo, ele monta a rota numa planta da sala, em quadradinhos: andar para a frente, virar, andar de novo. Entre a porta e a janela, o sofá ocupa o caminho reto. [curious] Se a rota começar indo reto da porta até a janela, o robô chega? Responda em voz alta. [short pause] [pleased, lively voice] Não chega: bate no sofá. [engaging, energetic, conversational voice] A rota é um programa, uma sequência de movimentos, e a ordem decide por onde o robô passa. Os mesmos movimentos, em outra ordem, contornam o sofá. Por isso vale testar a sequência na planta, um passo de cada vez, antes de soltar o robô na sala. [thoughtful] O que você ganha testando na planta, em vez de testar direto na sala? [short pause] [upbeat, encouraging voice] Guarde essa ideia, porque daqui a pouco é você quem vai levar o carrinho da oficina até a bancada.

**Na tela.** No "O André ganhou um robô aspirador.", sala do André: um robô aspirador redondo perto da porta, um sofá no meio e uma janela do outro lado; o André com o celular. No "ele monta a rota numa planta da sala, em quadradinhos", vista de cima desenhada: a sala vira uma grade de quadradinhos, com a porta, o sofá ocupando três quadradinhos e a janela. No "o sofá ocupa o caminho reto.", um contorno marca a linha reta da porta à janela, passando por cima do sofá. No "o robô chega?", a planta com a linha reta marcada e o robô na porta; câmera parada, e a cena espera. No "Não chega: bate no sofá.", o robô anda reto e para, com um xis redondo, na borda do sofá. No "A rota é um programa", ao lado da planta, uma fita de cartões de movimento (seta para a frente e seta de virar), ainda sem ordem definida. No "Os mesmos movimentos, em outra ordem, contornam o sofá.", os cartões trocam de ordem na fita; um trajeto pontilhado contorna o sofá, sem chegar a ser executado. No "O que você ganha testando na planta", a planta e a sala lado a lado, com o robô parado na porta das duas; câmera parada, e a cena espera. No "Guarde essa ideia", corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, uma grade de seis casas com um carrinho na saída e uma bancada no canto. Plano a plano em [aula-11.storyboard.md](../producao-flat2d/aula-11.storyboard.md).

**Faça você.** Chegue à bancada em três movimentos sem atravessar o bloqueio.

**Rever.** Uma rota é um programa: uma sequência de movimentos em que a ordem decide por onde o robô passa. Na planta da sala do André, ir reto batia no sofá, e os mesmos movimentos em outra ordem contornavam. Teste a sequência na simulação antes de soltar o robô.

**Pistas.** Qual casa vizinha da saída está livre? Depois do primeiro movimento, onde o carrinho está? Confira antes de escolher o próximo.

## O sensor decide

computacao-realizador-a11-p02

[engaging, energetic, conversational voice] No prédio da Débora, o portão da garagem fecha sozinho. Ele tem um sensor perto do chão: enquanto fecha, a cada movimento, confere se tem algo no caminho. [confident, clear, unhurried voice] Desliga esse sensor, ele vive parando o portão à toa. [curious] O portão está fechando e um carro entra na frente. Com o sensor ligado, o que o portão faz? Pense e responda. [short pause] [pleased, lively voice] Para. Em muitos modelos, ainda volta a abrir. [engaging, energetic, conversational voice] É uma regra com decisão: se o caminho está livre, continua; se não está, para. E a conferência acontece de novo a cada movimento, porque o mundo muda enquanto o portão anda. Uma lista fixa de movimentos não percebe isso. [thoughtful] Por que o portão confere o sensor a cada movimento, e não só uma vez, no começo? [short pause] [upbeat, encouraging voice] Agora é a sua vez: leve o carrinho até a bancada e, depois, programe o que ele faz quando o sensor encontra uma caixa.

**Na tela.** No "No prédio da Débora, o portão da garagem fecha sozinho.", entrada da garagem do prédio: um portão de correr meio aberto, com um sensor pequeno perto do chão; a Débora na calçada, com sacolas. No "a cada movimento, confere se tem algo no caminho.", o portão anda um pedaço de cada vez; a cada pedaço, um feixe pontilhado sai do sensor e volta. No "Desliga esse sensor, ele vive parando o portão à toa.", a Débora fala, apontando para o sensor; o portão fica parado no meio do caminho. No "Com o sensor ligado, o que o portão faz?", um carro desenhado na frente do portão, que está parado no meio do movimento; câmera parada, e a cena espera. No "Para.", o feixe do sensor encontra o carro, e o portão para; depois, volta um pedaço. No "É uma regra com decisão", a cena vira esquema: um losango de decisão com duas saídas, uma seta cheia e um sinal de parar, cada uma com a sua forma. No "a conferência acontece de novo a cada movimento", uma seta circular volta da ação para o losango, uma vez por movimento. No "Uma lista fixa de movimentos não percebe isso.", ao lado, uma fita de movimentos fixa, sem losango, que segue reto mesmo com o carro desenhado em traço no caminho. No "Por que o portão confere o sensor a cada movimento", o esquema com o losango e a seta circular, e a fita fixa ao lado; câmera parada, e a cena espera. No "Agora é a sua vez", corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, a grade com o carrinho e uma pista reta com uma caixa no fim. Plano a plano em [aula-11.storyboard.md](../producao-flat2d/aula-11.storyboard.md).

**Faça você.** Programe o sensor para o carrinho percorrer a pista sem bater.

**Rever.** Um sensor permite uma regra com decisão: se o caminho está livre, segue; se não está, para. No portão da garagem do prédio da Débora, a conferência acontece a cada movimento, porque o mundo muda enquanto o portão anda.

**Pistas.** O que o carrinho deve fazer quando a próxima casa está livre? E quando o sensor encontra a caixa? Há mais de um jeito seguro?

## Para observar

Teste uma rota e depois mude a primeira instrução. Explique quando uma lista fixa de movimentos deixa de servir e por que verificar o sensor antes de andar.
