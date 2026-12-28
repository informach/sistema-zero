# Meu jogo de explorador • Explorador

## Antes de gravar

A primeira aula termina com o movimento do personagem. A segunda retoma esse movimento antes de acrescentar regra, placar e final. O nome Pingo identifica o gatinho da Helena. A criança pode desenhar outro personagem. A vaga do projeto é sempre `meu-heroi`.

- Jogue com a bandeira e o robô. O primeiro toque alcança a estrela e ela foge duas casas. O segundo toque ainda não basta. Deixe a descoberta do final para a criança.
- No Pinta, use Formas, Bola, cinco toques em Maior, Balde e amarelo. Confira o centro da folha após cada mudança de painel. Escolha Bichinho, arraste o rosto e experimente Feliz antes de confirmar. Confira a prévia do rosto depois de Pronto. Enviar meu desenho abre uma janela com Falar e Enviar.
- No Estúdio, a miniatura do desenho precisa aparecer também dentro dos blocos. O primeiro programa é Ao tocar no próprio desenho → Andar uma casa à direita. Com esse programa sozinho a estrela permanece na mesma casa que o personagem. Os dois precisam continuar visíveis.
- Na segunda aula, incorpore a regra da estrela e o final com três pontos. A verificação distingue quem anda, quem foge e quem comemora. Teste uma alteração por vez. Cenário, expressão e som são escolhas da criança.

## Reprodução

1. Gere as miniaturas com `python -B scripts/cursos/estudio/bichinho_pinta.py`. Rode a página de ensaio local de Cena Viva. Use `captura-pinta-explorador.mjs` e `captura-explorador.mjs` para medir os controles da página expandida. As capturas usam um projeto de ensaio, sem enviar trabalho de aluno.
2. Gere as peças da tela com `arte_explorador.py` e as ilustrações com `arte_meu_jogo.py`. A captura só usa o vetor original quando a imagem corresponde à miniatura do herói do exemplo.
3. Confira os tempos em `meu-jogo-tempos.json`. Gere as receitas com `python -B scripts/cursos/estudio/receita_meu_jogo.py 123` para a primeira aula. Rode o teste `meu-jogo-de-explorador-producao.test.ts`. Confira as falas substituídas antes de unir os clipes. Na abertura, Zappy responde à Helena. A frase da Helena sobre personagem, regra e final tem uma tomada própria.
4. Confira os botões no plano fechado, os encaixes, o tempo de resposta, os resultados no palco, os cortes e a continuidade da voz no MP4. Preserve o projeto editável e as legendas junto da entrega.

## Aula 2 · uma mudança de cada vez

Gere com `python -B scripts/cursos/estudio/receita_meu_jogo.py 456`. No catálogo técnico, estas três partes dividem o número 8 com as três da primeira aula. Para a entrega e o diálogo, use `meu-jogo-de-explorador 2`.

- **Parte 4.** Retome a caminhada do gatinho. Pergunte quem foge antes de escolher a estrela. No grupo dela, monte Encostar no gatinho → Ganhar estrela → Andar duas casas para a direita. Mostre o primeiro ponto e deixe a criança prever quantos toques precisa para alcançar a estrela de novo. Mostre a nova tentativa e o placar.
- **Parte 5.** Debinha lembra que falta a festa. Volte ao gatinho para montar Juntar três → Carinha → Som → Fim. Pergunte o que aconteceria se Fim viesse antes de Som. Mostre a sequência no palco até o último ponto. São cinco toques para três estrelas. A contagem acompanha o placar. O sorriso, a estrela de vitória e a palma devem coincidir.
- **Parte 6.** Repita a vitória, troque a floresta pela praia e teste até o fim. A criança pode escolher outra mudança. Crescer fica embaixo do Andar da estrela e é opcional. Ao voltar da gaveta, confira que Andar e Crescer continuam na bancada. Mostre Enviar meu projeto na barra superior, a mensagem opcional e o botão da janela.

### Narração e imagem

Na parte 5, `tratamentoVoz.intervalosDeAcao` dá tempo para o personagem caminhar enquanto o placar muda. Cada par informa o instante na tomada original e a duração em segundos. Use apenas entre palavras e em ordem crescente. A montagem confere a gravação e o silêncio no corte e desloca as palavras e os fonemas. O relógio da ilustração acompanha o mesmo ajuste. O palco segue em movimento. Não acrescente pausas a cada frase. Se trocar o áudio, refaça as marcações e ouça a frase inteira, inclusive “até juntar três estrelas”.

Na parte 6, a tomada `vitoria` substitui a primeira frase de Helena. Confira a pronúncia de “jogo”, o final da frase e a entrada da palma. A câmera pode reenquadrar os blocos sem ocultar peças compartilhadas entre dois planos. O teste de produção confere a continuidade e os alvos dos toques.

### Conferência de 28/12

| MP4 | Duração | Silêncio nos cortes | Legendas | Voz e efeitos |
| --- | ---: | --- | ---: | ---: |
| Aula 1 | 4 min 45 s | 3,17 s e 3,20 s | 117 | −18,3 LUFS |
| Aula 2 | 5 min 30 s | 3,23 s e 3,18 s | 122 | −18,3 LUFS |

Escuta integral dos dois MP4. Os pacotes reabertos contêm três EdSVG por aula. Na segunda, os testes detectaram 53 quadros de articulação da Debinha. Ouça a troca com Helena e confira se os efeitos continuam audíveis depois de colocar a trilha na edição.
