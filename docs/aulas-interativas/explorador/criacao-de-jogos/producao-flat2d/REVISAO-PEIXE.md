# O peixe vai e volta · Explorador

## Revisão de 27/12/2026

A criança monta uma dança com dois passos e um som no fim. Ela pode começar sem conhecer o Faísca. Confira os cinco passos de montagem na ordem do curso, o jogo pronto no computador e no tablet e as duas tentativas no quiz.

O peixe estava nadando acima da água. A lagoa agora cobre as seis casas da terceira fileira. As duas poses do peixe têm cauda dourada e olho voltado para a direção do nado. A mesma arte vem de `packages/core/src/cena-art/index.ts` no Estúdio, no jogo pronto, na atividade e nas peças SVG do filme. A lagoa também aparece no resgate do sapo. Quando mudar esse arquivo, reinicie o player de teste antes de capturar.

## Aula 1 · De novo e de novo

- A Helena começa de perto. O Zappy responde com a voz dele. A Helena, o Dedé e a Debinha dão um passo e voltam duas vezes. Todos batem uma única palma juntos. No gesto `passo-e-volta`, as duas pernas giram em torno do próprio quadril, com a sombra acompanhando os pés.
- A criança recebe a missão de contar antes de o peixe sair. O jogo pronto toca Dó e Sol depois das duas voltas. A introdução da montagem retoma o resultado e começa com a ida.
- Use a gaveta laranja aberta, o espaço vazio dentro do Repetir e o número 2 em planos próximos. A contagem começa ao sair da primeira casa. Os números sobre a lagoa contam movimentos. Na atividade seguinte, outro programa mostra 3 no Repetir. A criança pode prever o resultado, errar, comparar e tentar de novo.
- O segundo Andar cai fora do Repetir. A seta vira para a esquerda no menu. Quando a volta está fora, o peixe volta uma só casa. A mão segura as pegadas e leva o bloco para dentro. A volta agora também se repete. O peixe ainda volta de ré até aprender o Virar na aula 2.
- Na escuta, confira o fim de “música” e “dançar” do Zappy. Na segunda parte, confira a palavra “vazio” antes de “Olhe a seta” e o espaço entre “uma” e “duas”. Corrija as marcas na própria tomada se precisar. Na terceira, deixe a explicação da seta fluir. Reserve o silêncio para a pergunta e o teste no palco.

O MP4 conferido tem 4 min 44 s, 8.518 quadros a 30 fps, 102 legendas e volume integrado de −18,3 LUFS. Os intervalos de corte em 1 min 00,47 s e 3 min 02,60 s têm 3,20 e 3,18 segundos de silêncio. Voz, três projetos e legendas conferidos também na cópia de entrega.

## Reproduzir a montagem

O ZIP da aula traz o EdiAula e os três projetos EdiSVG em mídia vinculada. Abra o pacote para ajustar o material já gravado. Para uma nova gravação, use o roteiro e as vozes da trilha, confira o alinhamento e atualize `peixe-tempos.json` e as marcas de cada áudio em `receita_peixe.py`. Os horários de uma gravação não servem para outra.

Com o player na porta 5209, os comandos abaixo atualizam as artes e a receita da aula 1 na raiz do Sistema Zero. O gerador escreve a captura do curso no arquivo comum e preserva os outros cursos. Confira as mudanças no Git antes de renderizar.

```powershell
$env:AULA_CENA_VIVA='http://127.0.0.1:5209'
node scripts/cursos/estudio/captura-explorador.mjs .cache/estudio-aulas/explorador.json o-peixe-vai-e-volta
python -B scripts/cursos/estudio/arte_explorador.py o-peixe-vai-e-volta
python -B scripts/cursos/estudio/arte_peixe.py
python -B scripts/cursos/estudio/receita_peixe.py 123
bun test docs/aulas-interativas-tecnico/qa/peixe-producao.test.ts
```

Siga a [receita de produção](README.md) para montar, ouvir, conferir as mãos e os cortes, exportar os editáveis e gerar o MP4.
