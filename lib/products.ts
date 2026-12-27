export const HOODIE_PRICE = 65
export const HOODIE_SIZES = ['S', 'M', 'L', 'XL', '2XL'] as const
export type HoodieSize = (typeof HOODIE_SIZES)[number]

export type Hoodie = {
  kind: 'hoodie' | 'pants'
  price: number
  id: string
  color: string
  name: string
  image: string
  /** Light color used for the in-store highlight. */
  glow: string
  logo: 'white' | 'black'
}

const raw: Array<Omit<Hoodie, 'name' | 'price' | 'kind'>> = [
  { id: 'black', color: 'Black', image: '/hoodies/black.webp', glow: '#6b6b70', logo: 'white' },
  { id: 'grey', color: 'Grey', image: '/hoodies/grey.webp', glow: '#a3a3a3', logo: 'white' },
  { id: 'yellow', color: 'Yellow', image: '/hoodies/yellow.webp', glow: '#f1e07a', logo: 'black' },
  { id: 'navy', color: 'Navy', image: '/hoodies/navy.webp', glow: '#3a3fb0', logo: 'white' },
  {
    id: 'royal-blue',
    color: 'Royal Blue',
    image: '/hoodies/royal-blue.webp',
    glow: '#2347f0',
    logo: 'white',
  },
  { id: 'red', color: 'Red', image: '/hoodies/red.webp', glow: '#e3112f', logo: 'black' },
  { id: 'tan', color: 'Tan', image: '/hoodies/tan.webp', glow: '#cdb08a', logo: 'black' },
  { id: 'cream', color: 'Cream', image: '/hoodies/cream.webp', glow: '#efe7d6', logo: 'black' },
  { id: 'burgundy', color: 'Burgundy', image: '/hoodies/burgundy.webp', glow: '#b0183f', logo: 'black' },
]

export const HOODIES: Hoodie[] = raw.map((h) => ({
  ...h,
  kind: 'hoodie',
  price: HOODIE_PRICE,
  name: `${h.color} Hoodie`,
}))

export const PANTS: Hoodie[] = raw.map((h) => ({
  ...h,
  kind: 'pants',
  id: 'pants-' + h.id,
  price: 45,
  image: '/sweatpants/' + h.id + '.webp',
  name: h.color + ' Sweatpants',
  logo: h.id === 'black' ? 'white' : 'black',
}))

export const PRODUCTS_BY_ID = new Map([...HOODIES, ...PANTS].map((h) => [h.id, h]))

export function describeHoodie(h: Hoodie) {
  if (h.kind === 'pants')
    return 'Relaxed sweatpants with a gathered elastic waistband, inset side pockets, an ES monogram on the left thigh and straight, open hems.'
  return `Excelsior Sportswear pullover hoodie in ${h.color.toLowerCase()}, with the ES mark embroidered in ${h.logo} on the left chest. Crossover hood, side-entry pockets, dropped shoulders, and ribbed cuffs and hem.`
}

export const formatPrice = (amount: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(
    amount,
  )
