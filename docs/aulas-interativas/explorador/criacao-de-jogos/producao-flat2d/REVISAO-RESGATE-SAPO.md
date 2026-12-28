# O resgate do sapo • Explorador

## Conferência do jogo

- Abra o projeto em uma mesa limpa. O sapo fica à esquerda e o robô à direita. Antes de montar, compare a posição dos dois com a pergunta ilustrada.
- Escolha o sapo. Coloque Ao tocar, Som e Enviar no mesmo grupo, nessa ordem. Escolha o coração. Aperte Rodar e toque no sapo. A mesa deve mostrar o sinal enviado. O som do sapo pode mudar.
- Selecione o robô. Monte Receber e Som. Primeiro experimente o sol. Ao tocar no sapo, o robô deve ficar quieto. Com o coração nos dois blocos, o toque no sapo produz dois sons em sequência. Até aqui ninguém sai do lugar.
- Volte ao Som de baixo, no grupo do robô. Adicione Ir até e troque a estrela pelo sapo. O robô percorre quatro casas. Os dois ocupam a mesma casa e continuam visíveis lado a lado. Cada um responde ao toque do seu lado. Repita na floresta.
- Confira a mesa antes e depois do primeiro sinal. Quando aparece o resultado do teste, a área do palco encolhe. Use as medidas corretas para cada situação.

## Aula 1

No pátio, a Debinha levanta uma placa. Dedé anda ao ver o coração e fica parado ao ver o sol. A criança pode prever o que acontece antes de ver o robô andar. Mostre a diferença entre o coração que sai do sapo e a figura que o robô espera. Compare os dois blocos de Som antes de apontar para o de baixo.

A terceira parte usa uma tomada nova para “Eu toco no robô, embaixo do palco.” Confira a frase inteira, a mudança de personagem e o início de “Agora os blocos são dele”. A pergunta sobre quem vai sair do lugar deixa tempo para pensar antes de mostrar o toque.

O vídeo tem 6 min 09 s em 1080p a 30 quadros por segundo, com 149 legendas e quatro projetos edSVG no pacote. Nos cortes de 53,77 s, 189,23 s e 287,73 s há 3,12 s, 3,17 s e 3,25 s de silêncio, respectivamente. O áudio integrado ficou em −18,3 LUFS.

## Como reproduzir

Siga o [guia](README.md) para capturar `o-resgate-do-sapo`, extrair a arte do Estúdio e importar as tomadas. Na raiz do projeto, execute

```powershell
python -B scripts/cursos/estudio/arte_resgate_sapo.py
python -B scripts/cursos/estudio/receita_resgate_sapo.py 1234
bun test docs/aulas-interativas-tecnico/qa/o-resgate-do-sapo-producao.test.ts
```

Confira no MP4 os sons em ordem, a legibilidade dos blocos ao tocar e a separação para a edição. Extraia o ZIP e confira as referências a cada projeto editável.
