const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const brlCompact = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 })

export const money = (v: number | null | undefined) => brl.format(Number(v ?? 0))
export const moneyCompact = (v: number) => brlCompact.format(v)

/** Datas da API chegam como 'yyyy-MM-dd' (LocalDate). Evita deslocamento de fuso. */
export function parseDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const dateBR = (iso: string) => parseDate(iso).toLocaleDateString('pt-BR')
export const monthLabel = (d: Date) =>
  d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')

export function toISODate(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
export const today = () => toISODate(new Date())
export function monthRange(d = new Date()) {
  return {
    start: toISODate(new Date(d.getFullYear(), d.getMonth(), 1)),
    end: toISODate(new Date(d.getFullYear(), d.getMonth() + 1, 0)),
  }
}

/** "Dezembro de 2026" */
export function monthTitle(d: Date) {
  const s = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}
