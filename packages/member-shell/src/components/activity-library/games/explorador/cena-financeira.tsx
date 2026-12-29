import {
  ArrowLeftRight,
  Backpack,
  Banknote,
  BookOpen,
  Building2,
  CalendarDays,
  ChartColumnIncreasing,
  ChartNoAxesCombined,
  Coins,
  Factory,
  FileSignature,
  Globe,
  HandCoins,
  IceCreamCone,
  Landmark,
  LockKeyhole,
  type LucideIcon,
  MapPin,
  Megaphone,
  Newspaper,
  Package,
  Palette,
  Pencil,
  Percent,
  PiggyBank,
  ReceiptText,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Smartphone,
  Store,
  Tags,
  Truck,
  Wallet,
} from 'lucide-react'

// Pares de objetos da situação. Não usamos preços, números nem desenhos das alternativas.
const objetos: Record<number, [LucideIcon, LucideIcon]> = {
  1: [Palette, Pencil],
  2: [Smartphone, ArrowLeftRight],
  3: [Megaphone, Pencil],
  4: [CalendarDays, Wallet],
  5: [Truck, Package],
  6: [PiggyBank, Coins],
  7: [Banknote, Percent],
  8: [Tags, Percent],
  9: [CalendarDays, Coins],
  10: [ChartColumnIncreasing, Coins],
  11: [Backpack, CalendarDays],
  12: [ShoppingBasket, Tags],
  13: [Newspaper, Percent],
  14: [Factory, Store],
  15: [ReceiptText, Backpack],
  16: [Search, Wallet],
  17: [FileSignature, Percent],
  18: [BookOpen, Search],
  19: [PiggyBank, CalendarDays],
  20: [Landmark, FileSignature],
  21: [Building2, MapPin],
  22: [ShieldCheck, Coins],
  23: [IceCreamCone, ReceiptText],
  24: [ChartNoAxesCombined, Globe],
  25: [Backpack, LockKeyhole],
  26: [HandCoins, Search],
}

export function CenaFinanceira({ cena, fallback: Icon }: { cena: number; fallback: LucideIcon }) {
  const par = objetos[cena]
  if (!par) return <Icon aria-hidden />
  const [Objeto, Detalhe] = par
  return (
    <span className="ct-cena" aria-hidden="true">
      <svg viewBox="0 0 82 58" fill="none">
        <ellipse cx="39" cy="49" rx="35" ry="5" fill="#0c1939" />
        <path d="M5 34C-2 13 23 1 40 5S78 18 73 35 12 56 5 34" fill="#78e1d1" />
        <circle cx="66" cy="9" r="3" fill="#ffcf58" />
        <path d="M6 6v8M2 10h8" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        <Objeto
          x="11"
          y="6"
          width="43"
          height="43"
          color="#142957"
          fill="#fff9df"
          strokeWidth="1.7"
        />
        <circle cx="61" cy="36" r="18" fill="#ffcd58" stroke="#182754" strokeWidth="3" />
        <Detalhe x="50" y="25" width="22" height="22" color="#142957" strokeWidth="2.3" />
      </svg>
    </span>
  )
}
