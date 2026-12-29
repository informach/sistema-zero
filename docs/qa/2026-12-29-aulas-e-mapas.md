# Aulas e mapas em staging, 29 de dezembro de 2026

## Cartão Consulte

O cartão de arquivo e o de link no Kids exibiam uma ilustração fixa, sem abrir o PDF nem consultar uma miniatura. A revisão `09ae1a0834` removeu essa ilustração e o espaço reservado. Títulos longos podem quebrar linha. A aula continua mostrando o tipo, o tamanho quando disponível e a ação de baixar. A mudança não lê nem altera a capa dentro do arquivo. A prévia de livro, quando prevista no conteúdo, é independente desse cartão.

As capturas da [Faísca em 390 px](2026-12-29-consulte-celular.png) e do [Explorador em 1.440 px](2026-12-29-consulte-computador.png) vêm do componente real com dados fictícios. O nome e o tamanho do arquivo no exemplo são os da amostra visual.

Para reproduzir nas sete faixas, rode na pasta `packages/community-kids` com o Chromium de testes instalado.

```sh
node tests/jornada-browser.mjs --nome=AulaMaterial --larguras=390,768,1440 --fotos
```

Em cada largura, confira o título por inteiro e as ações. A prova local adicional interceptou a resposta do anexo, entregou o PDF de Digitação da faixa e comparou os bytes salvos. O clique deve pedir uma vez, manter a aula na mesma página e passar para a indicação de download efetuado. A prova local não exercita a autorização da conta no servidor.

## Digitação e Oficina de Ideias

- O [cadastro](https://github.com/informach/sistema-zero/actions/runs/52424844226) e a [publicação dos cursos e das trilhas](https://github.com/informach/sistema-zero/actions/runs/52425461016) usaram as APIs do Admin em staging. A área de Digitação tem sete cursos com nove aulas cada, sete trilhas de cinco etapas, 21 bibliotecas de prática e sete de desafio final. Há 70 atividades nas 28 bibliotecas. Não foram criadas ofertas.
- A [revisão das bibliotecas](https://github.com/informach/sistema-zero/actions/runs/52427141911) confirmou a edição 3. Em cada grupo de três práticas, o horário de criação pode ser igual. O desempate por identificador não representa o roteiro do curso. O mapa reconhece o conjunto completo dos títulos e restaura a ordem pedagógica, mantendo cada objeto autorizado com seu identificador e revisão. O teste `tests/bibliotecas/digitacao.test.ts` cobre as seis permutações de cada grupo, conjuntos incompletos, duplicatas e quatro larguras.
- A [edição mais recente das 63 aulas](https://github.com/informach/sistema-zero/actions/runs/52431218994) compara rascunho e publicação antes de editar e relê cada versão publicada depois da validação editorial. Todas as partes usam o mesmo vídeo provisório privado de dois segundos da pasta de homologação. O vídeo tem tela preta, áudio silencioso e uma única miniatura compartilhada. As capas individuais continuam no repositório. A primeira aula de cada faixa entrega o PDF atualizado por download direto. O bloco obrigatório continua sendo a prática. O texto e a barra de atividade adotam **Faça você**.
- O [cadastro da Oficina de Ideias](https://github.com/informach/sistema-zero/actions/runs/52428342049) publicou sete bibliotecas de Empreendedorismo independentes de Digitação. No uso livre, a página Meu Computador seleciona o ambiente no servidor pela faixa ativa. O simulador das aulas não importa o conjunto dos sete ambientes. Os painéis dos programas são preparados ao abrir.
- Antes de qualquer promoção para produção, substituir a mídia de homologação por gravações definitivas, associar as capas correspondentes e conferir a reprodução, as vozes e os direitos de acesso da conta. O vídeo comum não é conteúdo pedagógico. As falas sem áudio em cache dependem da leitura do navegador enquanto a cota do provedor estiver indisponível.

## Família

A pausa interrompe a renovação e agenda o lembrete. O lembrete não reativa a assinatura. O retorno à compra considera o período já pago e as operações em confirmação. A regressão de banco exerce duas tentativas concorrentes de enfileirar avisos com 30 dias após a escolha de 60 dias. Os dois responsáveis recebem a mesma informação na fila de teste. A validação usou um PostgreSQL local e não enviou mensagens ou pagamentos reais.

## Resultados da rodada

- No Chromium local, 21 combinações de faixa e largura para Consulte passaram com a resposta de download interceptada e os arquivos de Digitação atualizados. O CSS servido pelo Kids em staging foi conferido separadamente.
- As 189 rodadas de prática das 63 aulas renderizaram com a barra Faça você e a confirmação inicialmente desabilitada. As larguras alternaram entre 390, 768 e 1.440 px. O teste local percorreu a expansão e a saída por Escape na primeira aula de cada faixa e completou uma rodada da Faísca. As 189 verificações de abertura não representam 189 conclusões.
- Em staging, com um perfil de homologação da Faísca, as seis aberturas dos três níveis de Digitação, avulsas e pela trilha, mostraram os três identificadores na sequência editorial. Nenhuma iniciou tentativa ou apresentou erro de página. O teste não autorizou compras nem gravações no histórico de jogo.
- No Família, 31 testes de compras e regras. Em Payments, 652 testes de aplicação e unidade e 54 testes com PostgreSQL para os fluxos de cobrança familiar, financiamento da pausa, lembretes e regularização. No Messaging, quatro testes dos modelos de aviso. A implantação registrou a atualização dos modelos de pausa, encerramento e lembrete em 29/12 às 02h26 UTC.

### Estúdio Pro

A [imagem](https://github.com/informach/sistema-zero/actions/runs/52366301479), a [matriz de jogos](https://github.com/informach/sistema-zero/actions/runs/52373683837) e o [CI da versão candidata](https://github.com/informach/sistema-zero/actions/runs/52416757778) foram aprovados. A [primeira publicação](https://github.com/informach/sistema-zero/actions/runs/52430820480) parou na autenticação da Cloudflare durante a gravação do SDK. O Worker de staging permaneceu na versão anterior. O CI da candidata não cobre as alterações posteriores no Kids e no Família.
