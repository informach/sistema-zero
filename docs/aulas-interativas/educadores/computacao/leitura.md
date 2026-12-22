# Ensinar pensamento computacional

### 1. Distinguir acesso e cópia

Oficina do Bairro · EM13CO06, EM13CO15

**Uma cópia que você consegue abrir**

Quem guarda o ingresso de um jogo só como link no e-mail pode ficar parado na catraca: com milhares de celulares no mesmo lugar, a internet não carrega, e o link não abre. Um link guarda só o caminho até um site, e esse caminho precisa de internet. Um arquivo baixado, como um PDF ou uma imagem, leva o conteúdo para dentro do aparelho e abre mesmo sem rede. Vale guardar assim os documentos que precisam abrir em lugares sem sinal. A Débora tem dois arquivos do currículo: o texto, que ela edita, e o PDF, que manda para as vagas. Para uma vaga nova, apagou do texto o emprego antigo na padaria e salvou por cima, a conselho do André. A vaga seguinte pedia experiência com atendimento, justamente o que estava na padaria. O PDF antigo ainda tinha essa parte, mas ele serve para ler e enviar, não para editar. Por isso vale guardar a fonte editável e a versão de envio, e salvar cada mudança como uma versão nova, com nome e data, em vez de salvar por cima.

**Na sala de aula**

Compare duas previsões com o mesmo arquivo. Uma dupla guarda o endereço e outra leva uma cópia. Revele o resultado só depois que todos tiverem indicado o que acreditam que acontecerá e por quê.

**Situação para discutir**

Todos favoritaram o aviso. A turma acredita que ele abrirá em uma sala sem rede. Qual experimento propor?

**Sem tela**

Distribua um endereço e um texto em envelopes. Peça uma previsão individual antes de retirar o acesso à fonte.

### 2. Da regra ao algoritmo

Oficina do Bairro · EM13CO02, EM13CO05

**Do pedido à confirmação**

No prédio da Débora, duas famílias reservaram o salão de festas para o mesmo sábado, e a síndica avisou que a portaria passaria a organizar melhor as reservas. Organizar melhor é uma intenção, não uma regra: cada pessoa entende de um jeito, e nenhum sistema automatiza uma intenção. Para virar regra, é preciso dizer que dado entra, o que a regra decide e o que acontece com cada pessoa, inclusive com quem não fica com a data. Um critério como dar o salão a quem precisa mais só vira regra quando existe um dado que permita decidir. O André vende marmitas pelo celular. Numa sexta, com dez feijoadas na panela e os pedidos chegando todos de uma vez, ele confirmou cada mensagem antes de olhar a panela e, no fim, tinha prometido doze. Duas pessoas ficaram sem a marmita prometida. O problema não foi a quantidade, foi a ordem: um atendimento tem etapas, e as mesmas etapas, em outra ordem, dão outro resultado. A ordem decide se a promessa é verdadeira.

**Na sala de aula**

Peça um procedimento que outra equipe consiga executar. Separe a entrada, a decisão e o comprovante. Se a ordem falhar, voltem ao primeiro passo que depende de algo ainda desconhecido.

**Situação para discutir**

As equipes confirmam a reserva antes de olhar o saldo. Qual teste torna o erro visível?

**Sem tela**

Peça que outra dupla execute as instruções literalmente. Marquem a primeira linha ambígua.

### 3. Testar os limites

Oficina do Bairro · EM13CO01, EM13CO02, EM13CO06

**O saldo de vagas**

Na entrada do estacionamento de um mercado, um painel mostra as vagas livres de cada andar com uma conta só: vagas do andar menos carros que estão lá dentro. No térreo, com 30 vagas e 26 carros, o painel mostra 4. O subsolo, com 18 vagas, usa a mesma regra; só mudam os números de entrada. Reaproveitar uma solução que funciona economiza trabalho e erro, desde que se entenda o que cada parte faz e o que precisa ser igual nos dois casos. A associação de moradores fretou uma van de 16 lugares para um passeio, e a planilha de inscrição aceitava mais uma pessoa enquanto o número de inscritos fosse até 16. Com 16 inscritos, a regra ainda deixou entrar a décima sétima pessoa, e no dia do passeio faltou um banco. O erro de uma regra de vagas costuma morar no limite, onde a resposta muda. Por isso o primeiro teste é o caso de fronteira: com uma vaga e com nenhuma.

**Na sala de aula**

Uma conta certa pode alimentar uma decisão errada. Peça um exemplo em que as duas condições dão respostas diferentes. Registre o saldo antes de decidir e depois de cada aceite.

**Situação para discutir**

Um grupo aceita pedidos quando saldo ≥ 0. Outros só testaram com saldo 5.

**Sem tela**

Faça uma tabela com antes, ação e depois. Peça que alguém execute um novo pedido usando o último saldo.

### 4. Registros que mudam de lugar

Oficina do Bairro · EM13CO12, EM13CO13, EM13CO06

**Uma lista confiável**

Na vaquinha do futebol de sábado, a planilha juntou doze comprovantes de Pix. Dois eram o mesmo Pix enviado duas vezes, e um pagamento tinha sido devolvido. Dois comprovantes com o mesmo código de transação são um pagamento só. Contar com confiança é fazer uma consulta aos dados: escolher o que vale e contar identificadores diferentes, e não linhas. Mudar a ordem das linhas não muda o resultado de uma consulta bem feita. O André guarda os clientes fixos das marmitas numa planilha com código, nome, bairro e endereço. Para trocar o endereço da cliente de código 7, ordenou a planilha por bairro e mudou a terceira linha, que já era de outra pessoa. Ordenar muda a posição das linhas; o que identifica cada registro é o código, que separa até dois clientes de mesmo nome. Na hora de alterar, muda-se só o campo necessário.

**Na sala de aula**

Varie dois aspectos em momentos diferentes. Primeiro troque a ordem. Depois duplique uma ficha. Pergunte o que deveria permanecer igual na contagem e o que a turma realmente observou.

**Situação para discutir**

Uma planilha reordenada levou um grupo a cancelar o pedido da terceira linha por engano.

**Sem tela**

Recorte fichas com código e situação. Peça uma regra que sobreviva à troca de posições.

### 5. Comparar métodos

Oficina do Bairro · EM13CO03, EM13CO06, EM13CO15

**Escolher uma ferramenta**

Para achar nomes repetidos na lista de convidados do casamento, a Débora pode comparar cada nome com todos os outros: com dez nomes, são cem comparações; com vinte, quatrocentas. O dobro de nomes dá quatro vezes o trabalho. Com a lista em ordem alfabética, basta passar por ela uma vez, olhando cada nome ao lado do vizinho: vinte nomes, vinte olhadas. Os dois jeitos chegam ao mesmo resultado, mas gastam recursos bem diferentes, e a diferença pesa mais quanto maior a lista. O André testou dois aplicativos para preencher, no ônibus, uma inscrição de vinte campos. O primeiro abre em 2 segundos e não guarda nada até o fim; o segundo abre em 6 e salva cada campo preenchido. Quando o sinal caiu no meio do caminho, o mais rápido perdeu tudo, e os segundos ganhos na abertura viraram minutos de retrabalho. Avaliar um programa é medir a tarefa inteira, nas condições reais de quem usa, e não só o número mais fácil de medir.

**Na sala de aula**

Antes da comparação, escrevam o critério de sucesso. Em uma situação, importa o número de operações. Em outra, a recuperação de uma versão pesa mais. Cada critério pede uma evidência diferente.

**Situação para discutir**

Dois grupos mediram rotinas em computadores diferentes e declararam vencedor pelo tempo.

**Sem tela**

Com quatro e oito cartas, registrem quantas comparações e leituras cada rotina exige.

### 6. Percorrer uma rede

Oficina do Bairro · EM13CO07, EM13CO05, EM13CO06

**Onde a conexão faz falta**

O aplicativo do posto de saúde não carrega na casa da Débora, embora o wi-fi mostre o sinal cheio. O sinal mede só o trecho entre o celular e o roteador. Dali, o pedido segue para o provedor, a empresa da internet, atravessa outras redes até o servidor onde está a agenda, e a resposta volta pelo mesmo caminho. A internet é uma rede de redes, com regras combinadas, os protocolos. Testes simples, como trocar de rede ou abrir outro site, ajudam a descobrir em que trecho está a falha. Num sábado de feira, a maquininha de cartão do André para de aprovar pagamentos porque o sistema do banco caiu. Usar a maquininha da barraca vizinha não resolve, porque as duas dependem do mesmo serviço: trocar de aparelho só ajuda quando o problema está no aparelho. O que se pode fazer é anotar a venda como pendente e só considerá-la paga quando o pagamento aparecer confirmado. Anotar guarda o pedido; não garante o dinheiro.

**Na sala de aula**

Dê a cada participante apenas o que seria visível no seu ponto da rede. Compare a visão do aparelho com a do servidor quando a confirmação se perde na volta.

**Situação para discutir**

A turma confunde ícone de Wi-Fi com confirmação no servidor.

**Sem tela**

Distribua papéis de aparelho, roteador, provedor e servidor. Registrem onde cada bilhete parou.

### 7. Dados sob medida

Oficina do Bairro · EM13CO08, EM13CO26, EM13CO17

**Só os dados necessários**

O grupo de caminhada do bairro abriu inscrições numa planilha que pede nome, telefone, endereço, número do documento e os remédios de cada pessoa, sem dizer para quê, com o link aberto no grupo de mensagens. Para avisar o horário, basta um contato; o documento não serve para essa tarefa. A LGPD, a Lei Geral de Proteção de Dados, pede que cada dado tenha uma finalidade e que se colete só o necessário. Remédio é dado de saúde, um dado sensível, que pede ainda mais cuidado. Proteger também é decidir quem pode ver a planilha. A Débora recebe a mensagem de um número novo, de alguém que diz ser o sobrinho dela e pede um Pix urgente, com a foto dele no perfil. A pressa é parte do golpe: quem pede quer uma decisão antes da conferência, e uma foto de perfil qualquer pessoa copia. O seguro é conferir por um canal conhecido antes da mensagem, como o número antigo do sobrinho ou outra pessoa da família, e, se for golpe, avisar o banco pelo aplicativo oficial.

**Na sala de aula**

Faça a análise de finalidade antes de abrir qualquer formulário. Para cada campo, peça uma justificativa, um destinatário e um prazo de descarte. Trabalhe com dados inventados, inclusive na demonstração.

**Situação para discutir**

Uma equipe quer anexar documentos reais para tornar um formulário de ensaio convincente.

**Sem tela**

Dê cartões de campos fictícios. Cada dupla deve descartar dois e explicar quem ainda precisa ler os demais.

### 8. Saldo ou pico?

Oficina do Bairro · EM13CO11, EM13CO12, EM13CO13

**Previsões para a sala**

Um restaurante por quilo tem 25 cadeiras, e o dono anota a ocupação só no fim de cada hora. Ao meio-dia entram 18 e saem 6: ficam 12. À uma, chegam mais 15 antes de saírem 20, e a anotação mostra 7, como se nunca tivesse faltado cadeira. Logo depois das chegadas, porém, havia 27 pessoas para 25 cadeiras. Um modelo de ocupação precisa seguir os fatos na ordem em que acontecem e registrar o estado a cada mudança; olhar só o fim da hora leva a decisões erradas, como a de quantas cadeiras ter. Na lotérica do bairro, o caixa atende 20 pessoas a cada meia hora, e 80 aparecem numa manhã. Espalhadas, 20 por meia hora, ninguém espera. No dia de pagamento, porém, 50 chegam na abertura, e 30 ficam na fila depois da primeira meia hora, entrando na conta da seguinte. O total é o mesmo, mas a fila depende de como as chegadas se distribuem no tempo. Por isso um modelo de fila precisa de uma hipótese escrita sobre as chegadas.

**Na sala de aula**

Separe chegadas, atendimentos e espera. Uma boa previsão precisa dizer quando a observação foi feita. Compare a medida logo após a entrada com a medida ao fim da rodada.

**Situação para discutir**

O relatório registra apenas a ocupação no fim do período. A direção quer saber se houve superlotação.

**Sem tela**

Peça dois históricos com o mesmo saldo e picos diferentes. Representem os instantes com blocos empilhados.

### 9. Revisão humana e IA

Oficina do Bairro · EM13CO10, EM13CO14, EM13CO20, EM13CO05

**Conferir antes de divulgar**

No grupo da família chega uma mensagem em letras grandes dizendo que quem não fizer um recadastramento até segunda perde um benefício. Não tem data, não diz quem escreveu e já tem quinhentos compartilhamentos. Compartilhamentos mostram só que muita gente repassou. Conferir é procurar quem tem autoridade sobre o assunto, como o site ou o aplicativo oficial, o telefone oficial ou o posto de atendimento, e olhar quem publicou, quando e com base em quê. Enquanto nada confirma, a mensagem é só uma alegação. A Débora pediu a um assistente de inteligência artificial um resumo da conta de luz. O texto ficou claro e bem escrito, mas dizia que a conta vence no dia 15, e a conta diz dia 10. Um assistente desses gera o texto mais provável a partir de muitos exemplos, e escrever bem não garante acertar o dado. O resumo ajuda a escrever, mas o dado se confere no documento, e quem lê merece saber que o texto teve ajuda de uma ferramenta e quem o conferiu.

**Na sala de aula**

Peça que cada grupo assinale uma frase verificável. Compare-a com o registro original e destaque o que ainda é inferência. Registre o papel da ferramenta automática e da revisão humana.

**Situação para discutir**

Um texto gerado anuncia mais vagas que o registro do dia. O grupo cita a fluência como sinal de precisão.

**Sem tela**

Entregue dois textos fictícios e a fonte datada. Marquem confirmado, divergente ou ainda incerto em cada frase.

### 10. O alcance de um teste

Oficina do Bairro · EM13CO04, EM13CO01, EM13CO02, EM13CO05

**Automação com teste**

O médico receitou à Débora um remédio de 8 em 8 horas, por 2 dias. No aplicativo de lembretes, ela informou a primeira dose, o intervalo e os dias, e o aplicativo criou sozinho a lista de seis alarmes que o relógio do celular vai tocar. Um programa produziu instruções para outro programa executar: isso se chama metaprogramação. Já um bilhete com 8 em 8 horas, colado na geladeira, é só um dado e não toca nada. A lista gerada também precisa ser conferida antes de se confiar nela. A atualização do celular do André está parada em 99 por cento há vinte minutos. Não dá para ter certeza de que travou: pode estar só demorando. Os sistemas usam um limite de tempo e interrompem o que passa dele, mas parar no limite não prova que o programa nunca terminaria. A ideia de um programa vigia, que descobriria sempre se outro travou, também não resolve: está provado que não existe um vigia que acerte para qualquer programa e qualquer entrada. O limite de tempo é uma escolha prática, não uma prova.

**Na sala de aula**

Interromper uma execução em certo tempo só descreve a janela observada. Faça a turma formular uma conclusão limitada ao lote testado e depois procurar uma entrada que exija mais passos.

**Situação para discutir**

Após três passos, a execução é interrompida pelo simulador. Um grupo afirma ter provado um laço infinito.

**Sem tela**

Use um envelope por comando. Uma dupla executa e outra marca a última ação observada.

### 11. Robótica sem adivinhação

Oficina do Bairro · EM13CO16, EM13CO02, EM13CO01

**Um carrinho na oficina**

O André ganhou um robô aspirador e monta a rota dele no aplicativo, numa planta da sala em quadradinhos. Entre a porta e a janela, o sofá ocupa o caminho reto, e uma rota que vai reto bate nele. A rota é um programa, uma sequência de movimentos, e a ordem decide por onde o robô passa: os mesmos movimentos, em outra ordem, contornam o sofá. Testar a sequência na planta, um passo de cada vez, evita descobrir o erro na sala. No prédio da Débora, o portão da garagem fecha sozinho e tem um sensor perto do chão. A cada movimento, ele confere se há algo no caminho; se um carro entra na frente, o portão para e, em muitos modelos, volta a abrir. Desligar o sensor porque ele interrompe o portão seria tirar justamente a proteção. É uma regra com decisão, conferida de novo a cada movimento, porque o mundo muda enquanto o portão anda; uma lista fixa de movimentos não percebe isso.

**Na sala de aula**

Compare um trajeto programado de antemão com uma decisão baseada no sensor. O teste deve distinguir o avanço em espaço livre da resposta diante de um bloqueio.

**Situação para discutir**

O robô da equipe parou antes da barreira. Ele também ficou parado com a pista livre.

**Sem tela**

Marquem casas no papel. O colega que controla a barreira muda sua posição entre os testes.

### 12. Colaboração acessível

Oficina do Bairro · EM13CO09, EM13CO15, EM13CO17, EM13CO18, EM13CO06

**Organizar o trabalho em conjunto**

O André levava uma hora para passar a limpo, numa planilha, os gastos e as vendas do mês. Agora a planilha importa o extrato do banco e separa tudo por tipo em 5 minutos, mas classificou como venda o Pix da irmã dele, que pagava um empréstimo. Conferir os casos estranhos leva mais 15 minutos, e o fechamento passa a levar 20. A automação mudou o trabalho: tirou a parte repetitiva e deixou com a pessoa a decisão que pede conhecer o caso. A associação de moradores escreve a ata das reuniões num documento online, aberto para qualquer pessoa com o link editar, e um parágrafo sumiu. A Débora, da diretoria, trabalha à noite, não vai às reuniões e precisa revisar a ata. Colaborar num documento é combinar quem pode editar, como cada pessoa deixa a sua revisão, mesmo em outro horário, e como voltar a uma versão anterior. O documento também precisa funcionar para todo mundo, inclusive para quem não usa mouse.

**Na sala de aula**

Identifique o que a tarefa realmente avalia. Se o objetivo é ordenar cenas, botões, teclado e indicação oral podem preservar a mesma decisão. A revisão deve ficar aberta para quem participa em outro horário.

**Situação para discutir**

A entrega exige arrastar cartões em horário único. Parte da turma usa teclado ou acessa em outro turno.

**Sem tela**

Use uma ficha de passagem de turno. O grupo seguinte deve reproduzir a última decisão antes de editar.

### 13. Convivência protegida

Oficina do Bairro · EM13CO23, EM13CO24, EM13CO25, EM13CO20

**Convivência e disponibilidade**

No grupo de mensagens do trabalho do André, alguém manda uma figurinha zombando do sotaque de uma colega que veio do Nordeste, e ela sai do grupo. Encaminhar o print para outros grupos, mesmo para criticar, espalha a piada e expõe a colega de novo. Zombar de alguém pela origem é discriminação, também no mundo digital. Uma resposta que protege apoia a pessoa em particular, sem pedir que ela se explique, e leva o caso a quem pode agir, como quem administra o grupo ou o canal da empresa, com só o necessário. O André recebe pedidos de marmita a qualquer hora e responde até meia-noite; dorme mal e começa o dia cansado. Um pedido para o dia seguinte, mandado às onze da noite, pode esperar a manhã. Estar disponível o tempo todo tem preço no sono, na atenção e na saúde. Regras claras ajudam: um horário de atendimento, uma resposta automática que diz quando os pedidos serão lidos, uma anotação do que ficou pendente e um caminho combinado para o que não pode esperar.

**Na sala de aula**

Separe o acolhimento de uma situação real da discussão pedagógica. Siga o protocolo institucional e restrinja o acesso às informações. Para ensinar o procedimento, use uma situação inventada.

**Situação para discutir**

Uma postagem ofensiva atinge um estudante. A turma quer discutir a captura em público.

**Sem tela**

Construam um fluxo de ajuda com destinatários definidos para recados comuns e situações urgentes.

### 14. Direitos e circulação

Oficina do Bairro · EM13CO20, EM13CO21, EM13CO22, EM13CO26, EM13CO14

**Um aviso que pode circular**

A Débora monta o cartaz de um bazar beneficente com uma foto encontrada numa busca de imagens e pensa em escrever imagem da internet embaixo. Crédito não é permissão: toda obra tem autor, e quem decide como ela pode ser usada é o autor, pela licença. Algumas licenças, como as Creative Commons, permitem o uso desde que se cite a obra, o autor e a licença; outras não permitem. Uma foto feita por alguém do bazar é de quem a fez. Um folheto da campanha de vacinação do bairro circulou com o endereço errado, rua das Flores, 120, quando o certo é 210, e quem o fez apagou a imagem só do grupo onde a tinha postado. Apagar não avisa quem já repassou. Uma boa correção diz o que mudou, de quanto para quanto, quando e com base em quê, e vai pelos mesmos caminhos por onde o erro andou. Escrita em texto, e não só dentro da imagem, ela chega também a quem usa leitor de tela.

**Na sala de aula**

Verifique direito de uso e alcance da mensagem em etapas distintas. Mesmo um cartaz com a atribuição correta pode deixar alguém de fora se o horário só estiver disponível em áudio.

**Situação para discutir**

Um cartaz usa imagem de busca sem licença conhecida e avisa a mudança de sala só em áudio.

**Sem tela**

Distribua fichas de autoria e licença. Cada grupo deve montar um crédito e uma alternativa textual ao aviso.

### 15. Defender um projeto

Oficina do Bairro · EM13CO01, EM13CO02, EM13CO11, EM13CO12, EM13CO18, EM13CO19, EM13CO21, EM13CO22

**Sua agenda de atendimento**

Um posto de saúde tem 12 consultas por dia, entre manhã e tarde, e a procura é de 9 pessoas de manhã e 3 à tarde. Dividir seis e seis parece justo, mas deixa três pessoas da manhã sem consulta e três vagas vazias à tarde, porque a vaga só serve no horário em que a pessoa pode ir. Uma boa divisão nasce dos dados da procura. E, quando a decisão é de outra pessoa, como a direção, a proposta é negociada com esses dados. O André precisa decidir quantas marmitas fazer para o almoço e quantas para o jantar. Na segunda, os pedidos se concentram no almoço; na sexta, no jantar. Uma divisão montada olhando só a segunda sobra no almoço e falta no jantar da sexta. Um plano bom é testado em mais de um cenário, com os resultados guardados lado a lado, e apresentado com a escolha, o que ela resolve e o que o teste não cobriu.

**Na sala de aula**

Defina o que conta como solução antes do teste. Se mais de um plano respeita os limites, avalie a qualidade da comparação, a transparência da fila e a justificativa de cada equipe.

**Situação para discutir**

Duas agendas respeitam o limite de espera. A turma pergunta qual copiar.

**Sem tela**

Organize uma revisão por pares com três critérios. Respeitou a capacidade? Expôs a fila? Explicou a troca?

### 16. Observar antes de intervir

Faísca · Educação Infantil e 1º ano · EI03CO01, EF01CO02

**O som que volta**

Uma repetição pode caber no corpo. Faça uma palma e duas batidas de pé. Espere um instante e repita. Quando você para no meio, que som vem depois? Se o som for uma barreira, troque a palma por um círculo e o pé por um quadrado.

**Na sala de aula**

Peça uma continuação por gestos. Em outra rodada, troque o material e observe se a criança conserva a organização do grupo. No primeiro ano, proponha uma sequência do cotidiano. Uma pessoa dita como guardar os materiais e outra segue os passos na ordem indicada.

**Situação para discutir**

Na roda de padrões, algumas crianças acompanham os colegas olhando as mãos da professora. O que observar?

**Sem tela**

Faça duas rodadas curtas, uma sonora e outra com objetos táteis. Registre o menor apoio usado em cada uma.

### 17. Planejar a partir da habilidade

Explorador · 2º e 3º anos · EF02CO01

**Um mapa que serve à rota**

Um mapa é um modelo. Ele guarda relações que importam para uma tarefa. O rio corta o parque e só há uma travessia. Um desenho detalhado das árvores pode ajudar a reconhecer o lugar. Será que ele mostra como chegar ao jardim?

**Na sala de aula**

Antes de desenhar, definam usuário e destino. Comparem modelos pela orientação que oferecem. Uma segunda rota pode exigir outros atributos.

**Situação para discutir**

O plano diz apenas “desenhar um mapa bonito”. A turma deve comparar representações. Que ajuste fazer?

**Sem tela**

Planeje uma rota acessível e outra com uma barreira. Peça que a dupla explique qual detalhe afeta cada público.

### 18. Uma grade para todos

Construtor · 4º e 5º anos · EF04CO01

**Duas pistas para uma casa**

Na nossa grade, as linhas são lidas de cima para baixo e as colunas da esquerda para a direita. A primeira pista indica a linha. A segunda, a coluna. Enquanto escolhe, acompanhe qual casa muda quando só uma pista é trocada.

**Na sala de aula**

Separe orientação espacial de precisão motora. Disponibilize uma grade tátil ou leitura por linhas. Preserve a escolha das duas coordenadas em todos os formatos.

**Situação para discutir**

Uma dupla entende as posições, mas um estudante não consegue arrastar o marcador. Como incluir os dois?

**Sem tela**

Em dez minutos, modelem uma posição, alternem quem dita e localiza, depois recolham uma resposta individual em formato livre.

### 19. Investigar a qualidade dos dados

Inventor · 6º e 7º anos · EF06CO01

**O zero que faz diferença**

No clube fictício, o código de um livro tem três caracteres e a quantidade indica quantos exemplares há. Os dois campos parecem números. Um é usado para identificar, o outro para calcular. O que acontece quando o cadastro converte os dois em quantidades?

**Na sala de aula**

Peça que os grupos justifiquem o tipo de cada coluna pela operação que precisa suportar. Em seguida troquem tabelas e tentem encontrar uma entrada que exponha perda de informação.

**Situação para discutir**

Na lista da feira, o código 003 virou 3. O grupo tratou todo campo com algarismos como quantidade.

**Sem tela**

Distribua cartões fictícios. Uma equipe classifica, outra inventa um caso que poderia quebrar a regra e a primeira revisa.

### 20. Rastrear e depurar uma busca

Arquiteto · 8º e 9º anos · EF08CO03

**Até onde procurar?**

Uma busca sequencial percorre uma lista em ordem. A cada posição, compara o valor com o alvo. Pode parar ao encontrar o item ou ao terminar a lista. Vale testar o último item e um ausente, pois os dois exigem percorrer a lista inteira.

**Na sala de aula**

Peça que um grupo escreva a regra e outro execute sem completar instruções omitidas. Compare a última posição visitada com o tamanho da lista e proponha um teste com lista vazia.

**Situação para discutir**

Um algoritmo de busca para antes do último item. Quem programou também fez todos os testes.

**Sem tela**

Peça uma tabela de índice, valor e decisão. Depois transcrevam em código ou blocos, executem e justifiquem a condição de parada.

### 21. Avaliar um projeto reaproveitável

Visionário · Ensino Médio · EM13CO01

**Uma regra em outro projeto**

Para emprestar materiais, uma equipe criou uma regra. A disponibilidade é o total menos a quantidade já reservada. Na organização de um ensaio, o mesmo cálculo serve para lugares. O resultado do dia anterior, porém, pode deixar de servir.

**Na sala de aula**

Avalie o que foi reutilizado, o que mudou e como foi validado. Na EJA, escolha a situação com o grupo e adapte as representações. A faixa de adulto não determina uma etapa escolar.

**Situação para discutir**

Duas equipes entregaram projetos. Uma tem acabamento melhor. A outra demonstrou como reaproveitou uma regra em outro contexto.

**Sem tela**

Reserve um encontro para propor e testar e outro para revisar. Registre se a pessoa reutilizou, explicou e validou a regra, sozinha ou com apoio.
