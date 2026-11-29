# Minha primeira peça: proposta do extra do Construtor

29/11/2026 · **Proposta de autoria.** Define a autoria; não declara mídia produzida nem publicação
realizada.

## 1. O que é

Fonte no currículo ([`creator-journey-curriculum.json`](../../../../packages/members/src/infrastructure/config/creator-journey-curriculum.json),
extras do Construtor, trilha 3D): "Conhecer Molda, salvar um modelo e importá-lo em uma cena
preparada." Origem: o Molda e o exemplo "Meu herói do Molda" do Estúdio. Extra opcional: não conta
para subir de posto, e nenhuma base depende da peça feita aqui.

É o par 3D do "Meu primeiro desenho no Pinta" do Faísca: a criação nasce num bloco de ferramenta
da aula e chega ao jogo por uma **vaga de arte**. Aqui a ferramenta é o novo **bloco de Molda**
(`{kind: 'molda'}`, core `molda-block.ts`) e a vaga leva um modelo 3D (`model3d`) aos materiais do
jogo.

## 2. Duas aulas

**Aula 1 · Conhecer o Molda e fazer a peça.**

1. **O Molda, a oficina 3D** (explicação): o foguete pronto no bloco do Molda, as formas de que ele
   é feito, e as ferramentas mostradas nele (escolher a peça, Mover, Girar, Tamanho, cor e
   Desfazer; o Molda guarda sozinho cada mudança) e o contador de triângulos. A Debinha pergunta se dá para fazer qualquer coisa
   e se a peça vai para um jogo.
2. **O seu Passo a passo do projeto** (material).
3. **Adivinhe o que cada ferramenta faz** (explicação, quiz): Tamanho não troca a forma; as
   ferramentas mudam só a peça escolhida; meia volta vira a rampa para o outro lado; a bola usa mais
   triângulos que a caixa; o nome `minha-peca` é o que o jogo usa.
4. **Faça a sua peça** (entrega no bloco de Molda): a criança monta a peça que quiser (o vídeo faz
   um foguete com cilindro, cone, bola e duas rampas, uma delas duplicada e girada), confere os
   triângulos e envia o modelo (sem passo de guardar: o Molda guarda sozinho, e o envio guarda
   antes). Concluir aula.

**Aula 2 · A peça no jogo.**

1. **A sua peça num jogo 3D** (explicação): o jogo da referência, o herói, o foguete na base e a
   mensagem que muda quando o herói encosta. O Dedé pergunta como a peça sai do Molda e se o herói
   consegue encostar nela.
2. **A peça em cima da base** (entrega no Estúdio): ver `minha-peca` em Modelos 3D; em Ao iniciar,
   **Criar o objeto peca com o modelo minha-peca tamanho 2** e **Colocar o objeto peca em x 4 y 2
   z -3**; em A cada quadro, **Mover peca com gravidade (chão: base)**, que faz qualquer peça
   (alta, baixinha ou larga) pousar na base, na altura do herói; testar com o herói. O desafio extra (o encontro do herói com a peça muda a mensagem) fica
   no Passo a passo. Verificar e enviar.
3. **O que a sua peça faz no jogo** (fechamento, quiz): o que é o `minha-peca`, a altura (y), o
   tamanho e o reenvio do modelo.

## 3. O bloco de Molda e a vaga de arte

`{kind: 'molda', start: {kind: 'empty'}, modelName: 'minha-peca', purpose: 'submission',
allowTools: 'basic', maxTriangles: 2000, artSlot: {name: 'minha-peca'}}`. A parte fecha com o
modelo enviado e em dia (`submissionUpToDate`); o servidor confere o teto de triângulos. O Estúdio
da Aula 2 tem `artSlots: [{name: 'minha-peca', mode: 'add'}]`, e o projeto de entrada não tem
nenhum modelo com esse nome (só `heroi-do-molda`).

**Por que começar vazio.** O objetivo é a primeira peça da criança. Um modelo pronto (a nave, o
cristal) abriria cheio de peças de outra pessoa, e enviar sem mudar nada já passaria no envio e
levaria ao jogo uma peça que não é dela. A faixa básica tem tudo o que a aula usa (peças, mover,
girar, tamanho, cor), e 2000 triângulos são folga para uma peça de formas simples (o foguete do
exemplo tem 232).

## 4. A cena 3D da Aula 2

O exemplo "Meu herói do Molda", trazido para o degrau `iniciante-3d` dos cursos: "Mostrar a cena
inteira" no lugar da câmera atrás do herói, "Fazer andar com as setas" com "Animar: parado toca
Acenar, andando toca Esticar" no lugar do Se com "está se movendo" (intermediário), fundo de cor
no lugar do céu em degradê (intermediário), e uma base dourada baixinha (uma caixa de 2,4 × 0,1 ×
2,4) no chão. **A base é baixa de propósito:** o encontro do Jogo 3D confere as caixas também na
altura, e a caixa do herói do exemplo é rasa (meia altura 0,09, medida no executor). Num pedestal
alto o herói nunca encostaria na peça, e o desafio extra seria impossível.

## 5. Objetivos (Aula 2, no servidor)

- **Montagem:** em Ao iniciar, `sz_g3d_create_model_file` com `NAME: peca` e `MODEL: minha-peca`;
  `sz_g3d_set_position` com `OBJ: peca`.
- **Execução:** o objeto `peca` com `userData.sz.modelFile` igual a `minha-peca` (ponto de
  conferência) e `userData.sz.modelLoaded` verdadeiro (o GLB virou a forma do objeto; antes disso
  ele é o cubo de reserva).
- **Extra:** o robô de navegação 3D leva o herói até a peça (`approachObject3d`) e o texto da
  página deixa de ter a dica das setas.
- Envio em dia.

O projeto de entrada não cumpre nenhum obrigatório; a referência cumpre todos, inclusive o extra.
A estrutura é conferida em `qa/minha-peca.test.ts`; a execução, no executor de verdade num
Chromium com WebGL (`qa/minha-peca-browser.ts`: correto passa tudo, sem a peça reprova os dois de
execução, com o modelo do herói reprova a peça, sem o encontro reprova só o extra).

## 6. Decisões editoriais

- **Gravação à mão nas partes do Molda.** O palco não monta no Molda: o Na tela dessas partes é
  prosa com as deixas da fala; só os gestos de página têm colchetes. A montagem no Estúdio segue os
  verbos do palco, como a troca da imagem do "Meu primeiro desenho". Por isso o curso não entra no
  `faisca-padrao.test.ts` (a entrega da Aula 1 não tem objetivo de projeto nem marcas do robô); as
  regras que valem (Debinha e Dedé nas frases marcadas, nada de "Salvo", verbos do palco e frases
  fixas de verificar e enviar na Aula 2) são conferidas pelo `minha-peca.test.ts`, pelo
  `validar-roteiros.py` e pelos testes comuns.
- **A ferramenta antes do raciocínio.** A Aula 1 não tem experiência: as ferramentas são mostradas
  no vídeo e o quiz pede previsões sobre elas antes de a criança montar.
- **Números inteiros** na Aula 2 (tamanho 2, x 4, y 2, z -3): sem vírgula nem ponto para a criança
  digitar.
- **A peça cai na base (29/11/2026).** O Jogo 3D encaixa o modelo pelo lado maior e põe o CENTRO
  dele no ponto do "Colocar o objeto": parada em y 1, só uma peça tão alta quanto larga encostava
  no chão. Uma peça larga (Caixa e Cone lado a lado) flutuava acima da base e o herói, de caixa
  rasa, nunca a alcançava, então o desafio extra reprovava. Com a gravidade (chão: base), qualquer
  forma pousa na base (objetivo `peca-na-base`; cenário `peca-larga` do `minha-peca-browser.ts`).
- **Os rótulos do envio do Molda** (Enviar meu modelo, Modelo enviado!) são os do bloco de Molda do
  member-shell (`lesson-copy.ts`).

## 7. Fora do escopo

Pintar a peça (aba Pintar), animar no Molda, as faixas intermediária e profissional, trazer a peça
para o Estúdio livre ("Trazer do Molda") e publicação no Mural.

[Posto Construtor](../README.md) · [Regras da jornada](../../../jornada-do-criador.md)
