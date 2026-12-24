# Como desenhar as telas das seis faixas

Data: 24/12/2026. Estamos definindo a plataforma Kids inteira no Canvas, nas sete faixas, antes de mexer no app.
A Faísca (5 e 6 anos) já está pronta e é o modelo. Você desenha a sua área do Explorador ao Realizador.

## O que a Helena pediu (vale acima de tudo)
- **Partir do que existe hoje no app.** Leia a tela no código antes de desenhar. Não inventar página, número, botão nem recurso.
  O que muda é a apresentação: a mesma função passa a ter um desenho só.
- **Um padrão só em toda a plataforma**, e por cima dele poucos detalhes por faixa. "Tem que parecer que a gente está dentro
  da mesma plataforma." Bibliotecas iguais entre si; cursos iguais entre si.
- **Escadinha:** cada faixa é a anterior com alguns detalhes a mais. Sem baque entre vizinhas.
- **Cada cantinho:** janelas, vazios, erros, esperas, bloqueios, confirmações, tablet e celular. "Tem que colocar tudo na proposta."
- **Bonito e adequado à idade.** Nada de tela só com texto. Nada muito vazio, nem amontoado.
- A trilha (caminho, selos, baú do ediSVG) é a de hoje: use `T`. Só o tamanho muda entre as faixas.
- O interior da aula já é padrão em todas as faixas. Só poucos detalhes mudam.
- O menu da esquerda fica visível também nos jogos e atividades das bibliotecas.
- **O menu é o mesmo nas sete faixas** (fundo marinho e quadrados coloridos, como no Arquiteto); mudam os itens e o tamanho. Decisão dela em 24/12.
- **Visionário e Realizador usam o visual do Arquiteto**: mesmo fundo, cores, relevo, letra, ícones em quadrado colorido, balão e **Zappy, também no
  Realizador**. Entre as três mudam só um pouco o tamanho e o que cada uma tem a mais de conteúdo. Decisão dela em 24/12.
- No **Realizador**, Estúdio, Pinta, Molda e Pensa são as originais, sem personalização de faixa.
- No Kids aparecem Helena, Júlio, Dedé, Debinha e Zappy. **Nunca a Vivi.** A professora é sempre a Helena.
- O Mural existe nas sete faixas. Do Construtor em diante ele fica dentro de Comunidade.

## O que ler, nesta ordem
1. `../padrao-plataforma-2026-12-24/PADRAO.md`: a régua, o que muda em cada faixa, as palavras, o acabamento e a ficha das 38 peças.
2. `../padrao-plataforma-2026-12-24/DEFEITOS-APONTADOS.md`: o que ela já reprovou.
3. A parte da sua área em `../padrao-plataforma-2026-12-24/inventario/` (o arquivo vem na sua tarefa): o que existe hoje, com `arquivo:linha`.
4. `gen/telas.mjs`: as peças de tela que você vai usar. `gen/t1-inicio.mjs`: exemplo pronto de como escrever.
5. As telas da Faísca da sua área: `../faisca-uniformizacao-2026-12-24/gen/p*.mjs` e as fotos em `../faisca-uniformizacao-2026-12-24/shots/`.
6. As telas de hoje no código, só leitura: `C:/Users/tocha/projects/sistema-zero-explorador` (`packages/community-kids/src/components/kids`
   e subpastas por faixa, `packages/member-shell`, `packages/studio`, `pinta`, `molda`, `pensa`).
   Do Explorador há também as pranchas antigas em `../explorador-plataforma-2026-12-24/shots` e `gen`, que já estão no app.

## Como escrever
- Você cria **só os arquivos `gen/tN-*.mjs` da sua tarefa**. Não edite `telas.mjs`, `monta.mjs`, `carrega.mjs`, `canvas.mjs`, nada da pasta
  `padrao-plataforma` nem arquivo de outro agente. Falta uma peça? Escreva no seu arquivo e conte no fim. Defeito numa peça comum? Conte no fim.
- Uma tela é **uma função que recebe a faixa e a largura**: `(f, w) => html`. Nunca seis cópias. O que muda sai de `passo`, `desde`, `ate`.
- Medida sempre da régua: `var(--fx-toque)`, `var(--fx-vao)`, `calc(var(--fx-vao)*.6)`. Cor sempre `var(--cor-*)`, `var(--sz-*)`. Nada de px fixo para
  botão, letra, canto ou vão. Largura de coluna em px pode.
- `pr('Nome', 'Título da prancha', 1440, (f, w) => html, { faixas, nota })`. Largura: 1440 computador, 834 tablet, 390 celular.
  O nome da prancha é o mesmo da Faísca quando a tela existe lá; celular termina em `C`, tablet em `T`. Nomes são únicos entre todos os agentes.
- `nota` é o post-it da equipe, por faixa: `{ explorador: 'Entra ...', arquiteto: '...' }`. Uma ou duas frases sobre o que muda naquela faixa, e só onde muda algo
  que vale contar. **Dentro da tela só entra texto que a criança lê de verdade.**
- `pg(ordem, 'id', 'N. Nome', [['Título da fileira', 'Prancha1 Prancha2'], ...])`: de 1 a 4 pranchas por fileira. Tablet e celular na última fileira.
- `modelo('Prancha', { nome, grupo, para, ordem: [...], muda: { faisca, explorador, ... realizador }, regras: [...], estados: [...], faisca: 'nome na Faísca' })`:
  a definição escrita das páginas-modelo pedidas na sua tarefa. Vai para o design system. Frases curtas e concretas: o que tem, em que ordem, o que muda.
  `muda` tem as sete faixas (use "Igual à anterior." quando for o caso).
- Uma função por elemento repetido; linhas de até uns 200 caracteres quando der.

## Texto de tela
- Português simples, frase completa, do jeito que se fala com aquela idade. Sem travessão. Sem "pais": é família, adulto ou responsável.
- Explorador: frases curtas, "Me ajuda", "Chamar um adulto". Do Construtor em diante: "Como fazer". Do Arquiteto em diante, tom de jovem.
- Erro nunca culpa a criança, diz que o que ela fez está guardado e oferece um caminho.
- Botão diz o que faz. A ação principal é amarela e só existe uma por tela; a secundária é branca.
- Conteúdo de exemplo da própria faixa quando houver (os cursos e jogos reais estão no inventário e em `docs/aulas-interativas/<faixa>`). Nomes de crianças inventados.

## Acabamento que ela confere
- Ícone de traço nunca preenchido. Bico do balão continua o balão. Zappy só o animado flat (`zap`). Texto não encosta na borda nem quebra feio.
- Botão não quebra em duas linhas. Alvo de 44 ou mais. Cartões da mesma fileira com a mesma altura. Nada cortado no celular.
- Nada de barra de rolagem dentro da tela.

## Conferir (obrigatório)
Da pasta `docs/propostas/faixas-no-padrao-2026-12-24`:
```
node gen/monta.mjs --p id-da-pagina          # todas as faixas de uma página
node gen/monta.mjs --f explorador Prancha    # uma prancha numa faixa
python gen/folha.py <saida.png> 6 330 --lado Prancha   # a mesma prancha nas seis faixas
```
- `monta.mjs` abre no motor do Canvas, mede e avisa estouro, `undefined`, travessão. Termine com **zero aviso** (ou explique o que sobrou).
- **Olhe as fotos** (ferramenta Read no PNG; `shots/<faixa>/<Prancha>.png`) de todas as pranchas, ao menos em duas faixas distantes, e compare com a Faísca.
  Corrija o que estiver feio, vazio, apertado ou desalinhado, e olhe de novo. Prancha que você não olhou não está pronta.
- O computador é usado por outras pessoas: rode uma conferência por vez, no máximo ~60 pranchas por comando. Não suba o app, não rode suítes nem instalação.
- Não faça commit, não mude de branch, não crie outros agentes. Não abra `.env` nem arquivo de senha. Não acesse staging, produção nem o Canvas.
- Arquivo de trabalho vai para a pasta temporária dada na sua tarefa, não para o repositório.

## Artes
`img('nome')` usa `assets/` do Explorador, da Faísca e daqui. Olhe as listas com `ls`. Precisa de uma cena nova? SVG flat 2D no mesmo traço, em
`assets/` daqui, com o prefixo da sua área. Não gere imagem por serviço externo.

## O que devolver
Até 25 linhas: quantas pranchas e fileiras, o que muda por faixa, o que você não conseguiu confirmar no código, defeitos que achou em peças comuns e
dúvidas reais para a Helena. O detalhe fica no arquivo.
