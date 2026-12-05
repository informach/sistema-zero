# MP-30: referências nativas do Turtle

Estado: componente local de C3/D, sem instalação ou liberação de runtime. MP-30 continua aberta.

O componente recebe o módulo Turtle realmente instalado e a tela atual antes do código do aluno. Ele captura somente instâncias reais, os itens existentes da forma e a pose nativa. Não cria uma tartaruga de substituição nem transmite objetos Python pela FFI. Referências usam identidade fraca, a mesma tela e a mesma aparência; descarte, tela limpa, item removido e substituição por outra forma invalidam a referência antiga.

A aplicação da pose usa coordenadas nativas, com y para cima, sem chamada de movimento, desenho, checkpoint, caneta ou desfazer. A conversão do kernel continua sendo responsabilidade do contrato de apresentação existente. Todos os valores são validados antes de escrever. Os acessos capturados à memória nativa evitam getters e igualdade de subclasses do aluno, assim como um construtor ou leitor de vetor substituído depois da preparação.

Verificação local: CPython 3.14.2 e o Turtle distribuído de verdade, onze casos passando. O transporte gráfico é um gravador explícito, não prova pixels ou conexão Frame/Worker. Os testes cobrem forma composta e imagem, dados primitivos novos, identidade, descarte, referências cruzadas, pose e caneta/desfazer, números inválidos e grandes e substituições de métodos. O wrapper Bun também passou e será descoberto pela suíte normal do Estúdio.

Controles negativos: chamar o construtor de vetor substituído, ler o __dict__ do aluno e aceitar uma referência com aparência substituída fizeram seus testes específicos reprovar. O arquivo original foi restaurado e os onze casos passaram de novo.

Faltam adoção dos itens no renderizador privado, controle da física local, registro opaco por geração, confirmação de vínculo, câmera, controles, ciclo de vida e a conexão real do dono do Worker. Este componente não oferece `ready()` nem é um controlador vazio aceito pelo interpretador. Não comprova Pyodide ou Multiplayer completo no Turtle. Os demais motores permanecem em suas etapas.

Revisão do componente: a criação de referências fracas passou a usar a função capturada antes do código do aluno. Um teste novo substitui `weakref.ref` e comprova que a função substituída não é invocada. Esse teste reprova no primeiro commit do componente e passa após a correção. A normalização limitada do quaternion também não depende de uma função mutável do módulo math.

Revisão da troca de aparência: o objeto da criança continua sendo o mesmo quando troca de forma. A troca invalida o retrato visual antigo, mas não pode impedir a aplicação da pose confirmada ao mesmo objeto ainda vivo. O resolvedor distingue essas duas verificações. Um caso novo troca de polígono para imagem, recusa o retrato antigo, aplica a pose ao objeto real e preserva a trava de movimento até o dono liberar o vínculo. O teste falhou no código anterior, passou após a correção e a suíte nativa passou com 14 casos no CPython 3.14.2. Remover o objeto/tela continua invalidando tanto retrato quanto pose. A geração da entidade e a autorização continuam sob responsabilidade do controlador, ainda pendente. Não houve prova nova de Pyodide ou aceite global da MP-30 por esta revisão.
