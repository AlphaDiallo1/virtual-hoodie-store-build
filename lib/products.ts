export const HOODIE_PRICE = 65
export const HOODIE_SIZES = ['XL', '2XL'] as const
export type HoodieSize = (typeof HOODIE_SIZES)[number]

export type Hoodie = {
  id: string
  color: string
  name: string
  image: string
  /** Light color used for the in-store highlight. */
  glow: string
  logo: 'white' | 'black'
}

const raw: Array<Omit<Hoodie, 'name'>> = [
  { id: 'black', color: 'Black', image: '/hoodies/black.jpg', glow: '#6b6b70', logo: 'white' },
  { id: 'grey', color: 'Grey', image: '/hoodies/grey.jpg', glow: '#a3a3a3', logo: 'white' },
  { id: 'yellow', color: 'Yellow', image: '/hoodies/yellow.jpg', glow: '#f1e07a', logo: 'black' },
  { id: 'navy', color: 'Navy', image: '/hoodies/navy.jpg', glow: '#3a3fb0', logo: 'white' },
  { id: 'royal-blue', color: 'Royal Blue', image: '/hoodies/royal-blue.jpg', glow: '#2347f0', logo: 'white' },
  { id: 'red', color: 'Red', image: '/hoodies/red.jpg', glow: '#e3112f', logo: 'white' },
  { id: 'tan', color: 'Tan', image: '/hoodies/tan.jpg', glow: '#cdb08a', logo: 'black' },
  { id: 'cream', color: 'Cream', image: '/hoodies/cream.jpg', glow: '#efe7d6', logo: 'black' },
  { id: 'burgundy', color: 'Burgundy', image: '/hoodies/burgundy.jpg', glow: '#b0183f', logo: 'black' },
]

export const HOODIES: Hoodie[] = raw.map((h) => ({ ...h, name: `${h.color} Hoodie` }))

export const HOODIES_BY_ID = new Map(HOODIES.map((h) => [h.id, h]))

export function describeHoodie(h: Hoodie) {
  return `Excelsior Sportswear pullover hoodie in ${h.color.toLowerCase()}, with the ES mark embroidered in ${h.logo} on the left chest. Crossover hood, side-entry pockets, dropped shoulders, and ribbed cuffs and hem.`
}

export const formatPrice = (amount: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount)
