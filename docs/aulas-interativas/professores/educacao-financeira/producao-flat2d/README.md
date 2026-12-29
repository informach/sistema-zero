# Educação financeira para educadores · produção em flat 2D

Curso para professores e educadores que trabalham educação financeira com turmas de 5 a 17 anos (escola, contraturno, ONG), na linguagem Entender para aplicar, seguindo o contrato de [STORYBOARD-EDISVG.md](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). São 20 aulas e 54 clipes:

- **Aulas 1 a 14 (fundamentos):** os dois clipes do Realizador, com a Helena, sem mudança (28 clipes, produção e storyboards em [realizador/producao-flat2d](../../../realizador/educacao-financeira/producao-flat2d/README.md)), e um terceiro clipe próprio, **Na sala**, conduzido pelo Júlio, que leva a ideia da aula para a turma, do tamanho de cada etapa (14 clipes, 1832 s, de 119 a 162 s).
- **Aulas 15 a 20 (o papel de quem ensina):** dois clipes próprios por aula, com o Júlio (12 clipes, 1317 s, de 93 a 129 s).

Os 26 clipes próprios somam 3149 s pela fala, cada um com uma pausa de participação de 4 s. A decisão e o porquê estão no [REVIEW.md](REVIEW.md).

| Arquivo | Para que serve |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review do curso, a decisão sobre os vídeos, o que estava errado e o que mudou |
| [aula-01.storyboard.md](aula-01.storyboard.md) a [aula-20.storyboard.md](aula-20.storyboard.md) | Storyboard de cada aula: nas aulas 1 a 14, o Na sala (os clipes 1 e 2 apontam para o storyboard do Realizador), com a BNCC e o macrotema da OLITEF; nas aulas 15 a 20, os dois clipes |
| [cenas.json](cenas.json) | Contrato de cena dos 26 clipes próprios, para montar no EdiSVG (`conduz: julio`) |
| [falas.py](falas.py) | Fonte da fala, das direções de voz, do objetivo, da ideia e do exemplo de cada clipe próprio |
| [cenas_dados.py](cenas_dados.py) | Fonte da cena, da atuação, das pausas, das falas da Debinha e do Dedé e do último quadro; dela saem os storyboards, o `cenas.json`, os lotes de voz e o Na tela do `curso.json` |
| [gerar.py](gerar.py) | Leva a fala ao `roteiros/curso.json` (aulas 15 a 20 e `foundationModule.homeParts`), gera os roteiros, os lotes ElevenLabs, os índices de edição, o `README-producao.md`, os storyboards, o `cenas.json` e os lotes `../vozes/debinha-crianca-videos` e `dede-arquiteto-videos.elevenlabs.txt` |
| [conferir.py](conferir.py) | Conferência dos 26 clipes: fonte, voz, molde, cena, vozes (pelas regras comuns de [zappy_no_video.py](../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py), com o Júlio como condutor), respostas guardadas do Faça você e pontuação (só biblioteca padrão) |

## Elenco e figurino

| Personagem | ID | Figurino | Papel nas cenas |
| --- | --- | --- | --- |
| Júlio | `julio` | Figurino de professor do acervo (`julio-aula`): sobrecamisa cinza e camiseta azul-marinho. | Conduz e grava todos os clipes próprios. Se apresenta uma vez, no Na sala da aula 1 ("Eu sou o Júlio, professor"). É o professor do projeto de educação financeira da escola e acompanha duas turmas. Sai do quadro quando a demonstração precisa da tela inteira (a voz continua) e volta para a pergunta e o cartão Na próxima aula. Nas pausas, fica em `escuta`, com a boca em repouso. |
| Helena | `helena` | | Conduz só os 28 clipes reaproveitados do Realizador. Não entra nos clipes próprios. |
| Debinha | `debinha-crianca` | Vestido rosa e legging do acervo infantil, com a mochila da escola como camada. | 8 anos, 3º ano, faixa Explorador: a turma dos anos iniciais. Uma frase com a própria voz nas aulas 1, 3, 5, 8, 10, 13 e 15 (lote [debinha-crianca-videos](../vozes/debinha-crianca-videos.elevenlabs.txt)), até dez palavras. |
| Dedé | `dede-arquiteto` | Versão Arquiteto do acervo, com o azul-marinho e o tênis vermelho. | 14 anos, 9º ano, faixa Arquiteto: a turma dos anos finais. Uma frase com a própria voz nas aulas 2, 4, 6, 7, 9, 11, 12, 14, 17, 18 e 19 (lote [dede-arquiteto-videos](../vozes/dede-arquiteto-videos.elevenlabs.txt)), até catorze palavras: uma aposta, uma objeção ou um plano. |
| Colegas de turma | figurantes | Silhuetas simples, sem rosto detalhado. | Ambientam as duas salas, a turma do Ensino Médio e a sala dos professores; nunca recebem destaque nem voz. |

Cada personagem tem um lote de voz por versão do acervo, porque o curso atravessa várias faixas e a voz tem a idade da turma (contrato, Elenco). A frase da Debinha ou do Dedé é uma frase inteira da fala: o Júlio grava o clipe inteiro e o Estúdio troca o trecho pela voz deles (`dialogos`); só articula a boca quem fala; o Júlio não repete nem conta o que eles disseram; nunca na pausa; no máximo um clipe por aula. Ouvir um teste antes de gravar: se soar como adulto imitando criança ou adolescente, a frase volta para a narração do Júlio.

O **Zappy** não entra nos clipes próprios: ele abre o curso no primeiro clipe do Realizador e, para adultos, fica nas atividades.

### Poses e expressões

| Pose ou expressão | Quem usa | No acervo |
| --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d`, `apontar-e` | Júlio | Existem no rig atual. |
| `palma`, `contar-dedos` (um a cinco), `pensar` | Júlio | Faltam desenhar no Júlio (`pensar` e `contar-dedos` são as mesmas pedidas pela formação de matemática). |
| `escuta` | Júlio, nas 26 pausas | Falta desenhar no Júlio (a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca em repouso); é a pose mais usada. |
| `falando` | Debinha criança e Dedé Arquiteto | Existe: as bocas do rig articulam a frase. |
| Expressões `curiosa`, `duvida`, `descoberta`, `atencao`, `satisfeita` e as poses `surpresa`, `pensar` e `comemorar` | Debinha, Dedé e Júlio | Faltam os conjuntos de olhos, sobrancelhas e boca de Debinha criança e Dedé Arquiteto. |
| Segurar objeto | Debinha (pote, fichas, caixa da rifa, folha), Dedé (celular, folha) | Falta a mão fechada segurando, com o objeto como peça separada. |

## Cenários

| Cenário | Construção |
| --- | --- |
| `sala-terceiro-ano` | Mesas em grupos, tapete de roda, quadro baixo e painel lateral para fichas, cartazes e cartões. |
| `sala-nono-ano` | Carteiras em U, quadro, tela de projeção desenhada sem marca e painel lateral para tabelas e documentos inventados. |
| `sala-ensino-medio` | Quadro, carteiras e painel lateral para tabelas e gráficos. |
| `patio-feira` | Pátio com as barracas da feira e da festa junina, com placas de preço inventado. |
| `sala-professores` | Mesa de planejamento, o caderno do Júlio, o calendário de parede e o painel lateral dos quadros de planejamento. |

Telas (celular, projeção, anúncio, notícia, vídeo de influenciador) são desenhadas, sem marca, logotipo, rosto real, tela real de banco ou de jogo, link legível ou número; levam selo de exemplo. Nenhum dado de estudante ou de família aparece.

## Objetos e mecanismos

Os 112 objetos estão por clipe no `cenas.json`. Quatro se repetem nos catorze Na sala e vêm primeiro:

- **`regua-etapas`:** a régua de quatro degraus (Educação Infantil, anos iniciais, anos finais, Ensino Médio), na base do painel, com o selo da habilidade da BNCC no degrau quando há. Cada degrau acende quando a fala chega naquela etapa.
- **`quadro-mediacao`:** três cartões em sequência, erro comum, pergunta e evidência, que acendem quando a fala chega neles. É a marca visual da mediação.
- **`cartao-pergunta`:** o cartão da pausa, com o desenho da situação e um lugar vazio.
- **`cartao-proxima-aula`:** o cartão do fim de cada clipe, com o ícone da ação e uma linha em branco. É o último quadro.

Os mecanismos são os do contrato: barra em escala fixa (a meta, o ganho real), contar (as rodadas de fichas, os degraus, as peças do plano), separar e juntar (o limite fora do saldo, os dois potes, os cartões de termos), trajeto (quem deve, o caminho do código até o adulto e o canal oficial), comparar lado a lado e lugar vazio pulsando.

## Regras de cena deste curso

- Cada Na sala percorre: situação real na escola, ideia, demonstração nos anos iniciais, as outras etapas na régua (com BNCC e OLITEF), o quadro da mediação (erro comum, pergunta que faz pensar, evidência), pergunta com pausa e o que fazer na próxima aula.
- Cada clipe das aulas 15 a 20 percorre: situação real na escola, ideia, demonstração, pergunta com pausa e o que fazer na próxima aula.
- Números escritos só onde a fala os usa, com no mínimo 56 px; câmera parada enquanto há número para ler.
- Na pausa, a imagem para, o Júlio fica em `escuta` com a boca em repouso, ninguém se mexe, nenhum som toca e nada se revela.
- Som só confirma uma mudança e nunca indica certo ou errado. A faixa de legenda (y de 922 a 1022) fica livre.

## Ligação com o Faça você

- **Aulas 1 a 14:** o Faça você resolve os dois casos que os clipes do Realizador deixam em aberto ([praticas-adultos/fundamentos.py](../../../../aulas-interativas-tecnico/educacao-financeira/_producao/praticas-adultos/fundamentos.py)). O Na sala não diz nenhum número desses casos (o `conferir.py` recusa). A instrução do segundo caso repete o convite do Na sala, sem pista do caso (coluna dos educadores de [praticas-adultos/mediacao.txt](../../../../aulas-interativas-tecnico/educacao-financeira/_producao/praticas-adultos/mediacao.txt)).
- **Aulas 15 a 20:** dois casos de ensino por aula ([praticas-adultos/educadores.txt](../../../../aulas-interativas-tecnico/educacao-financeira/_producao/praticas-adultos/educadores.txt)), sempre numa situação diferente das do vídeo. O `conferir.py` recusa, na fala, a resposta de cada caso.

## Ordem de produção

1. O Júlio com `contar-dedos`, `palma`, `pensar` e `escuta`; Debinha criança e Dedé Arquiteto com as expressões e a boca articulada; a `regua-etapas`, o `quadro-mediacao`, o `cartao-pergunta` e o `cartao-proxima-aula`.
2. Na sala das aulas 1 a 3, que validam as duas salas, a régua, o quadro da mediação, a pausa e a troca de voz.
3. Aulas 15 e 16 (sala dos professores e as duas salas).
4. Os demais Na sala e as aulas 17 a 20.
5. Teste com professores de etapas diferentes antes de fechar a gravação em lote.

## Regenerar e conferir

Na raiz do repositório:

```bash
python docs/aulas-interativas/professores/educacao-financeira/producao-flat2d/gerar.py
python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/regerar_pais_educadores.py
python docs/aulas-interativas/professores/educacao-financeira/producao-flat2d/conferir.py
python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/regerar_pais_educadores.py --check
```

O `gerar.py` preserva a seção "Faça você nas aulas" que o `praticas-adultos/gerar.ts` escreve no fim do roteiro das aulas 15 a 20 e troca só o miolo dos `.roteiro.html` delas; o HTML inteiro, o PDF e o Word da apostila, o `materiais/apostila-conteudo.json` e o `index.html` saem no workflow `olitef-review`. O `construir.py` desse workflow mantém o Na tela dos educadores.
