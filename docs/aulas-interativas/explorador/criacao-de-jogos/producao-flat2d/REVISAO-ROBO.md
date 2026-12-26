# O robô explorador · Montagem de 26/12/2026

A versão de entrega tem “Fala revisada” no nome. A voz original da Helena e a participação do Zappy mantêm a mesma velocidade. As cinco partes conservam o roteiro. O tempo passou de 11min05,8s para 8min57,6s.

- Na parte 4, a pergunta termina em “agora” antes de esperar a resposta. Na parte 5, a Helena termina “solto” antes de tirar a mão e “verde” antes do percurso. A correção preserva as tomadas. A verificação das bordas detectou as três divisões na montagem anterior. Ouvi o MP4 corrigido inteiro e conferi separadamente as bordas das 54 pausas.

- A mão chega à gaveta durante a explicação. Na vez da criança, o toque no bloco coincide com o nome e o encaixe acompanha a descrição do desenho. A câmera mostra a seta escolhida antes de ir para o palco.
- O Dedé contorna a poça um passo por vez. A contagem no jogo acompanha as casas. O menu termina de mostrar as opções antes de destacar o quatro. Mantive a espera nas previsões, nos testes com Rodar e na chegada com palmas e pulo.
- A orientação da quinta parte sobre a escolha livre do foguete continua valendo com a ressalva descrita abaixo. Na página, a pista começa por uma posição em que o percurso funciona. A fala não cobre todas as casas possíveis.
- Conferi amostras de imagem das cinco partes, a conversa inicial, as contagens, a explicação do Som, as instruções da vez da criança e as quatro emendas. Não houve ensaio com alunos.
- A validação de movimento, receitas e conteúdo passou em 109 testes. O gerador conferiu 51 clipes e 1.173 planos dos oito cursos. Para as próximas montagens, use `proxima` para manter o destaque até a próxima frase e `p` apenas onde uma pausa foi escrita.
- O MP4 de 16.129 quadros tem 206 legendas, áudio de −18,4 LUFS e pico de −2,5 dB. As quatro emendas estão em 71,07, 204,73, 303,33 e 401,70 s. Os silêncios medidos nessas emendas foram 3,10, 3,22, 3,17 e 3,21 s. Reabri o EdAula e os cinco EdSVG. O teste verificou 61 quadros de diálogo do Zappy.
- No áudio final, com o mesmo limiar de −36 dB, os intervalos de pelo menos um segundo passaram de 111 para 24, incluindo as quatro emendas. Efeitos também interrompem um silêncio, por isso esta é uma medida auxiliar. Para localizar possíveis sequências de fala fragmentada use `scripts/cursos/estudio/conferir_cortes.py`.

## Histórico da versão substituída de 25/12/2026

Revisei o MP4 de 19.974 quadros da montagem concluída em 25/12 às 22h55. A cópia de entrega corresponde ao hash do projeto. Conferi imagens amostradas nas cinco partes, legendas, a entrada do Zappy, o teste da chegada com som e o trecho de envio. Os 61 quadros da participação do Zappy passaram no teste de articulação do pacote reaberto.

## O que a criança encontra

1. O desvio da poça apresenta a ideia de contornar um obstáculo. No jogo, é o cachorro. A bandeira verde inicia a demonstração. Testes de navegador passaram em larguras de computador e tablet.
2. O programa começa vazio. O vídeo passa pelas gavetas, mostra a mudança da seta e a subida. A criança pode prever o resultado no desafio ilustrado. O teste do desafio passou.
3. A comparação entre uma e quatro casas explica o segundo Andar. Os testes conferiram a ordem dos toques e a posição dos controles, inclusive Verificar projeto.
4. O terceiro Andar desce uma casa. O Som entra no fim. A palma de jogo é um efeito curto e discreto. Recomendo conferir a audibilidade em alto-falante de tablet durante a validação.
5. A demonstração põe o foguete logo à direita do cachorro. O projeto do exemplo passa com cima 1, direita 3 e baixo 1. O pulo é opcional. A janela de envio mostra Falar e Enviar.

## Ajuste e limite

O vídeo abre a escolha para qualquer casa livre. Mudar só o número do segundo Andar mantém a linha de chegada, e uma mudança de seta pode não bastar. Em particular, se o foguete ficar na linha por onde o robô já passa, o último passo pode afastá-lo do alvo. Mantive a exploração livre e acrescentei à atividade a posição exata do exemplo como ponto de partida e uma pista para recuperar o caminho. A narração original da outra sessão permanece no MP4. O manifesto revisado precisa acompanhar a publicação. Não testei as combinações de todas as casas nem fiz ensaio com crianças.

## Entrega

- 1920 × 1080 a 30 quadros por segundo, duração de 11min05,8s. Áudio integrado de −18,4 LUFS e pico verdadeiro de −2,5 dB.
- As partes seguintes começam em 88,37 s, 257,27 s, 383,4 s e 506,87 s. No primeiro corte medi 2,91 s abaixo de −36 dB e nos demais mais de 3,17 s. Não há fala atravessando esses cortes.
- Reabri um EdAula e cinco EdSVG. A pasta Editaveis estava com o ZIP de 24/12. Arquivei essa cópia no projeto de origem e coloquei o pacote de 25/12 no lugar.
