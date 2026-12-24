/** Os textos do design system: regras gerais, o que muda em cada faixa, como cada tela é montada, palavras e acabamento. */
import { FAIXAS, REGUA } from './faixas.mjs'
const linha = (a) => `| ${a.join(' | ')} |`
export const tabela = (cab, ls) => [linha(cab), linha(cab.map(() => '---')), ...ls.map(linha)].join('\n')
export const REGUA_MD = tabela(['Medida', ...FAIXAS.map((f) => f.nome)], Object.values(REGUA).map(([, n, a]) => [n, ...a.map((x) => x === 0 ? 'não tem' : String(x).replace('.', ','))]))
export const README = `Um padrão só para toda a plataforma, com sete tamanhos. A peça, a cor, a palavra e o lugar de cada coisa são iguais nas sete faixas. A faixa muda o tamanho, a quantidade de coisas na tela e a quantidade de festa.

## As cinco regras

1. **Uma função, uma peça.** Voltar é sempre o mesmo Voltar: na trilha, no mapa da biblioteca, no jogo e na ferramenta.
2. **Uma escadinha.** Cada faixa é a anterior com poucos detalhes a mais. Nenhuma criança encontra outra plataforma no dia do aniversário.
3. **As três bibliotecas são iguais entre si, e os cursos também.** Mapa, abertura, jogo e fim são a mesma tela em Matemática, Educação financeira e Computação.
4. **O menu é um só.** Fundo marinho e quadrados coloridos nas sete faixas; mudam os itens e o tamanho. Ele fica à vista nas páginas, nos mapas, nos jogos e nas galerias. Na aula e com uma criação aberta ele começa recolhido, com a alça para voltar.
5. **Nada de texto sozinho na tela.** Espera, vazio, erro e fechado têm desenho, uma frase e um próximo passo.

## Cor

- A cor diz a função: \`cor-amarelo\` segue, \`cor-verde\` termina, \`cor-azul\` tenta de novo e marca o que está escolhido, branco é a outra escolha, \`cor-noite\` chama um adulto, \`cor-vermelho\` tira ou para.
- Só um botão amarelo por tela. Letra e desenho sobre amarelo são sempre \`sz-ink\`.
- Resposta que ainda não deu certo usa \`quase-suave\`. Vermelho nunca marca erro de quem está aprendendo.
- A cor também diz o lugar, sempre a mesma: Início azul, Aprender verde, Criar roxo, Meu espaço laranja, Mural e Comunidade rosa, Oficinas verde-água. Estúdio azul, Pinta roxo, Molda verde-água, Pensa laranja. Matemática azul, Educação financeira verde, Computação roxo.
- Nos mapas a cor da ilha fica no cenário e na plaquinha. Os botões continuam com a cor da função.
- O fundo é \`sz-ground\`. Cartão, janela, barra e botão branco são \`sz-surface\`, com linha \`sz-line\` e degrau \`sz-card-step\`.

## Letra

- Títulos em Baloo 2, texto e botões em Nunito. No Realizador os títulos também são em Nunito.
- Cada faixa tem seis estilos: título, seção, cartão, texto, apoio e botão. Não existe tamanho fora deles.
- Texto nunca abaixo de 16. Texto de apoio nunca abaixo de 14. Nome da barra do celular nunca abaixo de 12.
- Frases curtas. Título em até duas linhas, sem corte com reticências.

## Forma

- Tudo o que se toca tem canto redondo, linha e degrau. Ao apertar, a peça desce o tanto do degrau.
- O canto e o degrau diminuem aos poucos da Faísca ao Realizador, que não tem degrau.
- Quem navega pelo teclado vê um contorno escuro de 3, afastado 4, em qualquer peça.
- Um cartão não fica dentro de outro cartão.

## Desenhos e personagens

- Ícones Lucide, de traço. O traço nunca recebe preenchimento. Só tocar, pausar, parar, estrela, coração, fogo e raio podem ser cheios.
- Um desenho tem um significado só. O rosto é Carinhas, o quebra-cabeça é Peças.
- O Zappy é o animado, igual em todo lugar. O desenho 3D antigo não aparece mais.
- Helena, Júlio, Dedé e Debinha são em flat 2D e ocupam o lugar das crianças genéricas. A Vivi não aparece no Kids.
- Sem emoji na tela.

## Movimento e voz

- Nada pisca: a espera só aparece depois de 0,4 segundo, e uma espera não emenda em outra diferente.
- "Menos movimento" desliga papel picado, balanço e animação.
- As telas falam só com a voz do Zappy. Sem a voz pronta, o Ouvir não aparece.

## Ferramentas

- A tela original de cada ferramenta (Estúdio, Pinta, Molda e Pensa) é a versão completa. No Realizador as quatro abrem nela, sem personalização de faixa.
- Da Faísca ao Visionário, a mesma ferramenta aparece com a barra, os tamanhos e as opções da faixa.
- Toda função nova entra na original e, junto, nas outras seis faixas, do jeito de cada uma. Foi assim com as Carinhas.

## Aparelhos

- Computador primeiro. No tablet deitado, o mesmo arranjo com menos margem. No tablet em pé e no celular, o menu vai para baixo.
- No celular, os botões da janela ocupam a largura e a ação principal fica sempre à vista.`
export const FAIXAS_MD = `# O que muda em cada faixa

Cada faixa tem tudo da anterior. A lista mostra só os detalhes que entram ou saem.

## Faísca, 5 e 6 anos

É a base de todas.

- Tudo tem Ouvir com a palavra, e cada tela pede uma coisa por vez.
- Figuras fazem o papel das frases. Falar vem antes de escrever.
- Menu com cinco itens: Início, Aprender, Criar, Mural e Meu espaço.
- O Mural é para ver, jogar, tocar em "Gostei!" e mandar um recadinho escolhendo uma figura. Para mostrar um jogo, a criança chama um adulto.
- Zappy grande nos balões, nas esperas e nas festas de tela cheia.
- Galeria sem busca e sem arquivos. Meu espaço com três portas grandes.

## Explorador, 7 e 8 anos

- No Mural, o recadinho passa de figura para frase pronta.
- Entram os números: dias, moedas e o número de cada parada.
- A aula troca as estrelas pela barra dividida em partes.
- Nas ferramentas entram Refazer, mudar o nome e ver a caixa de 30 dias.
- A busca aparece quando há mais de 12 criações. Meu espaço tem seis portas.

## Construtor, 9 e 10 anos

- O Ouvir fica só com o desenho. Embaixo do título entra uma frase curta.
- O Mural passa a fazer parte da Comunidade, com Clube e Nossa turma. "Me ajuda" passa a se chamar "Como fazer".
- "Chamar um adulto" aparece só quando algo está fechado.
- A aula mostra "Parte 2 de 5", e a resposta vem com explicação.
- Nas ferramentas entram Plano, Versões e Conferir; nas galerias, filtros e a vista em tabela.
- Nas bibliotecas entra o caderno. A abertura do jogo aparece só na primeira vez.

## Inventor, 11 e 12 anos

- Entram Oficinas no menu e Meu diário no Meu espaço.
- Nas ferramentas entram Registro e arquivos.
- A parada mostra as três rodadas, e a data mostra a hora.

## Arquiteto, 13 e 14 anos

- A tela fica mais densa e os números da semana ficam no pé do menu.
- O Ouvir sai da tela e volta para quem liga "Botão para ouvir" em Apoios. "Chamar um adulto" não aparece mais.
- Esperas e festas passam da tela cheia para um cartão. As janelas ficam sem figura.
- Nas ferramentas entra Decisões. No mapa entra "Todas as paradas", com busca.
- O certificado ganha "Copiar link".

## Visionário, 15 a 17 anos

- Fundo mais claro, linha fina e degrau de 2.
- O menu é o mesmo do Arquiteto.
- O Zappy aparece pequeno, só nos vazios, nas esperas e no fim.
- Entram Proposta, Entrega e o portfólio. Cada lugar do mapa mostra uma barra de progresso.

## Realizador, 18 anos ou mais

- O menu é o mesmo do Arquiteto. A página tem fundo branco e não tem degrau. Os títulos usam a letra do texto.
- Sem Zappy nas páginas e nas festas, e sem papel picado.
- O mapa tem busca e pendentes à vista.
- "Para o adulto" vira "Meu registro".
- As quatro ferramentas (Estúdio, Pinta, Molda e Pensa) são as originais, com a galeria original, sem personalização de faixa. Toda função nova das ferramentas entra nelas também.

## A régua

Medidas em pixels. "Botões maiores", em Apoios, usa os tamanhos da faixa anterior; na Faísca, 84 e 96.

${REGUA_MD}`
export const TELAS_MD = `# Como cada tela é montada

A ordem das peças é a mesma nas sete faixas.

## Página comum

Menu à esquerda. À direita, o cabeçalho (Voltar, título, Ouvir, números, Apoios) e os cartões. Uma ação principal.

## Entrada

Uma só para todas as faixas, porque vem antes de a plataforma saber quem entrou: quem vai criar hoje, código, número secreto e ajuda.

## Início

Continuar vem primeiro, com um botão amarelo. Depois, o dia de hoje e as últimas criações. Quando tudo está feito, o Início sugere criar.

## Aprender e trilha

Abas Caminho e Lista. O caminho é o que já existe da Faísca ao Inventor, com selos, bibliotecas e baús, e vale nas sete faixas. Tocar numa etapa abre uma janela com nome, frase e um botão.

## Curso

Voltar, lugar na trilha, um bloco com um botão, as aulas e o que se ganha no fim. A aula trancada diz o motivo. Todos os cursos usam esta página.

## Aula

O ambiente já é igual nas sete faixas: Fechar, barra das partes, conteúdo, faixa de resposta e pé com Próxima parte. Muda só a medida.

## Bibliotecas

Mapa, abertura, jogo e fim, com a mesma barra no alto e o mesmo pé. A etapa da trilha abre o mapa, nunca uma lista de textos. O desafio final é a última parada e usa a mesma tela de jogo, com o convite, as rodadas e a festa. O simulado de prova usa a mesma barra e mantém o menu.

## Criar e galerias

Cada galeria mostra, nesta ordem: continuar, começar algo novo, busca, criações e caixa de 30 dias. Da Faísca ao Visionário, todas as ferramentas usam a mesma galeria. No Realizador, cada ferramenta abre a sua galeria original.

## Ferramentas

O trabalho ocupa a tela toda. A barra é a mesma nas quatro. As ferramentas ficam à esquerda, as cores e opções à direita ou ao lado do trabalho, nunca por cima. Carinhas abre a mesma janela no Pinta e no Molda. No Realizador, as quatro ferramentas são as originais, com todas as funções.

## Jogar

Uma barra: Voltar, nome do jogo, Jogar de novo, Tela cheia e Controles.

## Meu espaço, Mural, Recados e ajuda

Meu espaço leva a personagem, quarto, criações, certificados e ranking. Personagem e quarto abrem com o menu recolhido. Mural, Clube, Recados, Oficinas e ajuda são páginas comuns, com os mesmos cartões, conversas e janelas.

## Arquipélago

É um mundo 3D: abre com o menu recolhido e a alça. A espera, o Voltar e os avisos são os da plataforma.`
export const PALAVRAS_MD = `# As palavras da tela

${tabela(['Use sempre', 'No lugar de'], [
  ['Voltar para (nome do lugar)', 'Sair, Fechar, Voltar ao início'], ['Conferir', 'Verificar, Corrigir, Checar, Testar resposta'], ['Tentar de novo', 'Tentar novamente, Recarregar, Atualizar'],
  ['Testar de novo', 'Tentar de novo, quando é um projeto rodando'], ['Recomeçar', 'Reiniciar, Limpar tudo'], ['Dica', 'Pista, Ajuda do jogo'], ['Pronto!', 'Concluir, Finalizar, Terminar (nas ferramentas)'],
  ['Guardado e Guardando', 'Salvo, Salvando, Sincronizado'], ['Guardar', 'Salvar'], ['Agora não', 'Cancelar, Não, Depois'], ['Ver mais', 'Carregar mais, Mostrar mais'], ['Tirar daqui e Trazer de volta', 'Excluir, Deletar, Desfazer exclusão'],
  ['Trazer um arquivo e Baixar', 'Importar, Exportar'], ['Pôr no Mural', 'Publicar, Compartilhar, Colocar no Mural'], ['Minhas criações', 'Meu acervo, Meus projetos'], ['Meu personagem', 'Meu avatar'], ['Meu quarto', 'Meu ambiente 3D'],
  ['Meus certificados', 'Certificados'], ['Ranking e liga', 'Minha liga, Ranking dos Criadores'], ['Recados', 'Mensagens, Recados da equipe'], ['Área da família', 'Área dos pais'], ['Chamar um adulto', 'Chame seus pais, Peça ajuda'], ['Caminho e Lista', 'Trilha, Mapa, Visão em lista'],
  ['Parada, rodada', 'Atividade, fase, nível, etapa (nos mapas)'],
])}

## Como escrever

- Frases curtas, na ordem direta. Uma ideia por frase.
- O erro diz o que houve, que está tudo guardado e o que fazer: "O Mural não abriu agora. As suas criações continuam guardadas."
- Sem "Ops!", sem culpa, sem termo de computador.
- Fala com quem está usando: "você". Da família, fala "um adulto da sua família".
- Código da BNCC só na parte do adulto.`
export const ACABAMENTO_MD = `# Regras de acabamento

Toda tela passa por esta lista antes de ser mostrada.

1. Ícone de traço sem preenchimento por cima.
2. Bico do balão emendado: mesma cor, mesma linha, mesmo degrau.
3. Zappy animado. Nenhum desenho 3D antigo.
4. Dedé e Debinha nas cenas, no lugar de criança genérica.
5. A mesma voz do começo ao fim. Sem a voz do Zappy pronta, não há Ouvir.
6. Um desenho para cada significado.
7. Texto inteiro: sem corte, sem reticências no nome de parada, aula ou criação.
8. Alvo de 44 ou mais.
9. Contraste de 4,5 para 1 no texto e de 3 para 1 em ícone, contorno e título grande.
10. Nada escondido atrás de outra coisa: alça, opções e avisos não cobrem botão nem desenho.
11. A tela é usada inteira. Uma criação aberta vai de borda a borda.
12. O desenho mostrado combina com o nome escrito.
13. Nada pisca e nada muda de lugar enquanto abre.
14. A pessoa sempre tem para onde ir: toda tela tem Voltar ou Fechar.
15. A tela funciona no celular, no tablet e no computador, sem rolagem para o lado.`
export const LEVAR_MD = `# Como levar ao app

Nada muda no app antes de a proposta ser aprovada. Depois, esta é a ordem que dá resultado mais cedo e evita retrabalho.

1. **Régua.** Completar \`faixa-tokens.css\` com as medidas novas da tabela (ouvir, ícone, parada, Zappy, cantos, letras, larguras).
2. **Peças no código.** Criar a biblioteca de componentes descrita em "O design system no código", com a trava nos testes.
3. **Consertos que a criança percebe já.** Voltar nos 15 mapas de Matemática; etapa da trilha abrindo o mapa; menu à vista nos jogos; desafio final na tela de jogo, sem a piscada; ícone preenchido; bico do balão; endereço novo das imagens do Zappy.
4. **Moldura.** Menu, cabeçalho e barra do celular nas sete faixas. O Mural entra no menu da Faísca, onde hoje não aparece.
5. **Bibliotecas.** A barra e o pé, primeiro nas telas React. As caixas isoladas recebem a régua ao abrir.
6. **Aprender, curso e aula.** O caminho em todas as faixas e a página única de curso.
7. **Criar e ferramentas.** A galeria única e a barra das ferramentas, da Faísca ao Visionário. No Realizador, o Pensa passa a abrir na tela original, como já acontece com Estúdio, Pinta e Molda.
8. **Meu espaço, Mural, Recados, ajuda e Oficinas.**
9. **Esperas, avisos, festas e janelas** que ainda sobrarem.
10. **Limpeza.** Apagar as peças trocadas e as telas que nenhuma página abre.

Cada passo passa pela lista de acabamento, pelo celular e pelo tablet, e tem o desempenho medido antes e depois na staging.

## O design system no código

Hoje a mesma função tem vários componentes: o botão, o Voltar, a janela e o cabeçalho existem em versões da Faísca, do Explorador, do Arquiteto e das ferramentas. É por isso que cada tela nova inventa mais uma. O código passa a ter a mesma organização deste design system.

- **Um lugar só.** As peças ficam em \`packages/ui/src/kids\`, uma por ficha e com o mesmo nome da ficha. Os aplicativos, a \`member-shell\` e as ferramentas (Estúdio, Pinta, Molda, Pensa) importam de lá.
- **Variações fechadas.** Cada peça aceita só as variações da ficha, escritas no tipo. O botão, por exemplo, aceita os papéis da tabela de botões e nenhum outro. Não existe variação "Explorador" ou "Construtor".
- **A faixa entra pela régua.** O tamanho vem das medidas \`--fx-*\` lidas do \`data-band\` da página. A peça não pergunta em que faixa está, a não ser no que a ficha diz que muda de forma, como estrelas ou barra no alto da trilha.
- **As caixas isoladas das bibliotecas** (HTML, CSS e JavaScript em \`public/\`) usam um arquivo de estilo gerado a partir das mesmas peças. Ninguém copia o estilo à mão.
- **Trocar e apagar.** A tela que passa a usar a peça nova apaga a antiga na mesma entrega. A entrega só termina quando a busca pelo componente antigo não encontra mais nada.
- **Uma página de amostra** mostra todas as peças nas sete faixas, e as fotos dela são comparadas a cada mudança.
- **Trava nos testes.** O CI reprova cor escrita à mão, medida fora da régua, botão, janela ou Voltar feitos na própria tela e arquivo novo com nome de faixa. As exceções que ainda existem ficam numa lista que só pode diminuir.
- **Regra escrita** no \`CLAUDE.md\` do projeto: antes de criar uma peça, usar a que existe. Se faltar alguma, ela nasce primeiro no design system, nas sete faixas, e só depois na tela.`
