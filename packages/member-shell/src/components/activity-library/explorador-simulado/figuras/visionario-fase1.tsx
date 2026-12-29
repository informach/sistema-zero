import type { ReactNode } from 'react'
import type { Valores } from './formas'

/**
 * Os desenhos da 1ª fase da OBMEP 3 do Visionário, numa área de 520 × 300: os do protótipo aprovado
 * (canvas do Visionário), conferidos um a um. Só repetem o que o enunciado diz; nenhum mostra a resposta.
 */

/** Questão 1: Unidades e ordem de grandeza. */
function DesenhoUnidadesEOrdemDe(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="70"
        width="150"
        height="100"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M92 100 L122 120 L92 140 Z" fill="#1b5cf3" />
      <text
        x="105"
        y="200"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        2 min = 150 MB
      </text>
      <path d="M200 120 L280 120" stroke="#46536e" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M269 125 L280 120 L269 115"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="300"
        y="70"
        width="190"
        height="100"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="395"
        y="115"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        40 horas
      </text>
      <text
        x="395"
        y="148"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        = ? GB
      </text>
      <text
        x="260"
        y="262"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        1 GB = 1.000 MB
      </text>
    </>
  )
}

/** Questão 2: Crescer por acréscimo ou por fator. */
function DesenhoCrescerPorAcrescimoOu(): ReactNode {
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
      />
      <text
        x="135"
        y="66"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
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
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        +300 usuários
      </text>
      <text
        x="135"
        y="134"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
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
        height="150"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="385"
        y="66"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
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
        fontFamily="Baloo 2, sans-serif"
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
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        sobre o total
      </text>
      <text
        x="260"
        y="228"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        hoje: 1.000 usuários
      </text>
      <text
        x="260"
        y="262"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        daqui a 3 meses, no plano B: ?
      </text>
    </>
  )
}

/** Questão 3: Média e mediana. */
function DesenhoMediaEMediana(): ReactNode {
  return (
    <>
      <text
        x="260"
        y="34"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        salários, em mil reais
      </text>
      <rect
        x="60"
        y="232"
        width="56"
        height="18"
        rx="6"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="88"
        y="276"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        2
      </text>
      <rect
        x="150"
        y="232"
        width="56"
        height="18"
        rx="6"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="178"
        y="276"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        2
      </text>
      <rect
        x="240"
        y="223"
        width="56"
        height="27"
        rx="6"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="268"
        y="276"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        3
      </text>
      <rect
        x="330"
        y="223"
        width="56"
        height="27"
        rx="6"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="358"
        y="276"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        3
      </text>
      <rect
        x="420"
        y="70"
        width="56"
        height="180"
        rx="6"
        fill="#e9defd"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="448"
        y="276"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        20
      </text>
      <path d="M40 250 L500 250" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
    </>
  )
}

/** Questão 4: Chance em duas etapas. */
function DesenhoChanceEmDuasEtapas(): ReactNode {
  return (
    <>
      <rect
        x="40"
        y="40"
        width="440"
        height="60"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <rect
        x="40"
        y="40"
        width="264"
        height="60"
        rx="12"
        fill="#fde3ef"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="172"
        y="78"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        60% fazem esporte
      </text>
      <text
        x="392"
        y="78"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        40% não
      </text>
      <text
        x="172"
        y="150"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#6d3bf5"
      >
        desses, 50%
      </text>
      <text
        x="172"
        y="176"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        tocam instrumento
      </text>
      <text
        x="392"
        y="150"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#6d3bf5"
      >
        desses, 25%
      </text>
      <text
        x="392"
        y="176"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        tocam instrumento
      </text>
      <rect
        x="130"
        y="220"
        width="260"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="260.0"
        y="254"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        tocar: que chance?
      </text>
    </>
  )
}

/** Questão 5: Área com o ângulo. */
function DesenhoAreaComOAngulo(): ReactNode {
  return (
    <>
      <polygon
        points="70,250 430,250 330,100"
        fill="#e6f4ea"
        stroke="#0f1a33"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M118 250 A48 48 0 0 0 112 226" fill="none" stroke="#6d3bf5" strokeWidth="4" />
      <text
        x="142"
        y="238"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#6d3bf5"
      >
        30°
      </text>
      <text
        x="250.0"
        y="282"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        12 m
      </text>
      <text
        x="173.9038105676658"
        y="167.0"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        10 m
      </text>
      <text
        x="450"
        y="60"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        área: ?
      </text>
    </>
  )
}

/** Questão 6: Contar com uma condição. */
function DesenhoContarComUmaCondicao(): ReactNode {
  return (
    <>
      <rect
        x="80"
        y="70"
        width="75"
        height="100"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <text
        x="117"
        y="135"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#46536e"
      >
        ?
      </text>
      <rect
        x="175"
        y="70"
        width="75"
        height="100"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <text
        x="212"
        y="135"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#46536e"
      >
        ?
      </text>
      <rect
        x="270"
        y="70"
        width="75"
        height="100"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <text
        x="307"
        y="135"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#46536e"
      >
        ?
      </text>
      <rect
        x="365"
        y="70"
        width="75"
        height="100"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="402"
        y="135"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#1b5cf3"
      >
        ?
      </text>
      <text
        x="402"
        y="205"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#6d3bf5"
      >
        par
      </text>
      <text
        x="260"
        y="255"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        dígitos de 0 a 9, sem repetir
      </text>
    </>
  )
}

/** Questão 7: Soma de uma progressão. */
function DesenhoSomaDeUmaProgressao(): ReactNode {
  return (
    <>
      <rect
        x="200.0"
        y="230"
        width="120"
        height="30"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <rect
        x="170.0"
        y="192"
        width="180"
        height="30"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <rect
        x="140.0"
        y="154"
        width="240"
        height="30"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <rect
        x="110.0"
        y="116"
        width="300"
        height="30"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <rect
        x="80.0"
        y="78"
        width="360"
        height="30"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="260"
        y="251"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        12
      </text>
      <text
        x="260"
        y="213"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        15
      </text>
      <text
        x="260"
        y="175"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        18
      </text>
      <text
        x="260"
        y="137"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        …
      </text>
      <text
        x="260"
        y="40"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        20 filas, cada uma com 3 lugares a mais
      </text>
      <text
        x="470"
        y="220"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        total: ?
      </text>
    </>
  )
}

/** Questão 8: Escala de potências de 10. */
function DesenhoEscalaDePotenciasDe(): ReactNode {
  return (
    <>
      <path d="M40 160 L480 160" stroke="#0f1a33" strokeWidth="4" strokeLinecap="round" />
      <path d="M40 150 L40 170" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <text
        x="40"
        y="198"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        1
      </text>
      <path d="M95 150 L95 170" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <text
        x="95"
        y="198"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        2
      </text>
      <path d="M150 150 L150 170" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <text
        x="150"
        y="198"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        3
      </text>
      <path d="M205 150 L205 170" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <text
        x="205"
        y="198"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        4
      </text>
      <path d="M260 150 L260 170" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <text
        x="260"
        y="198"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        5
      </text>
      <path d="M315 150 L315 170" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <text
        x="315"
        y="198"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        6
      </text>
      <path d="M370 150 L370 170" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <text
        x="370"
        y="198"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        7
      </text>
      <path d="M425 150 L425 170" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <text
        x="425"
        y="198"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        8
      </text>
      <path d="M480 150 L480 170" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <text
        x="480"
        y="198"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        9
      </text>
      <circle cx="205" cy="160" r="12" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3" />
      <circle cx="370" cy="160" r="12" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="3" />
      <text
        x="260"
        y="60"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        cada nível a mais: 10 vezes mais energia
      </text>
      <text
        x="260"
        y="250"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        nível 7 contra nível 4: quantas vezes?
      </text>
    </>
  )
}

/** Questão 17: O maior possível. */
function DesenhoOMaiorPossivel(): ReactNode {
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
      />
      <text
        x="260"
        y="62"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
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
      />
      <text
        x="118"
        y="150"
        textAnchor="end"
        fontFamily="Baloo 2, sans-serif"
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
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        x
      </text>
      <text
        x="260"
        y="250"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        40 m de cerca, três lados
      </text>
      <text
        x="260"
        y="150"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        maior área: ?
      </text>
    </>
  )
}

/** Questão 10: Garantir pelo pior caso. */
function DesenhoGarantirPeloPiorCaso(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="40"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="63"
        y="82"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        jan
      </text>
      <rect
        x="108"
        y="40"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="141"
        y="82"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        fev
      </text>
      <rect
        x="186"
        y="40"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="219"
        y="82"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        mar
      </text>
      <rect
        x="264"
        y="40"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="297"
        y="82"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        abr
      </text>
      <rect
        x="342"
        y="40"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="375"
        y="82"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        mai
      </text>
      <rect
        x="420"
        y="40"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="453"
        y="82"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        jun
      </text>
      <rect
        x="30"
        y="130"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="63"
        y="172"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        jul
      </text>
      <rect
        x="108"
        y="130"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="141"
        y="172"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        ago
      </text>
      <rect
        x="186"
        y="130"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="219"
        y="172"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        set
      </text>
      <rect
        x="264"
        y="130"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="297"
        y="172"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        out
      </text>
      <rect
        x="342"
        y="130"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="375"
        y="172"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        nov
      </text>
      <rect
        x="420"
        y="130"
        width="66"
        height="66"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="453"
        y="172"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        dez
      </text>
      <text
        x="260"
        y="238"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        400 alunos
      </text>
      <text
        x="260"
        y="272"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#1b5cf3"
      >
        quantos garantidos no mesmo mês?
      </text>
    </>
  )
}

/** Questão 11: Duas condições ao mesmo tempo. */
function DesenhoDuasCondicoesAoMesmo(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="50"
        width="200"
        height="120"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="130"
        y="98"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        camiseta
      </text>
      <text
        x="130"
        y="138"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        R$ 30
      </text>
      <rect
        x="290"
        y="50"
        width="200"
        height="120"
        rx="14"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="390"
        y="98"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        boné
      </text>
      <text
        x="390"
        y="138"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        R$ 20
      </text>
      <text
        x="260"
        y="220"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        45 peças, R$ 1.150
      </text>
      <text
        x="260"
        y="256"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        bonés: ?
      </text>
    </>
  )
}

/** Questão 12: Volume do cone. */
function DesenhoVolumeDoCone(): ReactNode {
  return (
    <>
      <ellipse cx="140" cy="80" rx="70" ry="18" fill="#c4d5fb" stroke="#0f1a33" strokeWidth="3" />
      <path
        d="M70 80 L140 240 L210 80"
        fill="#c4d5fb"
        fillOpacity=".6"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="140"
        y="275"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        taça
      </text>
      <ellipse cx="380" cy="80" rx="70" ry="18" fill="#fff" stroke="#0f1a33" strokeWidth="3" />
      <path
        d="M310 80 L310 240 A70 18 0 0 0 450 240 L450 80"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="380"
        y="170"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        300 mL
      </text>
      <text
        x="380"
        y="285"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        copo
      </text>
      <text
        x="260"
        y="40"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        mesma base, mesma altura
      </text>
    </>
  )
}

/** Questão 19: O que não muda. */
function DesenhoOQueNaoMuda(): ReactNode {
  return (
    <>
      <rect
        x="40"
        y="38"
        width="28"
        height="28"
        rx="0"
        fill="#e3e8f0"
        stroke="#46536e"
        strokeWidth="2"
        strokeDasharray="4 3"
      />
      <path d="M47 45 L61 59" stroke="#f368a6" strokeWidth="3" strokeLinecap="round" />
      <path d="M61 45 L47 59" stroke="#f368a6" strokeWidth="3" strokeLinecap="round" />
      <rect
        x="68"
        y="38"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="96"
        y="38"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="124"
        y="38"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="152"
        y="38"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="180"
        y="38"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="208"
        y="38"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="236"
        y="38"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="40"
        y="66"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="68"
        y="66"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="96"
        y="66"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="124"
        y="66"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="152"
        y="66"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="180"
        y="66"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="208"
        y="66"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="236"
        y="66"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="40"
        y="94"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="68"
        y="94"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="96"
        y="94"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="124"
        y="94"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="152"
        y="94"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="180"
        y="94"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="208"
        y="94"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="236"
        y="94"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="40"
        y="122"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="68"
        y="122"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="96"
        y="122"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="124"
        y="122"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="152"
        y="122"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="180"
        y="122"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="208"
        y="122"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="236"
        y="122"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="40"
        y="150"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="68"
        y="150"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="96"
        y="150"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="124"
        y="150"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="152"
        y="150"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="180"
        y="150"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="208"
        y="150"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="236"
        y="150"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="40"
        y="178"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="68"
        y="178"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="96"
        y="178"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="124"
        y="178"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="152"
        y="178"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="180"
        y="178"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="208"
        y="178"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="236"
        y="178"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="40"
        y="206"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="68"
        y="206"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="96"
        y="206"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="124"
        y="206"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="152"
        y="206"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="180"
        y="206"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="208"
        y="206"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="236"
        y="206"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="40"
        y="234"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="68"
        y="234"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="96"
        y="234"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="124"
        y="234"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="152"
        y="234"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="180"
        y="234"
        width="28"
        height="28"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="208"
        y="234"
        width="28"
        height="28"
        rx="0"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="1"
      />
      <rect
        x="236"
        y="234"
        width="28"
        height="28"
        rx="0"
        fill="#e3e8f0"
        stroke="#46536e"
        strokeWidth="2"
        strokeDasharray="4 3"
      />
      <path d="M243 241 L257 255" stroke="#f368a6" strokeWidth="3" strokeLinecap="round" />
      <path d="M257 241 L243 255" stroke="#f368a6" strokeWidth="3" strokeLinecap="round" />
      <rect
        x="320"
        y="90"
        width="56"
        height="28"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <rect
        x="376"
        y="90"
        width="56"
        height="28"
        rx="6"
        fill="#0f1a33"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="376"
        y="150"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        dominó 2 × 1
      </text>
      <text
        x="376"
        y="196"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        sem dois cantos
      </text>
      <text
        x="376"
        y="236"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        dá para cobrir?
      </text>
    </>
  )
}

/** Questão 14: Se, então. */
function DesenhoSeEntao(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="30"
        width="460"
        height="60"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
      />
      <text
        x="260"
        y="70"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        Se tem convite, então tem senha.
      </text>
      <rect
        x="30"
        y="130"
        width="106"
        height="100"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="83"
        y="170"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        Debinha
      </text>
      <text
        x="83"
        y="205"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        tem senha
      </text>
      <rect
        x="148"
        y="130"
        width="106"
        height="100"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="201"
        y="170"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        Dedé
      </text>
      <text
        x="201"
        y="205"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        sem convite
      </text>
      <rect
        x="266"
        y="130"
        width="106"
        height="100"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="319"
        y="170"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        Helena
      </text>
      <text
        x="319"
        y="205"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        sem senha
      </text>
      <rect
        x="384"
        y="130"
        width="106"
        height="100"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="437"
        y="170"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        Júlio
      </text>
      <text
        x="437"
        y="205"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        tem convite
      </text>
      <text
        x="260"
        y="270"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#1b5cf3"
      >
        quem com certeza tem os dois?
      </text>
    </>
  )
}

/** Questão 15: Juros sobre juros. */
function DesenhoJurosSobreJuros(): ReactNode {
  return (
    <>
      <text
        x="260"
        y="40"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        R$ 1.000, juros de 10% ao mês sobre o total
      </text>
      <rect
        x="60"
        y="117.30277986476334"
        width="56"
        height="112.69722013523666"
        rx="6"
        fill="#fde3ef"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="88"
        y="254"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        hoje
      </text>
      <rect
        x="140"
        y="106.03305785123966"
        width="56"
        height="123.96694214876034"
        rx="6"
        fill="#fde3ef"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="168"
        y="254"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        1º
      </text>
      <rect
        x="220"
        y="93.63636363636365"
        width="56"
        height="136.36363636363635"
        rx="6"
        fill="#fde3ef"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="248"
        y="254"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        2º
      </text>
      <rect
        x="300"
        y="80.0"
        width="56"
        height="150.0"
        rx="6"
        fill="#fde3ef"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="328"
        y="254"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        3º
      </text>
      <text
        x="400"
        y="150"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#46536e"
      >
        …
      </text>
      <rect
        x="360"
        y="180"
        width="140"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="430.0"
        y="214"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        dobro: ?
      </text>
    </>
  )
}

/** Questão 16: Raízes de um polinômio. */
function DesenhoRaizesDeUmPolinomio(): ReactNode {
  return (
    <>
      <rect
        x="40"
        y="60"
        width="440"
        height="70"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <text
        x="260"
        y="106"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="32"
        fill="#0f1a33"
      >
        x³ − 6x² + ax + b
      </text>
      <text
        x="140"
        y="180"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#2fbf71"
      >
        raiz: 2
      </text>
      <text
        x="260"
        y="180"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#2fbf71"
      >
        raiz: 3
      </text>
      <text
        x="380"
        y="180"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        raiz: ?
      </text>
      <text
        x="260"
        y="240"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        a e b não são dados
      </text>
    </>
  )
}

/** Questão 9: Chance contando pares. */
function DesenhoChanceContandoPares(): ReactNode {
  return (
    <>
      <polygon
        points="160,50 247,100 247,200 160,250 73,200 73,100"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <circle cx="160" cy="50" r="9" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="2" />
      <circle cx="247" cy="100" r="9" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="2" />
      <circle cx="247" cy="200" r="9" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="2" />
      <circle cx="160" cy="250" r="9" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="2" />
      <circle cx="73" cy="200" r="9" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="2" />
      <circle cx="73" cy="100" r="9" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="2" />
      <text
        x="390"
        y="120"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        dois vértices
      </text>
      <text
        x="390"
        y="150"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        ao acaso
      </text>
      <text
        x="390"
        y="200"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#1b5cf3"
      >
        vizinhos: que chance?
      </text>
    </>
  )
}

/** Questão 18: Contar por tamanho. */
function DesenhoContarPorTamanho(): ReactNode {
  return (
    <>
      <path d="M40 40 L230 40" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <path d="M40 40 L40 230" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <path d="M40 78 L230 78" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <path d="M78 40 L78 230" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <path d="M40 116 L230 116" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <path d="M116 40 L116 230" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <path d="M40 154 L230 154" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <path d="M154 40 L154 230" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <path d="M40 192 L230 192" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <path d="M192 40 L192 230" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <path d="M40 230 L230 230" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <path d="M230 40 L230 230" stroke="#0f1a33" strokeWidth="2" strokeLinecap="round" />
      <rect
        x="78"
        y="78"
        width="76"
        height="76"
        rx="0"
        fill="none"
        stroke="#f368a6"
        strokeWidth="4"
      />
      <rect
        x="116"
        y="116"
        width="114"
        height="114"
        rx="0"
        fill="none"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="8 6"
      />
      <text
        x="380"
        y="110"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        malha 5 × 5
      </text>
      <text
        x="380"
        y="150"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        quadrados de
      </text>
      <text
        x="380"
        y="174"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        todos os tamanhos
      </text>
      <text
        x="380"
        y="220"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        quantos?
      </text>
    </>
  )
}

/** Questão 13: Um contraexemplo. */
function DesenhoUmContraexemplo(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="40"
        width="460"
        height="80"
        rx="16"
        fill="#fff"
        stroke="#6d3bf5"
        strokeWidth="4"
      />
      <text
        x="260"
        y="75"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#6d3bf5"
      >
        Júlio: “n² + n + 41 é primo
      </text>
      <text
        x="260"
        y="105"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#6d3bf5"
      >
        para todo n natural”
      </text>
      <rect
        x="70"
        y="150"
        width="110"
        height="70"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="125"
        y="178"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        n = 1
      </text>
      <text
        x="125"
        y="206"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#2fbf71"
      >
        43: primo
      </text>
      <rect
        x="210"
        y="150"
        width="110"
        height="70"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="265"
        y="178"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        n = 2
      </text>
      <text
        x="265"
        y="206"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#2fbf71"
      >
        47: primo
      </text>
      <rect
        x="350"
        y="150"
        width="110"
        height="70"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="405"
        y="178"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        n = 3
      </text>
      <text
        x="405"
        y="206"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#2fbf71"
      >
        53: primo
      </text>
      <text
        x="260"
        y="262"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        qual n derruba a frase?
      </text>
    </>
  )
}

/** Questão 20: Período de um ciclo. */
function DesenhoPeriodoDeUmCiclo(): ReactNode {
  return (
    <>
      <circle cx="160" cy="140" r="100" fill="none" stroke="#0f1a33" strokeWidth="4" />
      <path d="M160 140 L260 140" stroke="#9aa6be" strokeWidth="2" strokeLinecap="round" />
      <circle cx="260" cy="140" r="10" fill="#ffc02e" stroke="#0f1a33" strokeWidth="2" />
      <path d="M160 140 L231 211" stroke="#9aa6be" strokeWidth="2" strokeLinecap="round" />
      <circle cx="231" cy="211" r="10" fill="#ffc02e" stroke="#0f1a33" strokeWidth="2" />
      <path d="M160 140 L160 240" stroke="#9aa6be" strokeWidth="2" strokeLinecap="round" />
      <circle cx="160" cy="240" r="10" fill="#ffc02e" stroke="#0f1a33" strokeWidth="2" />
      <path d="M160 140 L89 211" stroke="#9aa6be" strokeWidth="2" strokeLinecap="round" />
      <circle cx="89" cy="211" r="10" fill="#ffc02e" stroke="#0f1a33" strokeWidth="2" />
      <path d="M160 140 L60 140" stroke="#9aa6be" strokeWidth="2" strokeLinecap="round" />
      <circle cx="60" cy="140" r="10" fill="#ffc02e" stroke="#0f1a33" strokeWidth="2" />
      <path d="M160 140 L89 69" stroke="#9aa6be" strokeWidth="2" strokeLinecap="round" />
      <circle cx="89" cy="69" r="10" fill="#ffc02e" stroke="#0f1a33" strokeWidth="2" />
      <path d="M160 140 L160 40" stroke="#9aa6be" strokeWidth="2" strokeLinecap="round" />
      <circle cx="160" cy="40" r="10" fill="#ffc02e" stroke="#0f1a33" strokeWidth="2" />
      <path d="M160 140 L231 69" stroke="#9aa6be" strokeWidth="2" strokeLinecap="round" />
      <circle cx="231" cy="69" r="10" fill="#ffc02e" stroke="#0f1a33" strokeWidth="2" />
      <path d="M160 140 L120 280" stroke="#0f1a33" strokeWidth="4" strokeLinecap="round" />
      <path d="M160 140 L200 280" stroke="#0f1a33" strokeWidth="4" strokeLinecap="round" />
      <text
        x="390"
        y="100"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        h(t) = 12 + 10 · sen(πt/15)
      </text>
      <text
        x="390"
        y="140"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        t em minutos
      </text>
      <text
        x="390"
        y="200"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        uma volta: ?
      </text>
    </>
  )
}

export const DESENHOS_VISIONARIO_FASE1: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'vf1-unidades-e-ordem-de': DesenhoUnidadesEOrdemDe,
  'vf1-crescer-por-acrescimo-ou': DesenhoCrescerPorAcrescimoOu,
  'vf1-media-e-mediana': DesenhoMediaEMediana,
  'vf1-chance-em-duas-etapas': DesenhoChanceEmDuasEtapas,
  'vf1-area-com-o-angulo': DesenhoAreaComOAngulo,
  'vf1-contar-com-uma-condicao': DesenhoContarComUmaCondicao,
  'vf1-soma-de-uma-progressao': DesenhoSomaDeUmaProgressao,
  'vf1-escala-de-potencias-de': DesenhoEscalaDePotenciasDe,
  'vf1-o-maior-possivel': DesenhoOMaiorPossivel,
  'vf1-garantir-pelo-pior-caso': DesenhoGarantirPeloPiorCaso,
  'vf1-duas-condicoes-ao-mesmo': DesenhoDuasCondicoesAoMesmo,
  'vf1-volume-do-cone': DesenhoVolumeDoCone,
  'vf1-o-que-nao-muda': DesenhoOQueNaoMuda,
  'vf1-se-entao': DesenhoSeEntao,
  'vf1-juros-sobre-juros': DesenhoJurosSobreJuros,
  'vf1-raizes-de-um-polinomio': DesenhoRaizesDeUmPolinomio,
  'vf1-chance-contando-pares': DesenhoChanceContandoPares,
  'vf1-contar-por-tamanho': DesenhoContarPorTamanho,
  'vf1-um-contraexemplo': DesenhoUmContraexemplo,
  'vf1-periodo-de-um-ciclo': DesenhoPeriodoDeUmCiclo,
}
