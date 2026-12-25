import type { ReactNode } from 'react'
import type { Valores } from './formas'

/**
 * Os desenhos da 1ª fase da OBMEP 2 do Arquiteto (20 questões), todos numa área de 520 × 300, portados
 * do protótipo do canvas (`gen-arq/questoes.py`, conferido por script e renderizado). Cada desenho é
 * de uma questão e só repete o que o enunciado diz; nenhum mostra a resposta. Os valores da figura
 * vão vazios: os números estão no próprio desenho, iguais aos do enunciado.
 */

function DesenhoPreco(): ReactNode {
  return (
    <>
      <rect
        x="18"
        y="110"
        width="108"
        height="80"
        rx="14"
        fill="#fff7d6"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <text
        x="72"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="25"
        fill="#0f1a33"
      >
        R$ 500
      </text>
      <text
        x="72"
        y="92"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        antes
      </text>
      <circle cx="200" cy="150" r="44" fill="#f368a6" stroke="#0f1a33" strokeWidth="4" />
      <text
        x="200"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#fff"
      >
        +20%
      </text>
      <circle cx="328" cy="150" r="44" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="4" />
      <text
        x="328"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#fff"
      >
        −20%
      </text>
      <rect
        x="402"
        y="110"
        width="108"
        height="80"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="456"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#1b5cf3"
      >
        ?
      </text>
      <text
        x="456"
        y="92"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        agora
      </text>
      <path d="M120 150 L144 150" stroke="#46536e" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M133 155 L144 150 L133 145"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M248 150 L272 150" stroke="#46536e" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M261 155 L272 150 L261 145"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M376 150 L400 150" stroke="#46536e" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M389 155 L400 150 L389 145"
        fill="none"
        stroke="#46536e"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="260"
        y="260"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        primeiro sobe 20%, depois desce 20%
      </text>
    </>
  )
}

function DesenhoSuco(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="90"
        width="44"
        height="100"
        rx="8"
        fill="#f97316"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="52"
        y="214"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        C
      </text>
      <rect
        x="82"
        y="90"
        width="44"
        height="100"
        rx="8"
        fill="#f97316"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="104"
        y="214"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        C
      </text>
      <rect
        x="150"
        y="90"
        width="44"
        height="100"
        rx="8"
        fill="#cfe7ff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="172"
        y="214"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        A
      </text>
      <rect
        x="202"
        y="90"
        width="44"
        height="100"
        rx="8"
        fill="#cfe7ff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="224"
        y="214"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        A
      </text>
      <rect
        x="254"
        y="90"
        width="44"
        height="100"
        rx="8"
        fill="#cfe7ff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="276"
        y="214"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        A
      </text>
      <rect
        x="306"
        y="90"
        width="44"
        height="100"
        rx="8"
        fill="#cfe7ff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="328"
        y="214"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        A
      </text>
      <rect
        x="358"
        y="90"
        width="44"
        height="100"
        rx="8"
        fill="#cfe7ff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="380"
        y="214"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        A
      </text>
      <text
        x="60"
        y="60"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#b45309"
      >
        2 partes de concentrado
      </text>
      <text
        x="150"
        y="252"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1343b8"
      >
        5 partes de água
      </text>
      <rect
        x="430"
        y="80"
        width="70"
        height="120"
        rx="12"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="465"
        y="150"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        21 L
      </text>
      <text
        x="465"
        y="226"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        de suco
      </text>
    </>
  )
}

function DesenhoIdades(): ReactNode {
  return (
    <>
      <rect
        x="20"
        y="40"
        width="480"
        height="220"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <path d="M20 100 L500 100" stroke="#d6deea" strokeWidth="2" strokeLinecap="round" />
      <path d="M180 40 L180 260" stroke="#d6deea" strokeWidth="2" strokeLinecap="round" />
      <path d="M340 40 L340 260" stroke="#d6deea" strokeWidth="2" strokeLinecap="round" />
      <text
        x="260"
        y="80"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        hoje
      </text>
      <text
        x="420"
        y="80"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        daqui a 12 anos
      </text>
      <text
        x="100"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        Rui
      </text>
      <text
        x="100"
        y="224"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        mãe
      </text>
      <text
        x="260"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#1b5cf3"
      >
        ?
      </text>
      <text
        x="260"
        y="224"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#6d3bf5"
      >
        o triplo
      </text>
      <text
        x="420"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#46536e"
      >
        +12
      </text>
      <text
        x="420"
        y="224"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#6d3bf5"
      >
        o dobro
      </text>
    </>
  )
}

function DesenhoPotencias(): ReactNode {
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
        o último algarismo das potências de 7
      </text>
      <rect
        x="26"
        y="70"
        width="84"
        height="110"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="68"
        y="108"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#1b5cf3"
      >
        7¹
      </text>
      <text
        x="68"
        y="158"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        7
      </text>
      <rect
        x="122"
        y="70"
        width="84"
        height="110"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="164"
        y="108"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#1b5cf3"
      >
        7²
      </text>
      <text
        x="164"
        y="158"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        49
      </text>
      <rect
        x="218"
        y="70"
        width="84"
        height="110"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="260"
        y="108"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#1b5cf3"
      >
        7³
      </text>
      <text
        x="260"
        y="158"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        343
      </text>
      <rect
        x="314"
        y="70"
        width="84"
        height="110"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="356"
        y="108"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#1b5cf3"
      >
        7⁴
      </text>
      <text
        x="356"
        y="158"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        2401
      </text>
      <rect
        x="410"
        y="70"
        width="84"
        height="110"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="452"
        y="108"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#1b5cf3"
      >
        7⁵
      </text>
      <text
        x="452"
        y="158"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        16807
      </text>
      <text
        x="250"
        y="230"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#46536e"
      >
        …
      </text>
      <rect
        x="150"
        y="240"
        width="220"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="260.0"
        y="274"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        7²⁰²⁶ termina em ?
      </text>
    </>
  )
}

function DesenhoMapa(): ReactNode {
  return (
    <>
      <path d="M40 270 L40 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M62 270 L62 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M84 270 L84 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M106 270 L106 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M128 270 L128 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M150 270 L150 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M172 270 L172 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M194 270 L194 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M216 270 L216 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M238 270 L238 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M260 270 L260 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 270 L260 270" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 248 L260 248" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 226 L260 226" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 204 L260 204" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 182 L260 182" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 160 L260 160" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 138 L260 138" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 116 L260 116" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 94 L260 94" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 72 L260 72" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 50 L260 50" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 28 L260 28" stroke="#e3e8f0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 270 L268 270" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <path d="M40 270 L40 20" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <text
        x="40"
        y="292"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#46536e"
      >
        0
      </text>
      <text
        x="28"
        y="275"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#46536e"
      >
        0
      </text>
      <text
        x="150"
        y="292"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#46536e"
      >
        5
      </text>
      <text
        x="28"
        y="165"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#46536e"
      >
        5
      </text>
      <text
        x="260"
        y="292"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#46536e"
      >
        10
      </text>
      <text
        x="28"
        y="55"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#46536e"
      >
        10
      </text>
      <circle cx="62" cy="226" r="9" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3" />
      <text
        x="76"
        y="232"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        escola
      </text>
      <circle cx="194" cy="50" r="9" fill="#2fbf71" stroke="#0f1a33" strokeWidth="3" />
      <text
        x="208"
        y="56"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        praça
      </text>
      <path
        d="M62 226 L194 50"
        stroke="#f368a6"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="8 6"
      />
      <text
        x="320"
        y="90"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        escola: (1, 2)
      </text>
      <text
        x="320"
        y="122"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        praça: (7, 10)
      </text>
      <text
        x="320"
        y="170"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        linha reta: ?
      </text>
      <text
        x="320"
        y="202"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        cada quadradinho:
      </text>
      <text
        x="320"
        y="222"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        1 unidade
      </text>
    </>
  )
}

function DesenhoSombras(): ReactNode {
  return (
    <>
      <path d="M20 262 L500 262" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <rect
        x="70"
        y="214"
        width="10"
        height="48"
        rx="2"
        fill="#46536e"
        stroke="#0f1a33"
        strokeWidth="2"
      />
      <path d="M80 262 L112 262 L80 214 Z" fill="#c9d3e3" opacity=".8" />
      <text
        x="62"
        y="244"
        textAnchor="end"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        6 m
      </text>
      <text
        x="92"
        y="286"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="17"
        fill="#46536e"
      >
        sombra 4 m
      </text>
      <rect
        x="250"
        y="46"
        width="60"
        height="216"
        rx="4"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <path d="M310 262 L454 262 L310 46 Z" fill="#c9d3e3" opacity=".55" />
      <text
        x="236"
        y="158"
        textAnchor="end"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="28"
        fill="#1b5cf3"
      >
        ?
      </text>
      <text
        x="382"
        y="286"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="17"
        fill="#46536e"
      >
        sombra 18 m
      </text>
      <text
        x="110"
        y="60"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        mesma hora do dia
      </text>
      <text
        x="110"
        y="84"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#46536e"
      >
        desenho em escala
      </text>
    </>
  )
}

function DesenhoPoligono(): ReactNode {
  return (
    <>
      <path
        d="M170 40 L241 66 L278 131"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M278 131 L258 177" stroke="#0f1a33" strokeWidth="4" strokeDasharray="6 8" />
      <path d="M170 40 L110 60" stroke="#0f1a33" strokeWidth="4" strokeDasharray="6 8" />
      <path d="M213 55 A30 30 0 0 0 256 92" fill="none" stroke="#6d3bf5" strokeWidth="4" />
      <text
        x="218.70663706551932"
        y="123.73511125691242"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#6d3bf5"
      >
        140°
      </text>
      <text
        x="380"
        y="100"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        polígono regular
      </text>
      <text
        x="380"
        y="130"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        todos os ângulos
      </text>
      <text
        x="380"
        y="154"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        iguais a 140°
      </text>
      <rect
        x="290"
        y="200"
        width="180"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="380.0"
        y="234"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        lados: ?
      </text>
    </>
  )
}

function DesenhoMedias(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="70"
        width="52"
        height="52"
        rx="10"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="56"
        y="104"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        ?
      </text>
      <rect
        x="92"
        y="70"
        width="52"
        height="52"
        rx="10"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="118"
        y="104"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        ?
      </text>
      <rect
        x="154"
        y="70"
        width="52"
        height="52"
        rx="10"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="180"
        y="104"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        ?
      </text>
      <rect
        x="216"
        y="70"
        width="52"
        height="52"
        rx="10"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="242"
        y="104"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        ?
      </text>
      <rect
        x="278"
        y="70"
        width="52"
        height="52"
        rx="10"
        fill="#c4d5fb"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="304"
        y="104"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        ?
      </text>
      <text
        x="170"
        y="52"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        5 números: média 8
      </text>
      <rect
        x="30"
        y="190"
        width="52"
        height="52"
        rx="10"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="56"
        y="224"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#46536e"
      >
        ?
      </text>
      <rect
        x="92"
        y="190"
        width="52"
        height="52"
        rx="10"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="118"
        y="224"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#46536e"
      >
        ?
      </text>
      <rect
        x="154"
        y="190"
        width="52"
        height="52"
        rx="10"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="180"
        y="224"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#46536e"
      >
        ?
      </text>
      <rect
        x="216"
        y="190"
        width="52"
        height="52"
        rx="10"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="242"
        y="224"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#46536e"
      >
        ?
      </text>
      <text
        x="160"
        y="172"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        tira um: média 7
      </text>
      <rect
        x="360"
        y="110"
        width="70"
        height="70"
        rx="14"
        fill="#fff"
        stroke="#f368a6"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="395"
        y="154"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="32"
        fill="#b0145e"
      >
        ?
      </text>
      <text
        x="395"
        y="206"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        o que saiu
      </text>
    </>
  )
}

function DesenhoAlgarismos(): ReactNode {
  return (
    <>
      <rect
        x="40"
        y="40"
        width="70"
        height="90"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="75"
        y="100"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#0f1a33"
      >
        0
      </text>
      <rect
        x="132"
        y="40"
        width="70"
        height="90"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="167"
        y="100"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#0f1a33"
      >
        1
      </text>
      <rect
        x="224"
        y="40"
        width="70"
        height="90"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="259"
        y="100"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#0f1a33"
      >
        2
      </text>
      <rect
        x="316"
        y="40"
        width="70"
        height="90"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="351"
        y="100"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#0f1a33"
      >
        3
      </text>
      <rect
        x="408"
        y="40"
        width="70"
        height="90"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="443"
        y="100"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#0f1a33"
      >
        4
      </text>
      <text
        x="260"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        sem repetir algarismo
      </text>
      <rect
        x="150"
        y="186"
        width="64"
        height="80"
        rx="12"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <rect
        x="230"
        y="186"
        width="64"
        height="80"
        rx="12"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <rect
        x="310"
        y="186"
        width="64"
        height="80"
        rx="12"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="388"
        y="236"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#6d3bf5"
      >
        par
      </text>
    </>
  )
}

function DesenhoCaixaBolas(): ReactNode {
  return (
    <>
      <rect
        x="40"
        y="80"
        width="220"
        height="170"
        rx="16"
        fill="#eef3fb"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <circle cx="86" cy="136" r="24" fill="#ef4444" stroke="#0f1a33" strokeWidth="3" />
      <circle cx="150" cy="136" r="24" fill="#ef4444" stroke="#0f1a33" strokeWidth="3" />
      <circle cx="214" cy="136" r="24" fill="#ef4444" stroke="#0f1a33" strokeWidth="3" />
      <circle cx="86" cy="200" r="24" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3" />
      <circle cx="150" cy="200" r="24" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3" />
      <text
        x="150"
        y="56"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        sem olhar, sem devolver
      </text>
      <text
        x="300"
        y="120"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        1ª bola
      </text>
      <text
        x="300"
        y="190"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        2ª bola
      </text>
      <circle
        cx="420"
        cy="114"
        r="22"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="8 6"
      />
      <text
        x="420"
        y="123"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        ?
      </text>
      <circle
        cx="420"
        cy="184"
        r="22"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="8 6"
      />
      <text
        x="420"
        y="193"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        ?
      </text>
      <text
        x="380"
        y="268"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        duas vermelhas?
      </text>
    </>
  )
}

function DesenhoEstacionamento(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="70"
        width="84"
        height="44"
        rx="12"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <circle cx="48" cy="120" r="11" fill="#0f1a33" />
      <circle cx="96" cy="120" r="11" fill="#0f1a33" />
      <rect
        x="130"
        y="70"
        width="84"
        height="44"
        rx="12"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <circle cx="148" cy="120" r="11" fill="#0f1a33" />
      <circle cx="196" cy="120" r="11" fill="#0f1a33" />
      <rect
        x="230"
        y="70"
        width="84"
        height="44"
        rx="12"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <circle cx="248" cy="120" r="11" fill="#0f1a33" />
      <circle cx="296" cy="120" r="11" fill="#0f1a33" />
      <path d="M50 190 L100 190" stroke="#6d3bf5" strokeWidth="8" strokeLinecap="round" />
      <circle cx="50" cy="204" r="12" fill="#0f1a33" />
      <circle cx="100" cy="204" r="12" fill="#0f1a33" />
      <path d="M150 190 L200 190" stroke="#6d3bf5" strokeWidth="8" strokeLinecap="round" />
      <circle cx="150" cy="204" r="12" fill="#0f1a33" />
      <circle cx="200" cy="204" r="12" fill="#0f1a33" />
      <path d="M250 190 L300 190" stroke="#6d3bf5" strokeWidth="8" strokeLinecap="round" />
      <circle cx="250" cy="204" r="12" fill="#0f1a33" />
      <circle cx="300" cy="204" r="12" fill="#0f1a33" />
      <text
        x="360"
        y="104"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#46536e"
      >
        …
      </text>
      <text
        x="360"
        y="200"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#46536e"
      >
        …
      </text>
      <text
        x="440"
        y="90"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="36"
        fill="#0f1a33"
      >
        30
      </text>
      <text
        x="440"
        y="118"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        veículos
      </text>
      <text
        x="440"
        y="180"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="36"
        fill="#0f1a33"
      >
        100
      </text>
      <text
        x="440"
        y="208"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        rodas
      </text>
      <text
        x="200"
        y="268"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        carros e motos
      </text>
    </>
  )
}

function DesenhoQuadradoMeio(): ReactNode {
  return (
    <>
      <rect
        x="150"
        y="30"
        width="240"
        height="240"
        rx="0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <polygon
        points="270,30 390,150 270,270 150,150"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="4"
      />
      <circle cx="270" cy="30" r="6" fill="#0f1a33" />
      <circle cx="390" cy="150" r="6" fill="#0f1a33" />
      <circle cx="270" cy="270" r="6" fill="#0f1a33" />
      <circle cx="150" cy="150" r="6" fill="#0f1a33" />
      <text
        x="270.0"
        y="296"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        lado 8 cm
      </text>
      <text
        x="70"
        y="150"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        pontos
      </text>
      <text
        x="70"
        y="172"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        médios
      </text>
    </>
  )
}

function DesenhoMeias(): ReactNode {
  return (
    <>
      <rect
        x="30"
        y="60"
        width="330"
        height="190"
        rx="16"
        fill="#e8c597"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path
        d="M56 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M82 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M108 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M134 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M160 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M186 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M212 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M238 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M264 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M290 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M316 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#9aa6be"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M342 100 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#9aa6be"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M56 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#9aa6be"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M82 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#9aa6be"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M108 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#9aa6be"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M134 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#9aa6be"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M160 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#9aa6be"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M186 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#9aa6be"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M212 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#1b5cf3"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M238 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#1b5cf3"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M264 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#1b5cf3"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M290 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#1b5cf3"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M316 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#1b5cf3"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M342 152 v22 q0 10 10 10 h8"
        fill="none"
        stroke="#1b5cf3"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <text
        x="450"
        y="100"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        10 pretas
      </text>
      <text
        x="450"
        y="140"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        8 brancas
      </text>
      <text
        x="450"
        y="180"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        6 azuis
      </text>
      <text
        x="260"
        y="290"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        no escuro: um par de cada cor
      </text>
    </>
  )
}

function DesenhoRestos(): ReactNode {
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
        dividido por 2, 3, 4, 5 ou 6: resto 1
      </text>
      <rect
        x="30"
        y="70"
        width="80"
        height="70"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="70"
        y="104"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        ÷ 2
      </text>
      <text
        x="70"
        y="128"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        resto 1
      </text>
      <rect
        x="126"
        y="70"
        width="80"
        height="70"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="166"
        y="104"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        ÷ 3
      </text>
      <text
        x="166"
        y="128"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        resto 1
      </text>
      <rect
        x="222"
        y="70"
        width="80"
        height="70"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="262"
        y="104"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        ÷ 4
      </text>
      <text
        x="262"
        y="128"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        resto 1
      </text>
      <rect
        x="318"
        y="70"
        width="80"
        height="70"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="358"
        y="104"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        ÷ 5
      </text>
      <text
        x="358"
        y="128"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        resto 1
      </text>
      <rect
        x="414"
        y="70"
        width="80"
        height="70"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="454"
        y="104"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        ÷ 6
      </text>
      <text
        x="454"
        y="128"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        resto 1
      </text>
      <rect
        x="150"
        y="170"
        width="220"
        height="70"
        rx="14"
        fill="#fff"
        stroke="#6d3bf5"
        strokeWidth="4"
      />
      <text
        x="260"
        y="214"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#6d3bf5"
      >
        e múltiplo de 7
      </text>
      <text
        x="260"
        y="280"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        o menor número: ?
      </text>
    </>
  )
}

function DesenhoQuadro(): ReactNode {
  return (
    <>
      <rect
        x="20"
        y="30"
        width="480"
        height="170"
        rx="14"
        fill="#1f3b2d"
        stroke="#8a5a1f"
        strokeWidth="6"
      />
      <text
        x="56"
        y="90"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="34"
        fill="#f4f1e8"
      >
        1
      </text>
      <text
        x="152"
        y="90"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="34"
        fill="#f4f1e8"
      >
        2
      </text>
      <text
        x="248"
        y="90"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="34"
        fill="#f4f1e8"
      >
        3
      </text>
      <text
        x="344"
        y="90"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="34"
        fill="#f4f1e8"
      >
        4
      </text>
      <text
        x="440"
        y="90"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="34"
        fill="#f4f1e8"
      >
        5
      </text>
      <text
        x="56"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="34"
        fill="#f4f1e8"
      >
        6
      </text>
      <text
        x="152"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="34"
        fill="#f4f1e8"
      >
        7
      </text>
      <text
        x="248"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="34"
        fill="#f4f1e8"
      >
        8
      </text>
      <text
        x="344"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="34"
        fill="#f4f1e8"
      >
        9
      </text>
      <text
        x="440"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="34"
        fill="#f4f1e8"
      >
        10
      </text>
      <text
        x="260"
        y="236"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        apaga dois, escreve a diferença
      </text>
      <text
        x="260"
        y="270"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        até sobrar um número
      </text>
    </>
  )
}

function DesenhoSequencia(): ReactNode {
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
        a sequência continua do mesmo jeito
      </text>
      <rect
        x="30"
        y="70"
        width="70"
        height="64"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="65"
        y="112"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#0f1a33"
      >
        2
      </text>
      <text
        x="65"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        1º
      </text>
      <rect
        x="116"
        y="70"
        width="70"
        height="64"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="151"
        y="112"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#0f1a33"
      >
        5
      </text>
      <text
        x="151"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        2º
      </text>
      <rect
        x="202"
        y="70"
        width="70"
        height="64"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="237"
        y="112"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#0f1a33"
      >
        10
      </text>
      <text
        x="237"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        3º
      </text>
      <rect
        x="288"
        y="70"
        width="70"
        height="64"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="323"
        y="112"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#0f1a33"
      >
        17
      </text>
      <text
        x="323"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        4º
      </text>
      <rect
        x="374"
        y="70"
        width="70"
        height="64"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="409"
        y="112"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#0f1a33"
      >
        26
      </text>
      <text
        x="409"
        y="160"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        5º
      </text>
      <text
        x="475"
        y="110"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#46536e"
      >
        …
      </text>
      <rect
        x="160"
        y="200"
        width="200"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="260.0"
        y="234"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        20º termo: ?
      </text>
    </>
  )
}

/** Nenhuma prova atual usa: fica para quem já entregou a questão antiga, que fala de Ana, Bruno e Caio. */
function DesenhoIlha(): ReactNode {
  return (
    <>
      <circle cx="60" cy="52" r="26" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3" />
      <text
        x="60"
        y="96"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        Ana
      </text>
      <rect
        x="110"
        y="28"
        width="380"
        height="50"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="300"
        y="62"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        “Bruno mente.”
      </text>
      <circle cx="60" cy="132" r="26" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="3" />
      <text
        x="60"
        y="176"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        Bruno
      </text>
      <rect
        x="110"
        y="108"
        width="380"
        height="50"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="300"
        y="142"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        “Caio mente.”
      </text>
      <circle cx="60" cy="212" r="26" fill="#2fbf71" stroke="#0f1a33" strokeWidth="3" />
      <text
        x="60"
        y="256"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        Caio
      </text>
      <rect
        x="110"
        y="188"
        width="380"
        height="50"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <text
        x="300"
        y="222"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        “Ana e Bruno mentem.”
      </text>
      <text
        x="300"
        y="294"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="17"
        fill="#46536e"
      >
        cada um sempre diz a verdade ou sempre mente
      </text>
    </>
  )
}

function DesenhoCubo(): ReactNode {
  return (
    <>
      <rect
        x="130"
        y="216"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="130"
        y="182"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="130"
        y="148"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="130"
        y="114"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="164"
        y="216"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="164"
        y="182"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="164"
        y="148"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="164"
        y="114"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="198"
        y="216"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="198"
        y="182"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="198"
        y="148"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="198"
        y="114"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="232"
        y="216"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="232"
        y="182"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="232"
        y="148"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <rect
        x="232"
        y="114"
        width="34"
        height="34"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      />
      <path d="M130 114 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M148 102 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M166 90 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M184 78 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M164 114 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M182 102 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M200 90 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M218 78 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M198 114 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M216 102 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M234 90 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M252 78 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M232 114 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M250 102 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M268 90 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M286 78 l18 -12 h34 l-18 12 z" fill="#dbe6fd" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M266 216 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M284 204 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M302 192 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M320 180 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M266 182 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M284 170 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M302 158 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M320 146 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M266 148 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M284 136 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M302 124 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M320 112 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M266 114 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M284 102 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M302 90 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <path d="M320 78 l18 -12 v34 l-18 12 z" fill="#a9c1f6" stroke="#1b5cf3" strokeWidth="2" />
      <text
        x="372"
        y="90"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        aresta 4 cm
      </text>
      <text
        x="372"
        y="120"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        pintado
      </text>
      <text
        x="372"
        y="142"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        por fora
      </text>
      <text
        x="372"
        y="172"
        textAnchor="start"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        64 cubinhos
      </text>
    </>
  )
}

function DesenhoSomaAlgarismos(): ReactNode {
  return (
    <>
      <rect
        x="110"
        y="50"
        width="90"
        height="110"
        rx="16"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="155"
        y="124"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="48"
        fill="#1b5cf3"
      >
        ?
      </text>
      <rect
        x="220"
        y="50"
        width="90"
        height="110"
        rx="16"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="265"
        y="124"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="48"
        fill="#1b5cf3"
      >
        ?
      </text>
      <rect
        x="330"
        y="50"
        width="90"
        height="110"
        rx="16"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="375"
        y="124"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="48"
        fill="#1b5cf3"
      >
        ?
      </text>
      <text
        x="260"
        y="200"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        números de 1 a 999
      </text>
      <text
        x="260"
        y="244"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#0f1a33"
      >
        soma dos algarismos = 10
      </text>
    </>
  )
}

function DesenhoExtremo(): ReactNode {
  return (
    <>
      <text
        x="260"
        y="44"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        x e y inteiros positivos
      </text>
      <rect
        x="70"
        y="80"
        width="380"
        height="70"
        rx="16"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <text
        x="260"
        y="128"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="34"
        fill="#0f1a33"
      >
        x + 2y = 20
      </text>
      <rect
        x="150"
        y="190"
        width="220"
        height="50"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="260.0"
        y="224"
        textAnchor="middle"
        fontFamily="Baloo 2, sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        maior x · y: ?
      </text>
    </>
  )
}

export const DESENHOS_ARQUITETO_FASE1: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'arf-preco': DesenhoPreco,
  'arf-suco': DesenhoSuco,
  'arf-idades': DesenhoIdades,
  'arf-potencias': DesenhoPotencias,
  'arf-mapa': DesenhoMapa,
  'arf-sombras': DesenhoSombras,
  'arf-poligono': DesenhoPoligono,
  'arf-medias': DesenhoMedias,
  'arf-algarismos': DesenhoAlgarismos,
  'arf-caixa-bolas': DesenhoCaixaBolas,
  'arf-estacionamento': DesenhoEstacionamento,
  'arf-quadrado-meio': DesenhoQuadradoMeio,
  'arf-meias': DesenhoMeias,
  'arf-restos': DesenhoRestos,
  'arf-quadro': DesenhoQuadro,
  'arf-sequencia': DesenhoSequencia,
  'arf-ilha': DesenhoIlha,
  'arf-cubo': DesenhoCubo,
  'arf-soma-algarismos': DesenhoSomaAlgarismos,
  'arf-extremo': DesenhoExtremo,
}
