"""Vinhetas vetoriais do mapa. Mesma grade 108 × 88, contorno e paleta do caderno."""
from ilustracoes import D, icone

sol, mel, azul, ceu = '#ffce55', '#ff9657', '#629aff', '#b3e7ff'
menta, folha, coral, rosa = '#74e0cb', '#4bbf92', '#ff7977', '#ffafcd'
roxo, creme, branco, tinta = '#b6a4fc', '#fff0bf', '#fff', '#183458'

def p(cor, linha):
    return f'<path fill="{cor}" d="{linha}"/>'

def traco(linha):
    return p('none',linha)

def c(x,y,r,cor):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{cor}"/>'

def caixa(x,y,w,h,r,cor):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{cor}"/>'

def estrela(x,y):
    return f'<g transform="translate({x} {y})">'+p(sol,'M0 -10L3 -3L9 0L3 3L0 10L-3 3L-9 0L-3 -3Z')+'</g>'

def roda(x,y):
    return c(x,y,10,tinta)+c(x,y,4,branco)

def amigo(x,y,roupa):
    return caixa(x-16,y+7,32,21,10,roupa)+c(x,y,12,creme)+traco(f'M{x-5} {y-2}v2m10 -2v2m-7 5q2 2 4 0')

def desenhos():
    # A entrada na grade sempre tem uma silhueta reconhecível, inclusive no celular.
    return {
        'futsal':caixa(7,9,94,69,6,menta)+traco('M54 10V77M8 27H23V61H8M100 27H85V61H100')+c(48,48,30,branco)+p(azul,'M46 34L60 43L55 57H39L34 43ZM20 50L29 59L25 66M55 19L50 26L32 23M77 44L66 38L70 28')+traco('M34 43L25 39M46 34V24M55 57L61 67M39 57L29 59'),
        'volei':c(54,44,37,branco)+p(azul,'M35 12Q64 23 61 67Q57 46 42 44Q43 28 21 28Q25 18 35 12Z')+p(sol,'M91 42Q64 22 55 38L48 22Q70 10 91 42Z')+p(menta,'M18 49Q22 64 46 46L57 56Q37 80 23 64Z')+traco('M61 67L59 80'),
        'natacao':p(ceu,'M5 55Q16 42 27 55T49 55T71 55T101 54V77H5Z')+c(73,37,16,creme)+p(mel,'M58 35Q60 10 81 23L90 34Z')+traco('M12 66Q23 57 34 66T56 66T78 66T97 66M60 36H87')+p(rosa,'M24 49L10 26L35 10L58 43L45 47L32 27L24 31L32 44Z'),
        'patins':p(roxo,'M22 8H51Q51 43 85 42Q98 43 96 60H16L21 43Z')+traco('M20 24H51M47 33L61 28M56 42L69 38M22 55H90')+''.join(c(x,70,9,mel) for x in (25,49,73))+c(94,69,6,coral),
        'bicicleta':c(25,59,20,ceu)+c(84,59,20,ceu)+p(menta,'M25 59L42 27H73L52 59Z')+traco('M52 59L37 17M28 17H46M84 59L69 11H85V18')+c(52,59,5,mel),
        'escalada':p(menta,'M5 80L32 13L55 52L70 7L102 80Z')+p(branco,'M61 35L70 7L82 34L72 26Z')+traco('M67 8L48 43L27 77')+c(49,23,9,mel)+p(coral,'M40 33L53 35L49 56L31 52Z')+traco('M49 38L64 25M41 37L25 30M36 54L23 51L16 61M49 55L57 65L48 75'),
        'corrida':traco('M7 42H20M9 55H28M27 79H96')+c(69,14,10,mel)+p(azul,'M51 24L65 29L53 52L35 45Z')+traco('M55 26L34 22L22 33M58 32L73 45L90 33M43 50L30 68H12M53 51L69 56L80 74'),
        'instrumento':p(mel,'M43 38C24 31 25 53 14 54C-2 66 24 89 40 78C47 66 65 78 65 57Z')+p(creme,'M39 53L83 9L94 20L49 64Z')+c(42,55,11,tinta)+p(sol,'M79 12L91 4L103 17L92 26Z')+traco('M22 61L34 72M68 19L76 27M76 12L86 21'),
        'canto':p(roxo,'M17 69L46 29L66 49L26 80Z')+c(66,29,24,rosa)+traco('M45 16L78 49M63 7L89 32M44 46L52 54M8 30H20M18 13L29 22M83 65L90 74'),
        'audiolivro':p(sol,'M17 26Q38 20 53 34Q70 20 91 26V77Q71 69 53 80Q32 69 17 77Z')+traco('M53 35V79M10 49Q10 6 54 6Q98 6 98 49M31 44L43 47M66 47L79 43')+caixa(4,39,17,29,7,azul)+caixa(87,39,17,29,7,azul),
        'pintura':caixa(9,33,52,48,8,coral)+caixa(6,27,58,14,4,rosa)+p(menta,'M6 31Q11 23 27 27Q55 17 64 30V44H51V57Q42 63 41 51V40H6Z')+p(sol,'M58 54L89 6Q98 2 101 15L71 62Z')+p(azul,'M62 50L77 61Q69 83 42 78Q51 72 52 60Z'),
        'dobradura':p(ceu,'M7 68L29 42L18 8L52 38L87 9L77 54L99 68L48 80Z')+p(azul,'M7 68L35 66L52 38L77 54L48 80Z')+p(sol,'M29 42L34 27L52 39L35 66Z'),
        'programar':caixa(5,9,98,68,9,tinta)+caixa(6,7,96,17,6,ceu)+traco('M17 15H18M28 15H29')+'<path stroke="#74e0cb" stroke-width="7" fill="none" d="M31 38L17 49L31 60M76 38L90 49L76 60M60 33L47 66"/>',
        'tabuleiro':caixa(10,9,87,71,5,creme)+''.join(caixa(11+21*i,10+17*j,20,16,1,roxo) for i in range(4) for j in range(4) if (i+j)%2)+p(mel,'M39 64L48 43L43 36H65L60 43L69 64Z')+c(54,28,12,sol),
        'serie':caixa(8,6,73,53,7,roxo)+caixa(17,16,75,53,7,menta)+caixa(27,26,75,53,7,azul)+p(branco,'M56 39L79 52L56 66Z'),
        'anime':p(creme,'M20 39Q19 72 54 81Q91 76 89 35Z')+p(roxo,'M17 52L8 20L25 26L20 7L43 15L62 5L64 17L96 7L90 25L103 24L88 55L78 32L64 43L65 26L45 42L39 30Z')+c(37,53,7,ceu)+c(71,53,7,ceu)+traco('M48 65Q55 70 61 65'),
        'conto':p(ceu,'M7 78V26L22 7L38 26V46H70V26L86 7L100 26V78Z')+p(coral,'M5 27L22 7L40 27ZM68 27L86 7L102 27Z')+p(mel,'M41 78V64Q54 43 67 64V78Z')+traco('M22 38V46M86 38V46')+estrela(54,21),
        'escrita':caixa(12,7,66,74,6,branco)+traco('M24 24H59M24 38H48M24 52H44M24 66H38')+p(sol,'M45 69L54 50L90 12L102 25L65 63Z')+traco('M54 50L65 63M82 21L93 32'),
        'hq':caixa(7,9,94,71,5,branco)+caixa(16,18,32,53,3,menta)+caixa(58,18,34,53,3,mel)+c(32,60,8,sol)+p(rosa,'M40 26Q60 2 86 26L81 41H54L44 53L45 40Z')+traco('M53 29H55M64 29H66M74 29H76'),
        'moto':c(24,60,19,tinta)+c(24,60,10,ceu)+c(86,60,19,tinta)+c(86,60,10,ceu)+p(coral,'M12 27H36L43 35Q62 20 73 32L57 60H39L34 43Z')+traco('M86 60L64 13H49M24 60H42')+c(79,25,8,sol),
        'caminhao':caixa(6,16,59,48,4,azul)+p(sol,'M65 29H85L101 50V65H65Z')+p(ceu,'M74 36H87L98 50H74Z')+roda(22,67)+roda(47,67)+roda(84,67)+traco('M19 26V51M33 26V51M47 26V51'),
        'metro':p(roxo,'M5 80V48C5 -9 103 -9 103 48V80Z')+caixa(27,20,54,51,10,menta)+caixa(34,28,40,19,4,ceu)+c(40,58,5,sol)+c(68,58,5,sol)+traco('M39 71L30 82M69 71L78 82'),
        'onibus':caixa(6,15,96,53,9,sol)+''.join(caixa(13+i*22,23,16,21,4,ceu) for i in range(4))+roda(26,68)+roda(81,68)+traco('M14 54H95'),
        'viagem':caixa(34,7,40,24,6,menta)+caixa(8,20,92,55,9,mel)+traco('M26 21V74M82 21V74M25 77V81M83 77V81')+estrela(44,52)+c(65,35,8,ceu),
        'geografia':c(51,37,31,ceu)+p(menta,'M22 29L42 23L48 35L71 40L53 62L45 44L30 43Z')+traco('M85 10Q114 70 51 76H27M51 76V82M34 82H72')+estrela(63,23),
        'maquiagem':caixa(8,12,64,62,11,rosa)+''.join(c(x,y,11,cor) for x,y,cor in [(26,30,roxo),(54,30,mel),(26,57,menta),(54,57,coral)])+caixa(82,36,16,45,5,sol)+p(mel,'M81 37Q69 7 90 6Q111 7 99 37Z'),
        'argila':p(mel,'M30 7H77L66 26Q95 38 87 63L76 80H32L21 63Q13 38 42 26Z')+p(rosa,'M21 44H87V59H21Z')+traco('M27 58L38 45L51 59L65 45L78 58M38 20H70'),
        'pipa':p(mel,'M8 34L39 5L78 26L52 69Z')+p(menta,'M8 34L44 30L52 69Z')+p(roxo,'M39 5L78 26L44 30Z')+traco('M52 69Q65 89 80 67L96 48')+p(coral,'M80 45L101 68V47L82 68Z'),
        'oceano':p(menta,'M12 44Q39 3 77 36L99 22V67L77 52Q39 84 12 44Z')+p(azul,'M38 23Q57 3 70 32L53 27ZM50 47L65 57L48 65Z')+c(32,39,4,tinta)+traco('M16 48Q26 54 31 49M74 35Q68 45 75 52')+c(12,23,5,ceu)+c(24,10,3,ceu),
        'planta':p(menta,'M54 53Q15 55 13 18Q51 16 54 53Z')+p(folha,'M54 41Q48 7 93 6Q93 44 54 41Z')+traco('M54 59V41L77 20M54 54L29 32')+p(mel,'M28 54H80L73 81H35Z')+caixa(23,50,62,10,4,sol),
        'inseto':c(54,24,17,tinta)+traco('M47 15L36 6M61 15L72 6M29 36L17 28M27 49H12M29 62L17 70M79 36L91 28M81 49H96M79 62L91 70')+c(54,51,31,coral)+traco('M54 21V80')+''.join(c(x,y,4,tinta) for x,y in [(40,40),(68,40),(34,56),(74,56),(44,67),(64,67)])+c(49,15,2,branco)+c(59,15,2,branco),
        'clima':c(40,33,21,sol)+traco('M40 4V8M12 33H6M19 13L14 8M60 13L65 7')+p(ceu,'M30 62C6 61 13 34 35 39C39 8 76 12 81 38C106 31 111 63 89 62Z')+traco('M39 69L33 80M61 69L55 80M83 69L77 80'),
        'ambiente':c(50,45,37,ceu)+p(menta,'M18 28L36 29L46 38L37 48L22 46L23 58Q10 51 18 28ZM55 12L77 22L68 35L53 31L49 19ZM47 53L67 56L57 76L46 69Z')+p(folha,'M72 67Q65 39 102 39Q103 74 72 67Z')+traco('M63 79L91 50'),
        'trofeu':p(sol,'M32 15H9Q10 49 40 46M76 15H99Q98 49 68 46')+p(mel,'M48 43H60V66H48Z')+p(sol,'M25 8H83Q83 55 54 55Q25 55 25 8Z')+caixa(31,65,46,14,4,azul)+estrela(54,29),
        'quadra':c(54,44,37,mel)+traco('M17 44H91M54 7V81M30 16Q59 43 30 72M78 16Q49 43 78 72'),
        'skate':roda(35,64)+roda(74,64)+p(menta,'M8 33Q18 40 26 40L82 27Q94 23 97 13L103 23Q97 36 85 39L25 53Q13 53 5 42Z')+caixa(30,25,36,9,4,sol)+traco('M13 14H48M6 25H18'),
        'danca':c(50,15,10,mel)+p(rosa,'M38 27L62 27L60 43L78 55Q49 68 23 55L40 43Z')+traco('M38 30L20 21L14 7M62 30L80 21L84 9M45 61L43 82M58 62L72 78L82 70')+estrela(94,43),
        'luta':p(branco,'M40 8H68L99 31L83 50L72 42V79H36V42L25 50L9 31Z')+p(ceu,'M40 8L54 19L68 8L47 44H36L49 27Z')+caixa(32,46,44,10,2,azul)+p(azul,'M52 48L72 69L62 74L52 56L42 72L35 66Z'),
        'trilha':c(80,21,14,sol)+p(menta,'M4 77L39 14L60 47L76 29L104 77Z')+p(branco,'M26 38L39 14L54 38L43 34L38 40Z')+traco('M62 76Q107 61 55 57Q33 53 47 44'),
        'arte':p(creme,'M45 8C4 8 3 69 40 77Q66 84 61 61Q57 48 78 51C111 57 102 5 45 8Z')+c(29,34,7,coral)+c(48,22,7,sol)+c(70,26,7,menta)+c(32,56,7,azul)+p(mel,'M63 71L96 21L101 27L73 77Z')+p(roxo,'M72 68Q78 82 53 82Q63 79 62 70Z'),
        'artesanato':traco('M17 46Q42 5 88 35Q103 60 56 73Q22 73 17 46Z')+''.join(c(x,y,11,cor) for x,y,cor in [(17,44,mel),(28,27,menta),(48,19,roxo),(69,22,sol),(86,34,rosa),(88,55,menta),(72,69,mel),(50,72,roxo),(29,62,sol)])+traco('M49 18Q30 4 24 10M49 18Q58 2 79 8'),
        'foto':caixa(9,21,90,55,10,azul)+caixa(31,12,39,12,4,mel)+c(54,48,23,branco)+c(54,48,15,menta)+c(49,43,4,branco)+caixa(79,28,11,8,2,sol),
        'palco':p(coral,'M8 7H100V82L81 74L85 44H23L27 74L8 82Z')+p(roxo,'M26 23Q53 31 82 23L79 52Q55 88 29 52Z')+traco('M37 39Q42 34 46 39M62 39Q67 34 72 39')+p(branco,'M40 49Q54 54 68 49Q55 72 40 49Z'),
        'moda':p(rosa,'M37 8Q54 27 71 8L99 24L88 44L76 38V79H32V38L19 44L9 24Z')+estrela(54,42)+traco('M33 71H74M13 19L25 39M94 21L83 40'),
        'modelar':p(roxo,'M12 28L54 6L96 28V63L54 83L12 63Z')+p(ceu,'M12 28L54 6L96 28L54 49Z')+p(azul,'M12 28L54 49V83L12 63Z')+estrela(77,52),
        'cartas':p(azul,'M10 23L52 8L72 62L30 77Z')+caixa(45,16,48,63,6,branco)+p(coral,'M69 61L54 44C48 33 65 28 69 38C77 28 89 34 84 44Z'),
        'logica':caixa(20,10,68,68,12,roxo)+traco('M42 11V77M65 11V77M21 33H87M21 56H87')+c(31,22,6,branco)+c(54,44,6,sol)+traco('M71 17L82 27M82 17L71 27M26 62L37 72M37 62L26 72'),
        'edicao':caixa(7,14,94,60,8,ceu)+caixa(14,23,35,23,4,roxo)+caixa(55,23,38,23,4,menta)+traco('M18 59H90M63 10V78')+c(64,59,7,sol),
        'tecnica':p(menta,'M45 6H63L66 16L80 14L93 27L83 39L91 53L80 68L66 65L62 81H45L42 68L28 70L14 56L23 45L14 32L28 17L41 20Z')+c(54,44,19,sol)+c(54,44,9,branco),
        'manga':p(branco,'M13 5H94V69H13Z')+p(roxo,'M13 5H94V69H13Z')+p(branco,'M9 72L25 43L14 33L36 30L40 10L56 29L79 11L78 34L102 37L87 52L98 72L67 65L56 84L41 66Z')+p(mel,'M53 33H63L60 51H54Z')+c(57,59,3,mel),
        'humor':c(54,44,38,sol)+traco('M31 35Q38 23 44 35M65 35Q72 23 79 35')+p(branco,'M32 46Q54 50 76 46Q54 86 32 46Z')+traco('M28 42H35M73 42H80'),
        'criador':caixa(7,12,92,56,9,roxo)+p(branco,'M40 24L63 39L40 54Z')+p(coral,'M82 81L65 63C58 49 76 43 82 55C88 43 105 49 99 63Z'),
        'som':caixa(38,6,32,49,16,menta)+traco('M27 35Q27 65 54 65Q81 65 81 35M54 65V80M35 80H73M39 23H48M39 32H48M61 23H69M61 32H69')+estrela(15,20)+estrela(93,55),
        'trem':caixa(22,5,64,65,13,coral)+caixa(28,17,52,26,6,ceu)+c(37,56,6,sol)+c(71,56,6,sol)+traco('M54 18V43M38 70L27 82M70 70L81 82M32 77H76'),
        'carro':p(sol,'M7 45L29 38L41 18H72L88 38L102 44V63H7Z')+p(ceu,'M29 38L41 18H72L88 38Z')+traco('M56 18V38M89 49H99')+roda(28,63)+roda(81,63),
        'espaco':c(53,43,30,roxo)+p(sol,'M25 45Q-6 66 46 49L79 34Q100 23 77 28L73 22Q122 5 94 33Q77 48 28 64Q-17 74 25 39Z')+estrela(14,17)+estrela(92,67),
        'ciencia':p(ceu,'M42 11H66V35L91 71Q94 80 81 80H27Q14 80 17 71L42 35Z')+caixa(36,6,36,10,4,branco)+p(menta,'M31 51Q45 45 56 52Q67 58 77 51L91 71Q94 80 81 80H27Q14 80 17 71Z')+c(46,62,4,branco)+c(61,69,3,branco)+c(84,23,7,sol),
        'historia':p(creme,'M10 29L54 6L98 29Z')+caixa(13,30,82,8,2,sol)+''.join(caixa(x,38,12,32,1,branco) for x in (19,48,77))+caixa(12,69,84,10,2,mel)+c(54,21,4,branco),
        'cozinha':p(ceu,'M7 40H101Q96 73 54 78Q12 73 7 40Z')+p(menta,'M11 52H97Q84 83 54 79Q24 83 11 52Z')+p(mel,'M59 40L79 9Q90 2 94 13L72 40Z')+p(branco,'M12 39Q16 23 30 29Q44 12 60 39Z')+c(45,19,7,coral),
        'lar':p(creme,'M20 34L54 12L88 34V77H20Z')+p(coral,'M6 36L54 5L102 36L94 45L54 18L14 45Z')+caixa(30,45,16,16,2,ceu)+caixa(55,43,22,34,3,menta)+traco('M61 58H63'),
        'amizade':amigo(26,42,roxo)+amigo(82,42,sol)+amigo(54,50,menta)+p(coral,'M54 33L39 18Q34 2 54 12Q74 2 69 18Z'),
        'profissao':caixa(35,8,38,22,6,branco)+caixa(10,22,88,55,7,mel)+caixa(10,22,88,25,6,sol)+caixa(44,40,20,15,3,menta),
        'idiomas':p(ceu,'M7 11H66V45H28L16 57V45H7Z')+p(sol,'M49 36H100V70H90V82L75 70H49Z')+traco('M21 37L29 19L37 37M25 30H33M61 48H87M61 57H76'),
        'noticia':caixa(12,12,82,63,5,branco)+caixa(22,34,25,23,3,menta)+traco('M24 24H82M56 35H82M56 45H82M56 55H82M24 65H82'),
        'colecao':caixa(13,16,82,58,7,roxo)+caixa(20,24,29,42,4,creme)+caixa(59,24,29,42,4,ceu)+estrela(34,44)+c(73,44,9,mel)+traco('M54 18V74'),
        'pecas':caixa(10,51,43,27,3,azul)+caixa(54,51,43,27,3,sol)+caixa(31,23,46,28,3,coral)+caixa(38,15,10,8,2,coral)+caixa(59,15,10,8,2,coral)+caixa(16,43,10,8,2,azul)+caixa(81,43,10,8,2,sol),
        'boneca':c(30,22,12,mel)+c(78,22,12,mel)+c(54,38,29,sol)+c(43,36,3,tinta)+c(65,36,3,tinta)+c(54,49,12,creme)+traco('M49 45H59L54 50Z')+p(rosa,'M55 69L36 61V81L55 71L72 81V61Z'),
        'fantasia':p(roxo,'M14 62L31 49L47 6L61 26L79 49L98 62L88 75H20Z')+p(sol,'M31 49Q54 56 79 49L87 55Q54 68 22 55Z')+estrela(53,37)+estrela(85,14),
        'carrinho':caixa(10,33,62,33,7,azul)+p(mel,'M72 45V22H86L101 45V66H72Z')+p(ceu,'M78 29H89L97 43H78Z')+roda(30,66)+roda(80,66)+traco('M12 22H48M28 12H61'),
        'tesouro':caixa(13,15,82,58,13,mel)+caixa(13,39,82,10,2,sol)+caixa(44,32,20,24,4,creme)+traco('M54 41V48M27 17V38M81 17V38M27 51V72M81 51V72')+estrela(92,16),
        'puzzle':p(menta,'M15 44V13H45C40 35 68 35 63 13H93V44H74C79 25 56 25 61 44H15Z')+p(roxo,'M15 44H47C43 61 66 61 62 44H93V76H15Z')+traco('M48 44H61'),
        'magica':p(roxo,'M18 71L76 15L87 26L30 82Z')+p(ceu,'M65 26L76 15L87 26L76 37Z')+estrela(37,25)+estrela(85,58)+estrela(55,10),
    }

def recursos():
    galeria={**D,**desenhos()}
    # IDs gravados no player. Reagrupar o cartaz nunca deve deslocar as escolhas.
    chaves="""gato dino trofeu musica jogar quadrinhos janelas coracao busca oceano planta inseto clima ambiente bola quadra skate danca luta trilha arte artesanato foto palco moda modelar blocos robo cartas logica edicao tecnica filme manga livro humor criador som trem carro espaco ciencia mapa historia cozinha lar amizade profissao idiomas noticia colecao pecas boneca fantasia carrinho tesouro puzzle magica futsal volei natacao patins bicicleta escalada corrida instrumento canto audiolivro pintura dobradura programar tabuleiro serie anime conto escrita hq moto caminhao metro onibus viagem geografia maquiagem argila pipa""".split()
    # A ordem numérica também é a do progresso da edição anterior.
    usos = ['Assistir','Jogar','Criar','Comunicar','Pesquisar']
    grupos, linhas = [], {}
    from pathlib import Path
    for linha in Path(__file__).with_name('interesses.txt').read_text(encoding='utf8').splitlines():
        if linha.startswith('# '):
            grupos.append(linha[2:])
        elif linha.startswith('@'):
            k,nome,termos,observar,lembranca = linha[1:].replace('~','').split('|')
            assert k not in linhas and k in galeria,k
            assert k in chaves,k
            linhas[k] = [nome,k,-1 if k=='coracao' else len(grupos)-1,termos,observar,None,[None]*5,lembranca]
        elif linha:
            # O último campo diz o que a tela permite. A atividade de hoje ainda não mostra; ver ideias.ts.
            uso,fala,acao,habilidade,sinal,permite = linha.replace('~','').split('|')
            j = usos.index(uso.lstrip('*'))
            assert all([fala,acao,habilidade,sinal,permite]) and linhas[k][6][j] is None,k
            linhas[k][6][j] = [fala,acao,habilidade,sinal]
            if uso.startswith('*'):
                assert linhas[k][5] is None,k
                linhas[k][5] = j
    assert all(t[5] is not None and all(t[6]) for t in linhas.values())
    linhas['busca']=['Ainda vou descobrir','busca',-1,'','',0,[],'']
    assert len(grupos)==12 and len(chaves)==len(linhas)==86
    assert all(sum(t[2]==i for t in linhas.values())==7 for i in range(len(grupos)))
    return grupos,[linhas[k] for k in chaves],{k:icone(k,galeria) for k in chaves}
