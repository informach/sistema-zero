# Regressão das missões Turtle: integração da MP-30

O CI canônico `47495622229`, fonte `0a2e66da1`, falhou no cenário `turtle-3`: o programa executava, mas a missão não encontrava a posição desenhada. A inspeção do diff identifica a causa no `9aee75498`: a geração oficial retirou uma anotação que existia somente no arquivo gerado. O gerador nunca a continha.

A correção restaura a anotação em `RawTurtle._drawturtle` pelo gerador e confere que o ponto de inserção existe uma única vez. Nenhuma regra de aprovação foi relaxada. As posições continuam sendo confirmadas pelo renderizador, sem usar coordenadas Python como prova de pixels.

## Provas

- Três casos CPython reais: identidade e posição atuais; ocultação e reaparecimento de forma composta com seus itens reais; ausência de metadados em execução individual. Os dois casos de missão reprovam antes da correção; o controle individual passa antes e depois. Cada caso carrega seu backend real novo, sem reconfigurar um runtime já instalado.
- O wrapper do backend passa com 57 casos CPython, incluindo os três novos. As regressões selecionadas somam 9 testes Bun, sem falhas, e incluem o rastreador de poses e o observador da missão.
- [Qualificação final `47501496927`](https://github.com/informach/sistema-zero/actions/runs/47501496927), fonte `bb66b6e542f066a4a16875a940ccdd2f5970e497`: geração repetível com CPython 3.14.2 no Linux, Biome global e contêiner de produção construído da árvore exata. A suíte completa de missões executa 33 cenários com Python/Pyodide e Chromium reais, rede desligada, incluindo seis do Turtle, com resultados corretos. Os quatro cenários de saúde passam também com suas expectativas positivas e negativas.
- Os quatro blobs de fonte foram comparados com a árvore qualificada antes do commit.

A primeira tentativa de QA (`47501285529`) falhou porque o comando do renderizador foi executado fora do diretório do Estúdio e não carregou seu DOM de testes. Somente o comando da árvore isolada de QA foi corrigido. A segunda rodada repetiu tudo e terminou com sucesso.

## Limites e próxima conferência

Esse aceite cobre a regressão, não a composição nativa do SDK Python ou o encerramento global das MP-30 a MP-38. A rodada canônica anterior aprovou tipos e os três navegadores, mas parou antes da fundação, suíte completa do Estúdio e blocos SQL posteriores. Esses passos precisam executar na nova rodada canônica. Nenhum deploy, banco compartilhado, merge em staging ou produção foi executado.
