import type { ReactNode } from 'react'
import type { Valores } from './formas'

/**
 * Os desenhos da prova intermediária do Realizador e da questão aberta, numa área de 520 × 300:
 * os do protótipo aprovado (`gen-real/questoes.py` e `discursiva.py`), portados para JSX. São
 * fixos (a questão não tem parâmetros) e nenhum mostra a resposta. Gerado por
 * `gen-real/portar_realizador.py`; mude a fonte e gere de novo.
 */

function Desenho01(): ReactNode {
  return (
    <>
      <rect
        x="40"
        y="50"
        width="190"
        height="140"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="135"
        y="105"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#0f1a33"
      >
        1 kg
      </text>
      <text
        x="135"
        y="155"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#1b5cf3"
      >
        R$ 6,50
      </text>
      <rect
        x="290"
        y="30"
        width="190"
        height="180"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="385"
        y="105"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="38"
        fill="#0f1a33"
      >
        5 kg
      </text>
      <text
        x="385"
        y="160"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#1b5cf3"
      >
        R$ 29,00
      </text>
      <rect
        x="100"
        y="235"
        width="320"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="260.0"
        y="269"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        por quilo: quanto a menos?
      </text>
    </>
  )
}

function Desenho02(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="50"
        width="190"
        height="140"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="125"
        y="92"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        6 pessoas
      </text>
      <text
        x="125"
        y="140"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#1b5cf3"
      >
        450 g
      </text>
      <text
        x="125"
        y="170"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        de farinha
      </text>
      <path d="M235 120 L290 120" stroke="#46536e" strokeWidth="4" strokeLinecap="round"></path>
      <path
        d="M279 125 L290 120 L279 115"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
      <rect
        x="305"
        y="50"
        width="190"
        height="140"
        rx="16"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="400"
        y="92"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        10 pessoas
      </text>
      <text
        x="400"
        y="140"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#1b5cf3"
      >
        ? g
      </text>
      <text
        x="400"
        y="170"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        de farinha
      </text>
      <text
        x="260"
        y="250"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        a mesma receita
      </text>
    </>
  )
}

function Desenho03(): ReactNode {
  return (
    <>
      <rect
        x="20"
        y="100"
        width="120"
        height="80"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="80"
        y="150"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        R$ 250
      </text>
      <path d="M148 140 L192 140" stroke="#46536e" strokeWidth="4" strokeLinecap="round"></path>
      <path
        d="M181 145 L192 140 L181 135"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
      <text
        x="170"
        y="88"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#6d3bf5"
      >
        +20%
      </text>
      <rect
        x="200"
        y="100"
        width="120"
        height="80"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="260"
        y="152"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#46536e"
      >
        ?
      </text>
      <path d="M328 140 L372 140" stroke="#46536e" strokeWidth="4" strokeLinecap="round"></path>
      <path
        d="M361 145 L372 140 L361 135"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
      <text
        x="350"
        y="88"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#6d3bf5"
      >
        −20%
      </text>
      <rect
        x="380"
        y="100"
        width="120"
        height="80"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="440"
        y="152"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#1b5cf3"
      >
        ?
      </text>
      <text
        x="80"
        y="210"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        antes
      </text>
      <text
        x="260"
        y="210"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        depois do aumento
      </text>
      <text
        x="440"
        y="210"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        depois do desconto
      </text>
      <text
        x="260"
        y="262"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        o desconto é sobre o novo preço
      </text>
    </>
  )
}

function Desenho04(): ReactNode {
  return (
    <>
      <text
        x="260"
        y="45"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        os 7 aluguéis mensais, em reais
      </text>
      <rect
        x="20"
        y="70"
        width="62"
        height="70"
        rx="10"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="51"
        y="112"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        1.200
      </text>
      <rect
        x="90"
        y="70"
        width="62"
        height="70"
        rx="10"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="121"
        y="112"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        900
      </text>
      <rect
        x="160"
        y="70"
        width="62"
        height="70"
        rx="10"
        fill="#e9defd"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="191"
        y="112"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        4.670
      </text>
      <rect
        x="230"
        y="70"
        width="62"
        height="70"
        rx="10"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="261"
        y="112"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        980
      </text>
      <rect
        x="300"
        y="70"
        width="62"
        height="70"
        rx="10"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="331"
        y="112"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        1.100
      </text>
      <rect
        x="370"
        y="70"
        width="62"
        height="70"
        rx="10"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="401"
        y="112"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        950
      </text>
      <rect
        x="440"
        y="70"
        width="62"
        height="70"
        rx="10"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="471"
        y="112"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        1.050
      </text>
      <rect
        x="150"
        y="200"
        width="220"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="260.0"
        y="234"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        mediana: ?
      </text>
    </>
  )
}

function Desenho05(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="30"
        width="220"
        height="80"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="140"
        y="78"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        chuveiro: 5.000 W
      </text>
      <rect
        x="270"
        y="30"
        width="220"
        height="80"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="380"
        y="78"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        30 min por dia
      </text>
      <rect
        x="30"
        y="125"
        width="220"
        height="80"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="140"
        y="173"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        durante 30 dias
      </text>
      <rect
        x="270"
        y="125"
        width="220"
        height="80"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="380"
        y="173"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        R$ 0,80 por kWh
      </text>
      <rect
        x="130"
        y="232"
        width="260"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="260.0"
        y="266"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        na conta: R$ ?
      </text>
    </>
  )
}

function Desenho06(): ReactNode {
  return (
    <>
      <rect
        x="40"
        y="40"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="80"
        y="40"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="120"
        y="40"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="160"
        y="40"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="200"
        y="40"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="40"
        y="80"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="80"
        y="80"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="120"
        y="80"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="160"
        y="80"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="200"
        y="80"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="40"
        y="120"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="80"
        y="120"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="120"
        y="120"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="160"
        y="120"
        width="34"
        height="34"
        rx="6"
        fill="#fde3ef"
        stroke="#f368a6"
        strokeWidth="3"
      ></rect>
      <path d="M169 129 L185 145" stroke="#f368a6" strokeWidth="3" strokeLinecap="round"></path>
      <path d="M185 129 L169 145" stroke="#f368a6" strokeWidth="3" strokeLinecap="round"></path>
      <rect
        x="200"
        y="120"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="40"
        y="160"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="80"
        y="160"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="120"
        y="160"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="160"
        y="160"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="200"
        y="160"
        width="34"
        height="34"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="138"
        y="228"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#f368a6"
      >
        1 de cada 20
      </text>
      <text
        x="138"
        y="254"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        sai com defeito
      </text>
      <text
        x="390"
        y="95"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        lote:
      </text>
      <text
        x="390"
        y="132"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="28"
        fill="#0f1a33"
      >
        400 peças
      </text>
      <rect
        x="300"
        y="180"
        width="190"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="395.0"
        y="214"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        defeito: ?
      </text>
    </>
  )
}

function Desenho07(): ReactNode {
  return (
    <>
      <rect
        x="70"
        y="50"
        width="240"
        height="180"
        rx="4"
        fill="#fff7e6"
        stroke="#0f1a33"
        strokeWidth="4"
      ></rect>
      <text
        x="190"
        y="148"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        quarto
      </text>
      <text
        x="190"
        y="262"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        8 cm
      </text>
      <text
        x="60"
        y="148"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        6 cm
      </text>
      <text
        x="425"
        y="80"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        escala
      </text>
      <text
        x="425"
        y="114"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#0f1a33"
      >
        1:50
      </text>
      <rect
        x="340"
        y="170"
        width="170"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="425.0"
        y="204"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        área real: ?
      </text>
    </>
  )
}

function Desenho08(): ReactNode {
  return (
    <>
      <path d="M100 240 L100 40" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <path d="M100 240 L320 240" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <path d="M94 240 L100 240" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <text
        x="90"
        y="246"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        970
      </text>
      <path d="M94 180 L100 180" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <text
        x="90"
        y="186"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        980
      </text>
      <path d="M94 120 L100 120" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <text
        x="90"
        y="126"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        990
      </text>
      <path d="M94 60 L100 60" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <text
        x="90"
        y="66"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        1.000
      </text>
      <rect
        x="140"
        y="180"
        width="70"
        height="60"
        rx="4"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="175"
        y="264"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        mês 1
      </text>
      <rect
        x="240"
        y="60"
        width="70"
        height="180"
        rx="4"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="275"
        y="264"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        mês 2
      </text>
      <text
        x="430"
        y="100"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        o eixo começa
      </text>
      <text
        x="430"
        y="124"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        em 970
      </text>
      <rect
        x="350"
        y="170"
        width="160"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="430.0"
        y="204"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        cresceu: ?
      </text>
    </>
  )
}

function Desenho09(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="40"
        width="210"
        height="130"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="135"
        y="85"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        à vista
      </text>
      <text
        x="135"
        y="135"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#0f1a33"
      >
        R$ 1.200
      </text>
      <rect
        x="280"
        y="40"
        width="210"
        height="130"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="385"
        y="85"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        parcelado
      </text>
      <text
        x="385"
        y="135"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#0f1a33"
      >
        12 × R$ 125
      </text>
      <rect
        x="60"
        y="215"
        width="400"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="260.0"
        y="249"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        a mais, em % do preço à vista: ?
      </text>
    </>
  )
}

function Desenho10(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="30"
        width="220"
        height="80"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="140"
        y="66"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        2 mg por kg
      </text>
      <text
        x="140"
        y="94"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        em cada dose
      </text>
      <rect
        x="30"
        y="125"
        width="220"
        height="80"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="140"
        y="175"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        pessoa: 60 kg
      </text>
      <rect
        x="355"
        y="30"
        width="50"
        height="30"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <rect
        x="320"
        y="60"
        width="120"
        height="150"
        rx="18"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="380"
        y="130"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        200 mg
      </text>
      <text
        x="380"
        y="160"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        em 5 mL
      </text>
      <rect
        x="150"
        y="235"
        width="220"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="260.0"
        y="269"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        dose: ? mL
      </text>
    </>
  )
}

function Desenho11(): ReactNode {
  return (
    <>
      <rect
        x="40"
        y="50"
        width="240"
        height="135"
        rx="2"
        fill="#f3efe6"
        stroke="#0f1a33"
        strokeWidth="4"
      ></rect>
      <path d="M70 50 L70 185" stroke="#c9b8a3" strokeWidth="1" strokeLinecap="round"></path>
      <path d="M100 50 L100 185" stroke="#c9b8a3" strokeWidth="1" strokeLinecap="round"></path>
      <path d="M130 50 L130 185" stroke="#c9b8a3" strokeWidth="1" strokeLinecap="round"></path>
      <path d="M160 50 L160 185" stroke="#c9b8a3" strokeWidth="1" strokeLinecap="round"></path>
      <path d="M190 50 L190 185" stroke="#c9b8a3" strokeWidth="1" strokeLinecap="round"></path>
      <path d="M220 50 L220 185" stroke="#c9b8a3" strokeWidth="1" strokeLinecap="round"></path>
      <path d="M250 50 L250 185" stroke="#c9b8a3" strokeWidth="1" strokeLinecap="round"></path>
      <path d="M40 80 L280 80" stroke="#c9b8a3" strokeWidth="1" strokeLinecap="round"></path>
      <path d="M40 110 L280 110" stroke="#c9b8a3" strokeWidth="1" strokeLinecap="round"></path>
      <path d="M40 140 L280 140" stroke="#c9b8a3" strokeWidth="1" strokeLinecap="round"></path>
      <path d="M40 170 L280 170" stroke="#c9b8a3" strokeWidth="1" strokeLinecap="round"></path>
      <rect
        x="40"
        y="50"
        width="240"
        height="135"
        rx="2"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="4"
      ></rect>
      <text
        x="160"
        y="215"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        8 m
      </text>
      <text
        x="292"
        y="124"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        4,5 m
      </text>
      <rect
        x="365"
        y="30"
        width="130"
        height="75"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="430"
        y="60"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        caixa
      </text>
      <text
        x="430"
        y="92"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        2 m²
      </text>
      <text
        x="430"
        y="135"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="17"
        fill="#6d3bf5"
      >
        +10%: recortes
      </text>
      <text
        x="430"
        y="156"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="17"
        fill="#6d3bf5"
      >
        e quebras
      </text>
      <rect
        x="345"
        y="185"
        width="170"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="430.0"
        y="219"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        caixas: ?
      </text>
    </>
  )
}

function Desenho12(): ReactNode {
  return (
    <>
      <rect
        x="20"
        y="30"
        width="230"
        height="150"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="135"
        y="70"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        Locadora A
      </text>
      <text
        x="135"
        y="112"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        R$ 150 por dia
      </text>
      <text
        x="135"
        y="146"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        km livre
      </text>
      <rect
        x="270"
        y="30"
        width="230"
        height="150"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="385"
        y="70"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#6d3bf5"
      >
        Locadora B
      </text>
      <text
        x="385"
        y="112"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        R$ 90 por dia
      </text>
      <text
        x="385"
        y="146"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        + R$ 0,75 por km
      </text>
      <rect
        x="80"
        y="215"
        width="360"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="260.0"
        y="249"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        A mais barata acima de: ? km
      </text>
    </>
  )
}

function Desenho13(): ReactNode {
  return (
    <>
      <text
        x="20"
        y="66"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        ônibus
      </text>
      <text
        x="20"
        y="166"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        trem
      </text>
      <path d="M110 80 L470 80" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <circle cx="110" cy="80" r="7" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="2"></circle>
      <text
        x="110"
        y="106"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        6h10
      </text>
      <circle cx="185" cy="80" r="7" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="2"></circle>
      <text
        x="185"
        y="106"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        6h35
      </text>
      <circle cx="260" cy="80" r="7" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="2"></circle>
      <text
        x="260"
        y="106"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        7h00
      </text>
      <circle cx="335" cy="80" r="7" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="2"></circle>
      <text
        x="335"
        y="106"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        7h25
      </text>
      <circle cx="410" cy="80" r="7" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="2"></circle>
      <text
        x="410"
        y="106"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        7h50
      </text>
      <text
        x="495"
        y="88"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#46536e"
      >
        …
      </text>
      <path d="M110 180 L470 180" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <circle cx="110" cy="180" r="7" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2"></circle>
      <text
        x="110"
        y="206"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        6h10
      </text>
      <circle cx="230" cy="180" r="7" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2"></circle>
      <text
        x="230"
        y="206"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        6h50
      </text>
      <circle cx="350" cy="180" r="7" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2"></circle>
      <text
        x="350"
        y="206"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        7h30
      </text>
      <circle cx="470" cy="180" r="7" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2"></circle>
      <text
        x="470"
        y="206"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        8h10
      </text>
      <text
        x="495"
        y="188"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#46536e"
      >
        …
      </text>
      <text
        x="380"
        y="40"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#1b5cf3"
      >
        a cada 25 min
      </text>
      <text
        x="380"
        y="140"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#6d3bf5"
      >
        a cada 40 min
      </text>
      <rect
        x="130"
        y="232"
        width="260"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="260.0"
        y="266"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        juntos de novo: ?
      </text>
    </>
  )
}

function Desenho14(): ReactNode {
  return (
    <>
      <rect
        x="20"
        y="25"
        width="210"
        height="190"
        rx="20"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="125"
        y="52"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#46536e"
      >
        página de academia
      </text>
      <rect
        x="35"
        y="66"
        width="180"
        height="64"
        rx="14"
        fill="#e3ecfd"
        stroke="#1b5cf3"
        strokeWidth="2"
      ></rect>
      <text
        x="125"
        y="94"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="17"
        fill="#0f1a33"
      >
        Você faz exercício
      </text>
      <text
        x="125"
        y="118"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="17"
        fill="#0f1a33"
      >
        toda semana?
      </text>
      <text
        x="125"
        y="162"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="17"
        fill="#0f1a33"
      >
        200 responderam
      </text>
      <text
        x="125"
        y="192"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#1b5cf3"
      >
        160 disseram sim
      </text>
      <path d="M238 120 L284 120" stroke="#46536e" strokeWidth="4" strokeLinecap="round"></path>
      <path
        d="M273 125 L284 120 L273 115"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
      <rect
        x="290"
        y="25"
        width="210"
        height="190"
        rx="6"
        fill="#fbfaf6"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="395"
        y="52"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#46536e"
      >
        reportagem
      </text>
      <text
        x="395"
        y="92"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#0f1a33"
      >
        “80% dos
      </text>
      <text
        x="395"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        brasileiros fazem
      </text>
      <text
        x="395"
        y="144"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        exercício toda
      </text>
      <text
        x="395"
        y="168"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        semana”
      </text>
      <path d="M310 188 L480 188" stroke="#c9cfdb" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M310 202 L440 202" stroke="#c9cfdb" strokeWidth="4" strokeLinecap="round"></path>
      <rect
        x="130"
        y="235"
        width="260"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="260.0"
        y="269"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        o que está errado?
      </text>
    </>
  )
}

function Desenho15(): ReactNode {
  return (
    <>
      <polygon
        points="60,110 110,70 310,70 260,110"
        fill="#e3ecfd"
        stroke="#0f1a33"
        strokeWidth="3"
        strokeLinejoin="round"
      ></polygon>
      <polygon
        points="260,110 310,70 310,190 260,230"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
        strokeLinejoin="round"
      ></polygon>
      <rect
        x="60"
        y="110"
        width="200"
        height="120"
        rx="0"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="160.0"
        y="260"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        1,2 m
      </text>
      <text
        x="52"
        y="176.0"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        0,8 m
      </text>
      <text
        x="297.0"
        y="236.0"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        1 m
      </text>
      <text
        x="425"
        y="90"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        uma pessoa:
      </text>
      <text
        x="425"
        y="116"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        160 L por dia
      </text>
      <rect
        x="345"
        y="150"
        width="160"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="425.0"
        y="184"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        dura: ? dias
      </text>
    </>
  )
}

function Desenho16(): ReactNode {
  return (
    <>
      <path d="M40 250 L340 250" stroke="#0f1a33" strokeWidth="4" strokeLinecap="round"></path>
      <rect
        x="300"
        y="30"
        width="24"
        height="220"
        rx="0"
        fill="#e3e8f0"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <path d="M244.0 250 L300 58.0" stroke="#9a6b3c" strokeWidth="7" strokeLinecap="round"></path>
      <path
        d="M245.2 209.6 L265.2 213.6"
        stroke="#9a6b3c"
        strokeWidth="3"
        strokeLinecap="round"
      ></path>
      <path
        d="M256.4 171.2 L276.4 175.2"
        stroke="#9a6b3c"
        strokeWidth="3"
        strokeLinecap="round"
      ></path>
      <path
        d="M267.6 132.8 L287.6 136.8"
        stroke="#9a6b3c"
        strokeWidth="3"
        strokeLinecap="round"
      ></path>
      <path
        d="M278.8 94.39999999999998 L298.8 98.39999999999998"
        stroke="#9a6b3c"
        strokeWidth="3"
        strokeLinecap="round"
      ></path>
      <text
        x="250"
        y="150"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        5 m
      </text>
      <text
        x="272.0"
        y="278"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        1,4 m
      </text>
      <path
        d="M340 250 L340 58.0"
        stroke="#1b5cf3"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="8 6"
      ></path>
      <text
        x="352"
        y="164.0"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#1b5cf3"
      >
        ?
      </text>
      <rect
        x="385"
        y="120"
        width="125"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="447.5"
        y="154"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        altura: ?
      </text>
    </>
  )
}

function Desenho17(): ReactNode {
  return (
    <>
      <path
        d="M40 50.0 L500 50.0"
        stroke="#f368a6"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="10 8"
      ></path>
      <text
        x="500"
        y="40.0"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#f368a6"
      >
        o dobro: R$ 4.000
      </text>
      <rect
        x="50"
        y="150.0"
        width="60"
        height="100.0"
        rx="6"
        fill="#fde3ef"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="80"
        y="142.0"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#0f1a33"
      >
        2.000
      </text>
      <text
        x="80"
        y="272"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        hoje
      </text>
      <rect
        x="135"
        y="143.0"
        width="60"
        height="107.0"
        rx="6"
        fill="#fde3ef"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="165"
        y="135.0"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#0f1a33"
      >
        2.140
      </text>
      <text
        x="165"
        y="272"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        1º mês
      </text>
      <rect
        x="220"
        y="135.5"
        width="60"
        height="114.5"
        rx="6"
        fill="#fde3ef"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="250"
        y="127.5"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#0f1a33"
      >
        2.290
      </text>
      <text
        x="250"
        y="272"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="14"
        fill="#46536e"
      >
        2º mês
      </text>
      <text
        x="305"
        y="205"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="36"
        fill="#46536e"
      >
        …
      </text>
      <text
        x="430"
        y="110"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        7% ao mês
      </text>
      <text
        x="430"
        y="132"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        sobre o total
      </text>
      <rect
        x="350"
        y="160"
        width="160"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="430.0"
        y="194"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        em que mês?
      </text>
    </>
  )
}

function Desenho18(): ReactNode {
  return (
    <>
      <rect
        x="40"
        y="40"
        width="440"
        height="30"
        rx="4"
        fill="#c9b8a3"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="260"
        y="62"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        muro
      </text>
      <path
        d="M140 70 L140 220 L380 220 L380 70"
        fill="#e6f4ea"
        stroke="#2fbf71"
        strokeWidth="5"
        strokeDasharray="14 8"
      ></path>
      <text
        x="118"
        y="150"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        x
      </text>
      <text
        x="402"
        y="150"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        x
      </text>
      <text
        x="260"
        y="255"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        32 m de tela nos três lados
      </text>
      <text
        x="260"
        y="150"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        maior área: ?
      </text>
    </>
  )
}

function Desenho19(): ReactNode {
  return (
    <>
      <rect
        x="20"
        y="30"
        width="230"
        height="140"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="135"
        y="66"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        Plano A
      </text>
      <text
        x="135"
        y="104"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        +70 clientes
      </text>
      <text
        x="135"
        y="134"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        por mês
      </text>
      <rect
        x="270"
        y="30"
        width="230"
        height="140"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="385"
        y="66"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#6d3bf5"
      >
        Plano B
      </text>
      <text
        x="385"
        y="104"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        +20% ao mês
      </text>
      <text
        x="385"
        y="134"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        sobre o total
      </text>
      <text
        x="260"
        y="210"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        hoje: 200 clientes
      </text>
      <text
        x="260"
        y="250"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        o B passa o A no mês: ?
      </text>
    </>
  )
}

function Desenho20(): ReactNode {
  return (
    <>
      <rect
        x="15"
        y="120"
        width="100"
        height="56"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="65"
        y="155"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        lote
      </text>
      <path d="M118 138 L155 70" stroke="#46536e" strokeWidth="4" strokeLinecap="round"></path>
      <path
        d="M154 82 L155 70 L145 77"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
      <path d="M118 160 L155 228" stroke="#46536e" strokeWidth="4" strokeLinecap="round"></path>
      <path
        d="M145 221 L155 228 L154 216"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
      <rect
        x="160"
        y="35"
        width="140"
        height="56"
        rx="12"
        fill="#fde3ef"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="230"
        y="70"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        2% defeito
      </text>
      <rect
        x="160"
        y="205"
        width="140"
        height="56"
        rx="12"
        fill="#e6f4ea"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="230"
        y="240"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        98% boas
      </text>
      <path d="M304 63 L340 63" stroke="#46536e" strokeWidth="4" strokeLinecap="round"></path>
      <path
        d="M329 68 L340 63 L329 58"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
      <path d="M304 233 L340 233" stroke="#46536e" strokeWidth="4" strokeLinecap="round"></path>
      <path
        d="M329 238 L340 233 L329 228"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
      <rect
        x="345"
        y="35"
        width="160"
        height="56"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="425"
        y="60"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        apontadas:
      </text>
      <text
        x="425"
        y="82"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        90%
      </text>
      <rect
        x="345"
        y="205"
        width="160"
        height="56"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="425"
        y="230"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        apontadas
      </text>
      <text
        x="425"
        y="252"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#0f1a33"
      >
        por engano: 5%
      </text>
      <rect
        x="255"
        y="123"
        width="255"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="382.5"
        y="157"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        apontada: defeito?
      </text>
    </>
  )
}

function Desenho21(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="24"
        width="220"
        height="150"
        rx="16"
        fill="#fff"
        stroke="#0F1A33"
        strokeWidth="3"
      ></rect>
      <text
        x="140"
        y="60"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        Plano A
      </text>
      <text
        x="140"
        y="100"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0F1A33"
      >
        R$ 30 por mês
      </text>
      <text
        x="140"
        y="132"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0F1A33"
      >
        + R$ 4 por GB
      </text>
      <text
        x="140"
        y="158"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#46536E"
      >
        internet do celular
      </text>
      <rect
        x="270"
        y="24"
        width="220"
        height="150"
        rx="16"
        fill="#fff"
        stroke="#0F1A33"
        strokeWidth="3"
      ></rect>
      <text
        x="380"
        y="60"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#6d3bf5"
      >
        Plano B
      </text>
      <text
        x="380"
        y="100"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0F1A33"
      >
        R$ 54 por mês
      </text>
      <text
        x="380"
        y="132"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0F1A33"
      >
        + R$ 1 por GB
      </text>
      <text
        x="380"
        y="158"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#46536E"
      >
        internet do celular
      </text>
      <rect
        x="150"
        y="196"
        width="220"
        height="44"
        rx="12"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="3"
        strokeDasharray="9 7"
      ></rect>
      <text
        x="260"
        y="225"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        uso no mês: ? GB
      </text>
    </>
  )
}

export const DESENHOS_REALIZADOR_INTERMEDIARIA: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'ri-01-preco-por-quilo': Desenho01,
  'ri-02-receita-na-proporcao': Desenho02,
  'ri-03-a-base-da': Desenho03,
  'ri-04-media-e-mediana': Desenho04,
  'ri-05-unidades-na-conta': Desenho05,
  'ri-06-chance-e-o': Desenho06,
  'ri-07-escala-e-area': Desenho07,
  'ri-08-grafico-com-eixo': Desenho08,
  'ri-09-custo-total-do': Desenho09,
  'ri-10-dose-por-peso': Desenho10,
  'ri-11-area-e-material': Desenho11,
  'ri-12-custo-fixo-e': Desenho12,
  'ri-13-ciclos-de-horarios': Desenho13,
  'ri-14-quem-respondeu-a': Desenho14,
  'ri-15-volume-em-litros': Desenho15,
  'ri-16-triangulo-retangulo': Desenho16,
  'ri-17-juros-sobre-juros': Desenho17,
  'ri-18-a-maior-area': Desenho18,
  'ri-19-acrescimo-fixo-ou': Desenho19,
  'ri-20-chance-depois-de': Desenho20,
  'ra-planos': Desenho21,
}
