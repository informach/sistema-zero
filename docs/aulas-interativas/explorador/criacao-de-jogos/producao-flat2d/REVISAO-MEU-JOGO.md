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
