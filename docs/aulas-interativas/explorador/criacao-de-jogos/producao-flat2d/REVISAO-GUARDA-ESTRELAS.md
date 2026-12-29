# Guarda-estrelas · revisão de jogo, atividade e vídeo

## O que a criança investiga

Na primeira aula, a Helena explica que cada cesta vale uma estrela de papel e que o Dedé devolve uma se errar. Ele acerta duas e erra a terceira. O mural mantém as duas estrelas visíveis durante a pergunta e só depois mostra a devolução. Na praia, as figuras fazem a mesma conta. Abaixo do palco, a criança escolhe quem vai programar. Na mesa, monta a regra. No palco, toca para jogar. No canto superior direito, confere quantas estrelas tem.

Na segunda aula, o gato recebe o programa do início e da vitória. O quiz pede uma previsão com uma estrela inicial e mais uma no toque. A criança compara os desenhos de uma, duas ou três estrelas com o resultado e pode tentar outra vez. A demonstração de perder duas estrelas fica para a etapa livre.

Quando a criança abre o projeto em outra etapa, a mesa pode mostrar só parte dos grupos. Na aula 2, a mão desliza pelo espaço vazio até o grupo do Juntar. A fala indica a posição e a cor do Som. O tutorial “Como fazer” é que ensina a operar a mesa. Na criação livre a criança muda uma regra por vez. No desafio extra, o gato devolve o valor inicial. A vitória segue no Juntar e os dois grupos do gato continuam separados.

## Verificações antes de entregar

- Jogue no computador e no tablet. Antes da bandeira o palco espera. Toque na estrela duas vezes, no pássaro e na estrela mais duas vezes. O placar passa por 1, 2, 1, 2 e 3 e termina a partida. Quando não existe um valor inicial programado, o primeiro toque não pode abrir um painel e deslocar os personagens.
- Teste os seis projetos no Estúdio. Em “Ao tocar”, confira a figura e a quantidade. O pássaro deve tirar uma nas etapas guiadas. Vale tirar duas na criação livre. A meta é três no grupo do gato. Som vem antes de Fim. O desafio de voltar à contagem inicial é opcional.
- Compare as falas de troca com as duas vozes isoladas. O intervalo final de “estrelas” do Zappy e o de “atrapalhar” da Debinha são mais longos que as marcas automáticas. A primeira resposta “Com uma!” só entra depois da pausa. Ao mudar uma tomada, refaça as marcações.

A aula 1 foi ouvida por inteiro no MP4. São 7.333 quadros a 30 fps, 100 legendas, três editáveis e duas janelas de corte (3,18 e 3,15 segundos). A fileira de personagens serve para escolher quem programar. No palco, a mão se afasta entre os toques. A explicação do número do bloco continua até a montagem, sem espera entre as frases.

- Compare o palco antes e depois do primeiro Rodar com “Começar com”. O indicador “Começou com” desloca o palco. Use as novas coordenadas dos três personagens também no vídeo e no teste de toques.
- No teste sem Fim, a festa toca e ainda dá para tirar uma estrela. Com Fim, o mesmo toque no pássaro mantém as três estrelas. Em Rodar, o jogo volta a uma. No desafio, toque na estrela antes de tocar no gato. O placar passa de uma para duas e volta a uma.
- Rode a verificação de roteiro antes de gravar novamente, inclusive depois de uma alteração de última hora. O teste de posições requer as receitas atualizadas e deve ser repetido depois da montagem.

A aula 2 tem 12.834 quadros a 30 fps, 167 legendas e quatro projetos EdiSVG no pacote. Ouvi o MP4 inteiro. A narração é só da Helena. Os três cortes têm 3,19, 3,25 e 3,17 segundos de silêncio. A espera para prever o placar termina antes da resposta. Na passagem do Juntar para o Som, por volta de 26,4 s da terceira parte do MP4, a câmera agora sai do plano anterior e chega ao próximo sem abrir o conjunto por um instante. Há um teste desse movimento em `camera.test.ts`.

## Reprodução

Siga o [guia de produção](README.md) para capturar a tela real de `guarda-estrelas`, extrair a arte e importar as tomadas. Em seguida, na raiz do repositório, rode os comandos abaixo.

```powershell
python -B scripts/cursos/estudio/arte_guarda_estrelas.py
python -B scripts/cursos/estudio/receita_guarda_estrelas.py 1234567
bun test docs/aulas-interativas-tecnico/qa/guarda-estrelas-producao.test.ts
```

Confira cada MP4 com som e repita a verificação dos diálogos a partir dos projetos extraídos do ZIP.
