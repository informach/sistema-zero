# Texto maior: armazenamento negado e preferência assíncrona

O botão novo da aula lia `localStorage` sem tratar `SecurityError`. A negação do
armazenamento derrubava o componente. A leitura agora conserva a preferência
da conta quando o navegador não permite ler; alternar continua funcionando na visita.

O estado do botão também era uma cópia isolada do atributo do HTML. Se a
preferência da conta chegasse depois da montagem, o texto aumentava, mas o botão
continuava anunciando desligado e o primeiro clique não desligava a escolha.
O botão acompanha o atributo efetivamente usado pelo CSS, com um observador
limitado a esse atributo e desconectado ao desmontar. A alternância lê essa
mesma fonte; a montagem não apaga a preferência existente.

Os dois casos foram reproduzidos antes e passaram depois: componente real,
aplicador real de preferências, armazenamento bloqueado como limite explícito,
atualização assíncrona e alternância verificadas no DOM.2casos/10asserts;
lint dos2arquivos e diffcheck aprovados. Não representa prova de navegador ou
de staging; os checks remotos da candidata da aplicação ainda são necessários.
