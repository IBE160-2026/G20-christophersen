export const financialNames = {
  P: 'Kjøpspris med fellesgjeld',
  L: 'Leieinntekt',
  D: 'Driftskostnader',
  J: 'Renter og avdrag',
  Ymin: 'Minste avkastning etter drift',
}

export function plainFinancialText(text: string): string {
  return text.replace(/\b(P|L|D|J|Ymin)\b/g, field => financialNames[field as keyof typeof financialNames].toLowerCase())
}
