"""Uso único (já aplicado em 22/12/2026): reescreve, nos testes de DOM do member-shell, os testes do momento 2
das 19 aulas com caso próprio do Inventor (jogados só com toques, no componente real).

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/registros/momento2_fixtures.py
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[6]
F = RAIZ / 'packages/member-shell/tests/fixtures'


def bloco(t, prefixo, novo):
    i = t.index("test('" + prefixo)
    j = t.index('\n})\n', i) + 4
    return t[:i] + novo.strip('\n') + '\n' + t[j:]


NR1 = {
'I01 M2': r"""test('I01 M2: prevê “Fica maior”; 807 volta; 870; o porquê', async () => {
  const item = momento(1, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica maior')
  await game.tap('Cartão 8')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 7')
  await game.tap('Casa das unidades')
  expect(game.fala()).toBe(
    '807 não é o maior. A dezena vale mais que a unidade: o 7 rende mais nas dezenas.',
  )
  await game.tap('Cartão 7')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await explica(game, item, 'certa', 0, 'Os dois têm três algarismos: 8, 7 e 0.')
  await game.close()
})""",
'I02 M2': r"""test('I02 M2: prevê “Sim, um terço”; ÷ 2 e ÷ 3; 4 volta; 2; o porquê', async () => {
  const item = momento(2, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim, um terço')
  expect(game.has('Cortar depois da peça')).toBe(false)
  await game.tap('Cortar em 2 partes iguais')
  await game.tap('Parte de 3 peças', 1)
  await game.tap('Cortar em 3 partes iguais')
  await game.tap('Parte de 1 peça')
  await game.digita(4)
  expect(game.fala()).toBe('O terço é do resto, 3 peças, não das 6.')
  await game.digita(2)
  await explica(game, item, 'certa', 1, 'O terço usado é do resto, 3 peças: é 1, não 2.')
  await game.close()
})""",
'I03 M2': r"""test('I03 M2: prevê “Volta a 600”; aumenta 30%, nova barra, um quarto; 780 e 630 voltam; 585', async () => {
  const item = momento(3, 2)
  const game = await mount(item)
  await preve(game, item, 'Volta a 600')
  for (let k = 0; k < 3; k++) await game.tap('Lugar de coluna nova')
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra')
  await game.digita(780)
  expect(game.fala()).toBe('Esse é depois do aumento. Falta tirar 25%.')
  await game.digita(630)
  expect(game.fala()).toBe('Não se subtraem: os 25% são de 780, não de 600.')
  await game.digita(585)
  await explica(
    game,
    item,
    'diferente',
    0,
    'Porcentagens de bases diferentes não se subtraem: 25% de 780 é 195.',
  )
  await game.close()
})""",
'I04 M2': r"""test('I04 M2: prevê “Fica 8 vezes menor”; 1 : 1000; a carta 2 volta; 3000 e 300 voltam; 30', async () => {
  const item = momento(4, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica 8 vezes menor')
  await game.tap('Régua em centímetros')
  await game.tap('2')
  expect(game.fala()).toBe('O segmento passa do 2. Olhe na régua onde ele termina.')
  await game.tap('3')
  for (let k = 0; k < 3; k++) await game.tap('1 centímetro do mapa')
  await game.digita(3000)
  expect(game.fala()).toBe('Isso está em centímetros. A pergunta pede metros.')
  await game.digita(300)
  expect(game.fala()).toBe('1 m tem 100 cm, não 10.')
  await game.digita(30)
  await explica(game, item, 'certa', 0, 'O segmento continua com 3 cm. Mudou a escala.')
  await game.close()
})""",
'I09 M2': r"""test('I09 M2: prevê “Não”; 19 blocos; estrela e círculo voltam; o quadrado', async () => {
  const item = momento(9, 2)
  const game = await mount(item)
  await preve(game, item, 'Não')
  for (let k = 0; k < 19; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('estrela')
  expect(game.fala()).toBe('Sobra zero: a posição 57 fecha o 19º bloco.')
  await game.tap('círculo')
  expect(game.fala()).toBe('Círculo fica no meio do bloco.')
  await game.tap('quadrado')
  await explica(game, item, 'diferente', 1, 'Resto zero quer dizer bloco completo: cai no último.')
  await game.close()
})""",
'I12 M2': r"""test('I12 M2: prevê “Acima”; tira o pedaço; o contorno 32; 32 volta; 52', async () => {
  const item = momento(12, 2)
  const game = await mount(item)
  await preve(game, item, 'Acima')
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 32')
  await game.tap('Fora do retângulo')
  expect(game.said.at(-1)).toBe(areaFalaTirou(item.config as never))
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 32')
  await game.digita(32)
  expect(game.fala()).toBe('32 é o contorno. A área conta os quadradinhos.')
  await game.digita(52)
  await explica(game, item, 'certa', 1, '32 é o contorno. A área conta os quadradinhos.')
  await game.close()
})""",
'I17 M2': r"""test('I17 M2: prevê “Não precisa”; os cartões; sem Sim/Não: a resposta vem pela razão', async () => {
  const item = momento(17, 2)
  const game = await mount(item)
  await preve(game, item, 'Não precisa')
  const fazer = async (forma: string, pintura: string) => {
    await game.tap(forma)
    await game.tap(pintura)
    await game.tap('Fazer cartão')
  }
  await fazer('círculo', 'liso')
  expect(game.fala()).toBe('Quebra a regra: todo círculo é listrado.')
  await fazer('círculo', 'listrado')
  await fazer('quadrado', 'liso')
  expect(game.has('Sim')).toBe(false)
  await fazer('triângulo', 'listrado')
  // O contraexemplo está na tabela: sem “Sim”/“Não”, o “Por quê?” decide.
  expect(game.has('Sim')).toBe(false)
  expect(game.has('Não')).toBe(false)
  await explica(game, item, 'certa', 0, 'A regra é ao contrário: todo círculo é listrado.')
  await game.close()
})""",
}
NR2 = {
'I14 M2': r"""test('I14 M2: prevê “Não passa”; a tabela 3 × 5; 8 volta; 14; o porquê', async () => {
  const item = momento(14, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  for (const s of ['estrela', 'lua', 'coração']) await game.tap(`Símbolo ${s}: testar cada moldura`)
  await game.digita(8)
  expect(game.fala()).toBe('3 mais 5 conta as peças, não os pares.')
  await game.digita(14)
  await explica(game, item, 'diferente', 0, 'Só um par é proibido: tira 1.')
  await game.close()
})""",
'I15 M2': r"""test('I15 M2: prevê “Bastam”; 15 no pior caso; a 16ª; 15 volta; 16', async () => {
  const item = momento(15, 2)
  const game = await mount(item)
  await preve(game, item, 'Bastam')
  for (let k = 0; k < 3; k++)
    for (const caixa of ['Caixa 1', 'Caixa 2', 'Caixa 3', 'Caixa 4', 'Caixa 5']) await game.tap(caixa)
  expect(game.fala()).toBe('Todas com 3: é o pior caso. E a próxima peça?')
  await game.tap('Caixa 3')
  await game.digita(15)
  expect(game.fala()).toBe('Com 15 todas ficam com 3.')
  await game.digita(16)
  await explica(game, item, 'diferente', 1, 'Par não importa. Importa o pior caso: 3 em cada uma.')
  await game.close()
})""",
'I19 M2': r"""test('I19 M2: prevê “Mais”; 10 volta; estrela 11, lua 4 e a pista 3 dá 19', async () => {
  const item = momento(19, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  await game.digita(10)
  expect(game.fala()).toBe('10 mais 10 dá 20, não 22.')
  await game.digita(11)
  await game.digita(4)
  await game.digita(19)
  await explica(game, item, 'diferente', 1, 'Uma pista só não basta: confira todas.')
  await game.close()
})""",
'I22 M2': r"""test('I22 M2: prevê “Passa”; 9 no meio; 19 volta; 28', async () => {
  const item = momento(22, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Região A e B')
  await game.digita(19)
  expect(game.fala()).toBe('Tirou o meio duas vezes.')
  await game.digita(28)
  await explica(game, item, 'diferente', 2, 'Faltou quem usa só A: 21 − 9 = 12.')
  await game.close()
})""",
'I23 M2': r"""test('I23 M2: prevê “Vai”; 5465 volta; as trocas em cadeia; 4535 e 7003', async () => {
  const item = momento(23, 2)
  const game = await mount(item)
  await preve(game, item, 'Vai')
  await game.digita(5465)
  expect(game.fala()).toBe('Em cada ordem você tirou o menor do maior. Quando falta, troque.')
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.tap('dezenas:')
  await game.digita(4535)
  expect(game.fala()).toBe('4535! Agora confira: some 4535 com 2468.')
  await game.digita(7003)
  await explica(game, item, 'certa', 2, 'Depois da troca, nos milhares ficou 6 − 2 = 4.')
  await game.close()
})""",
'I24 M2': r"""test('I24 M2: prevê “Não passa”; 20 | 7 e 10 | 3; as quatro áreas; 221 volta; 351', async () => {
  const item = momento(24, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Cortar em 10 e 3')
  await game.tap('Cortar em 20 e 7')
  for (const [rotulo, area] of [
    ['Retângulo 20 por 10', 200],
    ['Retângulo 7 por 10', 70],
    ['Retângulo 20 por 3', 60],
    ['Retângulo 7 por 3', 21],
  ] as const) {
    await game.tap(rotulo)
    await game.digita(area)
  }
  await game.digita(221)
  expect(game.fala()).toBe('Faltaram dois retângulos: 20 × 3 e 7 × 10.')
  await game.digita(351)
  await explica(game, item, 'diferente', 2, 'O 3 multiplica o 27 todo: 27 × 3 = 81.')
  await game.close()
})""",
'I25 M2': r"""test('I25 M2: prevê “Pode”; 860 ÷ 7; 122 volta; 6', async () => {
  const item = momento(25, 2)
  const game = await mount(item)
  await preve(game, item, 'Pode')
  await game.tap('100 grupos de 7')
  for (let i = 0; i < 2; i++) await game.tap('10 grupos de 7')
  for (let i = 0; i < 2; i++) await game.tap('1 grupo de 7')
  await game.digita(122)
  expect(game.fala()).toBe('122 são os grupos. A pergunta é o resto.')
  await game.digita(6)
  await explica(
    game,
    item,
    'diferente',
    2,
    'Somar os algarismos não dá o resto por 7. Os grupos dão.',
  )
  await game.close()
})""",
'I26 M2': r"""test('I26 M2: prevê “Maior”; dodecágono; 1440 volta; 1800', async () => {
  const item = momento(26, 2)
  const game = await mount(item)
  await preve(game, item, 'Maior')
  for (let c = 3; c <= 11; c++) await game.tap(`Canto ${c}`)
  expect(game.fala()).toBe('Pronto! Conte os triângulos. Qual é a soma dos ângulos?')
  await game.digita(1440)
  expect(game.fala()).toBe('1440 é para 10 lados.')
  await game.digita(1800)
  await explica(game, item, 'certa', 1, 'Cada lado a mais põe um triângulo: 180°, não 1.')
  await game.close()
})""",
'I29 M2': r"""test('I29 M2: prevê “Fica certinho”; 6 caixas de 6; 6 volta; a caixa 7; 7', async () => {
  const item = momento(29, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica certinho')
  for (let k = 1; k <= 6; k++) await game.tap(`Caixa ${k}`)
  await game.digita(6)
  expect(game.fala()).toBe('Sobraram 2 peças fora. Elas também precisam de caixa.')
  await game.tap('Caixa 7')
  expect(game.fala()).toBe('Todas guardadas! Quantas caixas você usou?')
  await game.digita(7)
  await explica(game, item, 'diferente', 2, 'O 8 do 38 não conta caixas: veja as peças fora.')
  await game.close()
})""",
'I30 M2': r"""test('I30 M2: prevê “Menos de 1 kg”; 9000 g; os pesos; 8991 volta; 625', async () => {
  const item = momento(30, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos de 1 kg')
  await game.digita(9000)
  for (let i = 0; i < 6; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 25 gramas:')
  expect(game.fala()).toBe('Chegou em 9000 g! Quantos gramas ainda cabiam?')
  await game.digita(8991)
  expect(game.fala()).toBe('9 está em quilos e 8375 em gramas.')
  await game.digita(625)
  await explica(game, item, 'certa', 0, 'Unidades diferentes: passe 9 kg para gramas.')
  await game.close()
})""",
'I31 M2': r"""test('I31 M2: prevê “Mais”; os pedaços por toque; 15 volta; 105', async () => {
  const item = momento(31, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  // Toque no próximo pedaço (o que já passou muda de nome), a alternativa ao arrasto.
  for (let i = 0; i < 8; i++) await game.tap('Pedaço de 15 minutos')
  expect(game.fala()).toBe('120 minutos: o filme acabou. Quanto passa das 15h? Use o teclado.')
  await game.digita(15)
  expect(game.fala()).toBe('15 é antes das 15h.')
  await game.digita(105)
  await explica(game, item, 'certa', 2, '120 é o filme todo; a pergunta é o que passa das 15h.')
  await game.close()
})""",
'I32 M2': r"""test('I32 M2: prevê “Sim”; a lista toda de 20; 21 volta; 4 × 5', async () => {
  const item = momento(32, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim')
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  expect(game.said.at(-1)).toBe('Agora meça o contorno com o teclado.')
  await game.digita(21)
  expect(game.fala()).toBe('Isso é só a metade. Some os 4 lados: 1 + 20 + 1 + 20.')
  for (const n of [42, 24, 18]) await game.digita(n)
  await game.tap('4 por 5')
  await explica(game, item, 'certa', 1, 'O mais comprido tem o maior contorno: 42.')
  await game.close()
})""",
}
for nome, novos in (('aulas-inventor-nr1-dom.fixture.tsx', NR1), ('aulas-inventor-nr2-dom.fixture.tsx', NR2)):
    p = F / nome
    t = p.read_text(encoding='utf-8')
    for k, v in novos.items():
        t = bloco(t, k, v)
    p.write_text(t, encoding='utf-8', newline='\n')
print('ok')
