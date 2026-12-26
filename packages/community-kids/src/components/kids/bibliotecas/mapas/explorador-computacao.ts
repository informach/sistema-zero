import {
  Bell,
  Bird,
  Hash,
  Lightbulb,
  Mail,
  Map as Mapa,
  Music,
  Music2,
  Package,
  Pointer,
  Printer,
  Route,
  School,
  Search,
  Share2,
  Sparkles,
  Tablet,
  TrainFront,
} from 'lucide-react'
import type { MapasDaMateria } from './tipos'

export default {
  basico: {
    lugares: [
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.5"><rect x="44" y="55" width="14" height="40" rx="3" fill="#b46a4f"/><path d="M7 65V34C7 -2 51 -2 51 34V65Z" fill="#933354" stroke="none" stroke-width="0"/><path d="M27 7H71Q94 7 94 34V65H51V34Q51 8 27 7Z" fill="#fe5963" stroke="none" stroke-width="0"/><path d="M68 42V1H91V17H69" fill="#ffc02e" stroke="none" stroke-width="0"/><ellipse cx="68" cy="43" rx="5" ry="5" fill="#ffd38d"/><path d="M57 26V35" fill="none" stroke="#ffaca9" stroke-width="4"/></g><g transform="translate(-6 30) scale(0.65)" ><g stroke="#172845" stroke-width="4"><rect x="5" y="18" width="90" height="66" rx="9" fill="#fffaf4"/><path d="M10 76L49 45L90 76" fill="#ffeace" stroke="none" stroke-width="0"/><path d="M7 25L43 54Q50 60 57 54L93 25" fill="#fff" stroke="none" stroke-width="0"/><ellipse cx="50" cy="54" rx="12" ry="12" fill="#f45858"/><ellipse cx="50" cy="54" rx="5" ry="5" fill="#ffc02e"/></g></g>',
        paradas: [{ jogo: 1, icone: Mail }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.5"><path d="M3 20L32 6L65 18L96 6V79L65 94L32 81L3 94Z" fill="#f9ffe5" stroke="none" stroke-width="0"/><path d="M32 6L65 18V94L32 81Z" fill="#c7ec95" stroke="none" stroke-width="0"/><path d="M6 38L32 51L65 37L93 24V37L65 50L32 64L6 51Z" fill="#7bcefa" stroke="none" stroke-width="0"/><path d="M59 71Q27 32 43 15C61 -4 90 12 81 36Q74 53 59 71Z" fill="#f45858" stroke="none" stroke-width="0"/><ellipse cx="60" cy="29" rx="9" ry="9" fill="#fff"/></g>',
        paradas: [{ jogo: 2, icone: Mapa }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.6"><rect x="23" y="6" width="54" height="40" rx="3" fill="#fff"/><rect x="4" y="29" width="92" height="47" rx="9" fill="#8098c7"/><rect x="4" y="29" width="92" height="28" rx="8" fill="#cbdcf9"/><ellipse cx="80" cy="43" rx="4" ry="4" fill="#42ce91"/><rect x="15" y="53" width="70" height="14" rx="4" fill="#293d66"/><rect x="22" y="60" width="56" height="36" rx="3" fill="#fff"/></g><g transform="translate(33 61) scale(0.34)" ><g stroke="#172845" stroke-width="4"><path d="M50 8L64 34L94 39L72 61L76 91L50 77L24 91L28 61L6 39L36 34Z" fill="#ffc02e" stroke="none" stroke-width="0"/></g></g><g transform="translate(53 53) scale(0.59)" ><g stroke="#172845" stroke-width="3"><path d="M7 55L14 27Q15 22 23 22H54Q61 22 66 32L76 49L91 53Q96 55 96 63V75H4V61Z" fill="#ff674d" stroke="none" stroke-width="0"/><path d="M19 47L24 31H39V47ZM48 31H56L66 47H48Z" fill="#bde8ff" stroke="none" stroke-width="0"/><ellipse cx="25" cy="76" rx="13" ry="13" fill="#293d66"/><ellipse cx="74" cy="76" rx="13" ry="13" fill="#293d66"/><ellipse cx="25" cy="76" rx="6" ry="6" fill="#fff"/><ellipse cx="74" cy="76" rx="6" ry="6" fill="#fff"/><ellipse cx="88" cy="61" rx="4" ry="4" fill="#ffc02e"/></g></g>',
        paradas: [{ jogo: 3, icone: Printer }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.7"><rect x="43" y="67" width="15" height="23" rx="2" fill="#92a6dc"/><rect x="25" y="87" width="50" height="7" rx="3" fill="#a0b4e4"/><rect x="3" y="9" width="94" height="66" rx="9" fill="#494484"/><rect x="10" y="16" width="80" height="49" rx="4" fill="#85e1ff"/><path d="M39 31L29 41L39 51M61 31L71 41L61 51M55 27L45 55" fill="none" stroke="#293d66" stroke-width="5"/></g>',
        paradas: [{ jogo: 4, icone: Pointer }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3"><rect x="4" y="46" width="92" height="46" rx="3" fill="#ffefbc"/><rect x="30" y="34" width="40" height="58" rx="2" fill="#ffc02e"/><rect x="40" y="66" width="20" height="26" rx="2" fill="#a0593a"/><path d="M3 46L14 32H86L97 46Z" fill="#f45858" stroke="none" stroke-width="0"/><path d="M50 24V2" fill="none" stroke="#172845" stroke-width="3"/><path d="M51 2H73L66 8L73 15H51Z" fill="#f45858" stroke="none" stroke-width="0"/><path d="M19 45L50 18L81 45Z" fill="#f45858" stroke="none" stroke-width="0"/><ellipse cx="50" cy="46" rx="11" ry="11" fill="#fff"/><path d="M50 40V46H55" fill="none" stroke="#172845" stroke-width="2.5"/><rect x="11" y="56" width="12" height="19" rx="2" fill="#6cd9f3"/><rect x="77" y="56" width="12" height="19" rx="2" fill="#6cd9f3"/></g><g transform="translate(54 50) scale(0.57)" ><g stroke="#172845" stroke-width="3"><path d="M25 58L1 50L14 74Q44 100 71 73Q91 52 78 31Q56 5 36 34Z" fill="#2ba8ff" stroke="none" stroke-width="0"/><path d="M81 35L98 44L81 49Z" fill="#ffb623" stroke="none" stroke-width="0"/><ellipse cx="65" cy="36" rx="4" ry="4" fill="#172845"/><path d="M16 65Q39 31 54 57Q44 81 16 65Z" fill="#7decff" stroke="none" stroke-width="0"/><path d="M43 83L39 93M55 82L54 93" fill="none" stroke="#172845" stroke-width="4"/></g></g>',
        paradas: [{ jogo: 5, icone: School }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3"><rect x="7" y="53" width="86" height="38" rx="6" fill="#e9a05c"/><rect x="6" y="69" width="88" height="9" rx="3" fill="#ffe4ad"/><rect x="24" y="24" width="8" height="26" rx="2" fill="#6cd9f3"/><path d="M28 2q-15 21 0 21q15 0 0 -21" fill="#ffc02e" stroke="none" stroke-width="0"/><rect x="46" y="24" width="8" height="26" rx="2" fill="#6cd9f3"/><path d="M50 2q-15 21 0 21q15 0 0 -21" fill="#ffc02e" stroke="none" stroke-width="0"/><rect x="68" y="24" width="8" height="26" rx="2" fill="#6cd9f3"/><path d="M72 2q-15 21 0 21q15 0 0 -21" fill="#ffc02e" stroke="none" stroke-width="0"/><path d="M5 53Q5 44 15 44H85Q95 44 95 53V61Q84 76 74 61Q62 76 51 61Q40 76 29 61Q19 76 5 61Z" fill="#ff87b2" stroke="none" stroke-width="0"/></g><g transform="translate(64 17) scale(0.82)" ><g stroke="#172845" stroke-width="4"><path d="M37 60V18C37 1 63 1 63 18V60A20 20 0 1 1 37 60Z" fill="#fff" stroke="none" stroke-width="0"/><path d="M50 74V37" fill="none" stroke="#f45858" stroke-width="10"/><ellipse cx="50" cy="74" rx="13" ry="13" fill="#f45858"/><rect x="70" y="16" width="12" height="1" rx="1" fill="#293d66"/><rect x="70" y="27" width="6" height="1" rx="1" fill="#293d66"/><rect x="70" y="38" width="12" height="1" rx="1" fill="#293d66"/><rect x="70" y="49" width="6" height="1" rx="1" fill="#293d66"/></g></g>',
        paradas: [{ jogo: 6, icone: Hash }],
      },
    ],
  },
  intermediario: {
    lugares: [
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.6"><rect x="8" y="18" width="42" height="52" rx="6" fill="#f45858"/><rect x="16" y="26" width="23" height="20" rx="4" fill="#dff8ff"/><rect x="2" y="10" width="55" height="12" rx="5" fill="#ffc02e"/><rect x="67" y="22" width="12" height="29" rx="2" fill="#293d66"/><rect x="61" y="17" width="24" height="9" rx="3" fill="#f45858"/><rect x="46" y="41" width="44" height="29" rx="8" fill="#209be9"/><rect x="4" y="63" width="90" height="11" rx="4" fill="#ffc02e"/><rect x="80" y="39" width="12" height="27" rx="4" fill="#63d8ed"/><ellipse cx="92" cy="46" rx="7" ry="7" fill="#ffe173"/><path d="M55 47V59" fill="none" stroke="#fff" stroke-width="3"/></g><g stroke="#172845" stroke-width="3.7"><ellipse cx="24" cy="80" rx="14" ry="14" fill="#385273"/><ellipse cx="24" cy="80" rx="7" ry="7" fill="#6cd9f3"/></g><g stroke="#172845" stroke-width="3.7"><ellipse cx="62" cy="80" rx="14" ry="14" fill="#385273"/><ellipse cx="62" cy="80" rx="7" ry="7" fill="#6cd9f3"/></g><path d="M24 80H62" fill="none" stroke="#f5ac3a" stroke-width="5"/>',
        paradas: [{ jogo: 1, icone: TrainFront }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g transform="translate(0 0) scale(1)" ><g stroke="#172845" stroke-width="3.3"><path d="M37 72L35 90 M63 72L65 90" fill="none" stroke="#293d66" stroke-width="10"/><rect x="24" y="43" width="52" height="36" rx="11" fill="#8565eb"/><rect x="36" y="55" width="28" height="14" rx="5" fill="#fff"/><ellipse cx="50" cy="62" rx="4" ry="4" fill="#f45858"/><path d="M50 17V7" fill="none" stroke="#293d66" stroke-width="4"/><ellipse cx="50" cy="5" rx="5" ry="5" fill="#ffb623"/><rect x="11" y="17" width="78" height="26" rx="9" fill="#6cd9f3"/><rect x="17" y="12" width="66" height="37" rx="12" fill="#ac9af9"/><rect x="23" y="18" width="54" height="25" rx="10" fill="#172845"/><ellipse cx="38" cy="29" rx="4" ry="4" fill="#65f4f3"/><ellipse cx="62" cy="29" rx="4" ry="4" fill="#65f4f3"/><path d="M46 34Q50 38 54 34" fill="none" stroke="#fff" stroke-width="2"/></g><g stroke="#172845" stroke-width="3"><path d="M22 55L12 72M77 55L91 46L95 26" fill="none" stroke="#293d66" stroke-width="9"/><ellipse cx="12" cy="72" rx="8" ry="8" fill="#ffc02e"/><ellipse cx="95" cy="26" rx="8" ry="8" fill="#ffc02e"/></g></g>',
        paradas: [{ jogo: 2, icone: Music }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.5"><path d="M9 36L23 14H77L91 36L76 71H24Z" fill="#9d503a" stroke="none" stroke-width="0"/><path d="M9 36H91V86H9Z" fill="#f6aa55" stroke="none" stroke-width="0"/><rect x="3" y="34" width="94" height="11" rx="3" fill="#ffda83"/><rect x="37" y="56" width="26" height="10" rx="4" fill="#fff5d2"/></g><g transform="translate(21 -12) scale(0.58)" ><g stroke="#172845" stroke-width="3"><ellipse cx="50" cy="50" rx="40" ry="40" fill="#f45858"/><path d="M13 34Q44 20 79 78Q61 94 36 87Q42 51 13 34" fill="#ffc02e" stroke="none" stroke-width="0"/><path d="M41 11Q85 7 90 49Q75 36 41 11" fill="#6cd9f3" stroke="none" stroke-width="0"/><ellipse cx="43" cy="34" rx="8" ry="8" fill="#fff"/></g></g>',
        paradas: [{ jogo: 3, icone: Package }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.5"><rect x="15" y="4" width="70" height="92" rx="12" fill="#586fa4"/><rect x="23" y="10" width="54" height="80" rx="9" fill="#2f3f6e"/><ellipse cx="50" cy="26" rx="10" ry="10" fill="#6cd9f3"/><ellipse cx="50" cy="62" rx="22" ry="22" fill="#ffc02e"/><ellipse cx="50" cy="62" rx="10" ry="10" fill="#293d66"/><ellipse cx="50" cy="62" rx="4" ry="4" fill="#fff"/></g><path d="M90 44Q105 62 90 79M10 44Q-5 62 10 79" fill="none" stroke="#178dd0" stroke-width="5"/><g transform="translate(-10 37) scale(0.66)" ><g stroke="#172845" stroke-width="4"><rect x="30" y="5" width="40" height="61" rx="19" fill="#ff8eae"/><path d="M19 43Q19 77 50 77Q81 77 81 43M50 77V93M30 94H70" fill="none" stroke="#293d66" stroke-width="6"/><path d="M32 25H44M32 37H44M68 25H56M68 37H56" fill="none" stroke="#293d66" stroke-width="3"/></g></g>',
        paradas: [{ jogo: 4, icone: Music2 }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.7"><rect x="16" y="4" width="68" height="75" rx="7" fill="#fff0c5"/><rect x="6" y="36" width="88" height="54" rx="6" fill="#ffbd41"/><path d="M7 41L50 73L93 41V87H7Z" fill="#ff797d" stroke="none" stroke-width="0"/></g><g transform="translate(26 3) scale(0.48)" ><g stroke="#172845" stroke-width="4"><path d="M50 8L64 34L94 39L72 61L76 91L50 77L24 91L28 61L6 39L36 34Z" fill="#ffc02e" stroke="none" stroke-width="0"/></g></g>',
        paradas: [{ jogo: 5, icone: Mail }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="4"><path d="M50 3Q64 16 91 17V47Q88 79 50 96Q12 79 9 47V17Q33 15 50 3Z" fill="#48d3ad" stroke="none" stroke-width="0"/><path d="M50 14Q66 25 80 26V48Q77 71 50 83Q23 71 20 48V26Q38 24 50 14Z" fill="#16aa72" stroke="none" stroke-width="0"/><path d="M33 47L45 59L68 34" fill="none" stroke="#fff" stroke-width="9"/></g>',
        paradas: [{ jogo: 6, icone: Tablet }],
      },
    ],
  },
  avancado: {
    lugares: [
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="4"><ellipse cx="50" cy="83" rx="12" ry="12" fill="#ed8053"/><ellipse cx="50" cy="12" rx="8" ry="8" fill="#e49717"/><path d="M10 74Q22 63 22 43C22 4 78 4 78 43Q78 63 90 74V81H10Z" fill="#ffc02e" stroke="none" stroke-width="0"/><rect x="6" y="71" width="88" height="12" rx="6" fill="#ffdf63"/></g><path d="M34 47Q34 31 47 28" fill="none" stroke="#fffbcc" stroke-width="7"/><path d="M8 21L1 33M92 21L99 33" fill="none" stroke="#293d66" stroke-width="4"/>',
        paradas: [{ jogo: 1, icone: Bell }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g transform="translate(0 0) scale(1)" ><g stroke="#172845" stroke-width="3.3"><path d="M37 72L35 90 M63 72L65 90" fill="none" stroke="#293d66" stroke-width="10"/><rect x="24" y="43" width="52" height="36" rx="11" fill="#8565eb"/><rect x="36" y="55" width="28" height="14" rx="5" fill="#fff"/><ellipse cx="50" cy="62" rx="4" ry="4" fill="#f45858"/><path d="M50 17V7" fill="none" stroke="#293d66" stroke-width="4"/><ellipse cx="50" cy="5" rx="5" ry="5" fill="#ffb623"/><rect x="11" y="17" width="78" height="26" rx="9" fill="#6cd9f3"/><rect x="17" y="12" width="66" height="37" rx="12" fill="#ac9af9"/><rect x="23" y="18" width="54" height="25" rx="10" fill="#172845"/><ellipse cx="38" cy="29" rx="4" ry="4" fill="#65f4f3"/><ellipse cx="62" cy="29" rx="4" ry="4" fill="#65f4f3"/><path d="M46 34Q50 38 54 34" fill="none" stroke="#fff" stroke-width="2"/></g><g stroke="#172845" stroke-width="3"><path d="M22 55L12 72M77 55L91 46L95 26" fill="none" stroke="#293d66" stroke-width="9"/><ellipse cx="12" cy="72" rx="8" ry="8" fill="#ffc02e"/><ellipse cx="95" cy="26" rx="8" ry="8" fill="#ffc02e"/></g></g><g transform="translate(55 51) scale(0.54)" ><g stroke="#172845" stroke-width="4"><ellipse cx="50" cy="83" rx="12" ry="12" fill="#ed8053"/><ellipse cx="50" cy="12" rx="8" ry="8" fill="#e49717"/><path d="M10 74Q22 63 22 43C22 4 78 4 78 43Q78 63 90 74V81H10Z" fill="#ffc02e" stroke="none" stroke-width="0"/><rect x="6" y="71" width="88" height="12" rx="6" fill="#ffdf63"/></g><path d="M34 47Q34 31 47 28" fill="none" stroke="#fffbcc" stroke-width="7"/><path d="M8 21L1 33M92 21L99 33" fill="none" stroke="#293d66" stroke-width="4"/></g>',
        paradas: [{ jogo: 2, icone: Route }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3"><path d="M34 48L1 89L32 80Q71 90 68 54L64 25Z" fill="#1d3455" stroke="none" stroke-width="0"/><path d="M32 73Q50 94 67 69L65 41L35 48Z" fill="#ffce59" stroke="none" stroke-width="0"/><ellipse cx="44" cy="34" rx="27" ry="27" fill="#203552"/><ellipse cx="51" cy="36" rx="19" ry="21" fill="#fff9e4"/><path d="M55 30Q98 7 99 52Q88 45 55 49Z" fill="#ff9d21" stroke="none" stroke-width="0"/><path d="M86 25Q99 30 99 52L86 47Z" fill="#172845" stroke="none" stroke-width="0"/><path d="M9 70Q12 39 42 51Q39 75 9 70Z" fill="#365581" stroke="none" stroke-width="0"/></g><ellipse cx="45" cy="32" rx="6" ry="6" fill="#172845"/><ellipse cx="47" cy="30" rx="2" ry="2" fill="#fff"/><path d="M39 82L36 89M54 83L52 89" fill="none" stroke="#c97512" stroke-width="5"/>',
        paradas: [{ jogo: 3, icone: Bird }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.6"><path d="M62 62L91 91" fill="none" stroke="#244670" stroke-width="20"/><path d="M62 62L91 91" fill="none" stroke="#fb7462" stroke-width="12"/><ellipse cx="39" cy="39" rx="36" ry="36" fill="#7a91ed"/><ellipse cx="39" cy="39" rx="27" ry="27" fill="#cefcff"/></g><path d="M22 42Q20 25 37 23" fill="none" stroke="#fff" stroke-width="6"/>',
        paradas: [{ jogo: 4, icone: Search }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.5"><rect x="6" y="10" width="88" height="79" rx="10" fill="#fdfaff"/><rect x="13" y="18" width="74" height="54" rx="6" fill="#9ae3ff"/><path d="M14 62L33 39L47 56L59 48L86 71H14" fill="#3fb88a" stroke="none" stroke-width="0"/><ellipse cx="66" cy="34" rx="8" ry="8" fill="#ffc02e"/></g><g transform="translate(56 56) scale(0.5)" ><g stroke="#172845" stroke-width="4"><path d="M50 3Q64 16 91 17V47Q88 79 50 96Q12 79 9 47V17Q33 15 50 3Z" fill="#48d3ad" stroke="none" stroke-width="0"/><path d="M50 14Q66 25 80 26V48Q77 71 50 83Q23 71 20 48V26Q38 24 50 14Z" fill="#16aa72" stroke="none" stroke-width="0"/><path d="M33 47L45 59L68 34" fill="none" stroke="#fff" stroke-width="9"/></g></g>',
        paradas: [{ jogo: 5, icone: Share2 }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.5"><path d="M5 42L50 5L95 42V90H5Z" fill="#ff546b" stroke="none" stroke-width="0"/><path d="M23 42L50 5L77 42V90H23Z" fill="#fff4dc" stroke="none" stroke-width="0"/><path d="M39 42L50 5L61 42V90H39Z" fill="#a249be" stroke="none" stroke-width="0"/><rect x="1" y="39" width="98" height="12" rx="6" fill="#ffc02e"/><rect x="2" y="84" width="96" height="10" rx="5" fill="#dd5b7b"/></g><g transform="translate(26 40) scale(0.5)" ><g stroke="#172845" stroke-width="4"><path d="M50 8L64 34L94 39L72 61L76 91L50 77L24 91L28 61L6 39L36 34Z" fill="#ffc02e" stroke="none" stroke-width="0"/></g></g>',
        paradas: [{ jogo: 6, icone: Lightbulb }],
      },
      {
        marco: 'proprio',
        desenho:
          '<g stroke="#172845" stroke-width="3.7"><rect x="43" y="67" width="15" height="23" rx="2" fill="#92a6dc"/><rect x="25" y="87" width="50" height="7" rx="3" fill="#a0b4e4"/><rect x="3" y="9" width="94" height="66" rx="9" fill="#494484"/><rect x="10" y="16" width="80" height="49" rx="4" fill="#85e1ff"/><path d="M39 31L29 41L39 51M61 31L71 41L61 51M55 27L45 55" fill="none" stroke="#293d66" stroke-width="5"/></g><g transform="translate(24 14) scale(0.52)" ><g stroke="#172845" stroke-width="3"><path d="M34 48L1 89L32 80Q71 90 68 54L64 25Z" fill="#2764ed" stroke="none" stroke-width="0"/><path d="M32 73Q50 94 67 69L65 41L35 48Z" fill="#ffc02e" stroke="none" stroke-width="0"/><ellipse cx="44" cy="34" rx="27" ry="27" fill="#239fe3"/><ellipse cx="51" cy="36" rx="19" ry="21" fill="#fff9e4"/><path d="M56 36Q87 26 81 59L65 49L55 55Z" fill="#26375d" stroke="none" stroke-width="0"/><path d="M9 70Q12 39 42 51Q39 75 9 70Z" fill="#2b60c9" stroke="none" stroke-width="0"/></g><ellipse cx="45" cy="32" rx="6" ry="6" fill="#172845"/><ellipse cx="47" cy="30" rx="2" ry="2" fill="#fff"/><path d="M39 82L36 89M54 83L52 89" fill="none" stroke="#c97512" stroke-width="5"/></g>',
        paradas: [{ jogo: 7, icone: Sparkles }],
      },
    ],
  },
} satisfies MapasDaMateria
