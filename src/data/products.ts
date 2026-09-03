/**
 * The ALSOO.™ range.
 *
 * Structure: five *functions* (what's in it) × three *flavours* × two
 * *formats* (how you make it). A "product" on this site is one function in one
 * format — e.g. Coffee + Collagen, Pre-Mixed Frozen — available in all three
 * flavours. That mirrors how the packaging is actually printed.
 *
 * Prices are deliberately absent: the range is sold through Ecwid, which owns
 * pricing and stock. See src/config/site.ts.
 */

export type FormatId = 'premixed' | 'powder'
export type FlavourId = 'original' | 'vanilla' | 'mocha'
export type FunctionId =
  | 'collagen'
  | 'whey'
  | 'collagen-ii'
  | 'plant-protein'
  | 'decaf'

export interface Flavour {
  id: FlavourId
  name: string
  shortName: string
  note: string
}

export interface Format {
  id: FormatId
  name: string
  shortName: string
  steps: [string, string, string]
  summary: string
  detail: string
  keepIt: string
  image: string
  rangeImage: string
  tint: string
}

export interface ProductFunction {
  id: FunctionId
  name: string
  shortName: string
  accent: string
  /** Softened accent for large fills and card washes. */
  wash: string
  claim: string | null
  headline: string
  blurb: string
  bestFor: string
  inThere: Array<string>
}

export interface Product {
  slug: string
  functionId: FunctionId
  formatId: FormatId
}

export const flavours: Array<Flavour> = [
  {
    id: 'original',
    name: 'Original Café Latte',
    shortName: 'Original',
    note: 'Smooth espresso and milk. The one you order without thinking.',
  },
  {
    id: 'vanilla',
    name: 'Vanilla Latte',
    shortName: 'Vanilla',
    note: 'Rounded and slightly sweet, with real vanilla warmth.',
  },
  {
    id: 'mocha',
    name: 'Mocha Latte',
    shortName: 'Mocha',
    note: 'Cocoa meets coffee. The closest thing to a treat.',
  },
]

export const formats: Array<Format> = [
  {
    id: 'premixed',
    name: 'Pre-Mixed Frozen',
    shortName: 'Pre-mixed',
    steps: ['Defrost', 'Shake', 'Enjoy'],
    summary: 'Made up, frozen solid, ready when you are.',
    detail:
      'We mix the coffee, milk and function for you, then freeze it in the flask. Move one to the fridge the night before — or leave it on the counter for a couple of hours — give it a good shake, and drink it cold. Nothing to measure, nothing to add.',
    keepIt: 'Keep frozen. Once defrosted, enjoy within 24 hours.',
    image: '/images/packshots/premixed/collagen-original.webp',
    rangeImage: '/images/range/premixed-full-range.webp',
    tint: 'var(--sand)',
  },
  {
    id: 'powder',
    name: 'Powder Add-Water',
    shortName: 'Powder',
    steps: ['Fill', 'Shake', 'Go'],
    summary: 'Everything already inside. Just add cold water.',
    detail:
      'The coffee, the milk powder and the function are already portioned in the flask. Fill it to the line with cold water, screw the lid back on, shake for about ten seconds and it is a café-style iced latte. No fridge, no blender, no barista.',
    keepIt: 'Store in the cupboard. Shake with cold water and drink straight away.',
    image: '/images/packshots/powder/collagen-original.webp',
    rangeImage: '/images/range/powder-full-range.webp',
    tint: 'var(--mist)',
  },
]

export const productFunctions: Array<ProductFunction> = [
  {
    id: 'collagen',
    name: 'Coffee + Collagen',
    shortName: 'Collagen',
    accent: '#C4866B',
    wash: '#F4E3D9',
    claim: '10 g collagen',
    headline: 'Your morning coffee, quietly doing more.',
    blurb:
      'Ten grams of collagen peptides stirred into a proper café latte. It dissolves completely, so it tastes like coffee and nothing else — which is rather the point.',
    bestFor: 'The everyday cup you were already going to drink.',
    inThere: ['Espresso-roast coffee', '10 g collagen peptides', 'Milk', 'A little cane sugar'],
  },
  {
    id: 'whey',
    name: 'Coffee + Whey',
    shortName: 'Whey',
    accent: '#2B4257',
    wash: '#DDE4EA',
    claim: '20 g protein',
    headline: 'Twenty grams of protein that tastes like a latte.',
    blurb:
      'A full serving of whey protein, blended so it pours smooth rather than chalky. It is the flask that comes with you to the gym and comes back empty.',
    bestFor: 'Straight after training, or breakfast you can carry.',
    inThere: ['Espresso-roast coffee', '20 g whey protein', 'Milk', 'A little cane sugar'],
  },
  {
    id: 'collagen-ii',
    name: 'Coffee + Collagen II',
    shortName: 'Collagen II',
    accent: '#4E7E7C',
    wash: '#DCE8E6',
    claim: 'Type II collagen',
    headline: 'For the mornings your knees have opinions about.',
    blurb:
      'Type II collagen, the kind associated with joints and cartilage, in the same smooth latte base. Same ritual, different job.',
    bestFor: 'Runners, cyclists, padel addicts and anyone over thirty-five.',
    inThere: ['Espresso-roast coffee', 'Type II collagen', 'Milk', 'A little cane sugar'],
  },
  {
    id: 'plant-protein',
    name: 'Coffee + Plant Protein',
    shortName: 'Plant Protein',
    accent: '#6E7639',
    wash: '#E4E6D4',
    claim: 'Dairy-free',
    headline: 'Plant protein, no compromise on the coffee.',
    blurb:
      'A dairy-free blend built to avoid the two usual plant-protein problems: grit and aftertaste. It is creamy, it is cold, and it happens to be vegan.',
    bestFor: 'Dairy-free households and anyone cutting back.',
    inThere: ['Espresso-roast coffee', 'Plant protein blend', 'Plant-based milk', 'A little cane sugar'],
  },
  {
    id: 'decaf',
    name: 'Decaf Iced Coffee',
    shortName: 'Decaf',
    accent: '#8E82B6',
    wash: '#E6E2F0',
    claim: 'No caffeine',
    headline: 'All of the café. None of the 3 a.m.',
    blurb:
      'Swiss-water decaffeinated coffee in the same latte base, so an afternoon craving does not have to cost you a night of sleep.',
    bestFor: 'Late afternoons, pregnancy, and people who just like coffee.',
    inThere: ['Swiss-water decaf coffee', 'Milk', 'A little cane sugar'],
  },
]

/**
 * `14_decaf_vanilla.webp` arrived as a zero-byte file in both format folders of
 * the supplied asset archive, so Decaf Vanilla falls back to the Decaf Original
 * packshot. Drop the real files in at the paths below and this resolves itself.
 */
const MISSING_PACKSHOTS = new Set(['decaf-vanilla'])

export function packshot(
  functionId: FunctionId,
  formatId: FormatId,
  flavourId: FlavourId,
): string {
  const key = `${functionId}-${flavourId}`
  const name = MISSING_PACKSHOTS.has(key) ? `${functionId}-original` : key
  return `/images/packshots/${formatId}/${name}.webp`
}

export const products: Array<Product> = productFunctions.flatMap((fn) =>
  formats.map((format) => ({
    slug: `${fn.id}-${format.id}`,
    functionId: fn.id,
    formatId: format.id,
  })),
)

export function getFunction(id: FunctionId): ProductFunction {
  const found = productFunctions.find((fn) => fn.id === id)
  if (!found) throw new Error(`Unknown function: ${id}`)
  return found
}

export function getFormat(id: FormatId): Format {
  const found = formats.find((format) => format.id === id)
  if (!found) throw new Error(`Unknown format: ${id}`)
  return found
}

export function getProduct(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug)
}

export function productName(product: Product): string {
  return `${getFunction(product.functionId).name} — ${getFormat(product.formatId).name}`
}

export interface Bundle {
  slug: string
  name: string
  kicker: string
  description: string
  contents: Array<string>
  image: string
}

export const bundles: Array<Bundle> = [
  {
    slug: 'discovery',
    name: 'The Full Function',
    kicker: 'Try everything once',
    description:
      'One of each function so you can work out which one actually fits your morning before committing to a favourite.',
    contents: ['All five functions', 'Mixed flavours', 'Both formats represented'],
    image: '/images/bundles/discovery.webp',
  },
  {
    slug: 'everyday-duo',
    name: 'The Everyday Duo',
    kicker: 'One of each format',
    description:
      'A pre-mixed frozen flask and a powder flask side by side. The easiest way to find out whether you are a defrost person or a shake-it person.',
    contents: ['1 × Pre-Mixed Frozen', '1 × Powder Add-Water', 'Same flavour, so it is a fair fight'],
    image: '/images/bundles/everyday-duo.webp',
  },
  {
    slug: 'powder-pantry',
    name: 'The Powder Pantry',
    kicker: 'Stock the cupboard',
    description:
      'A run of powder flasks that live in the cupboard and need nothing but cold water. Built for weeks where you leave the house in a hurry.',
    contents: ['Powder Add-Water only', 'Mix and match functions', 'No fridge space required'],
    image: '/images/bundles/powder-pantry.webp',
  },
  {
    slug: 'collagen-flavours',
    name: 'Collagen, All Three Ways',
    kicker: 'One function, every flavour',
    description:
      'Original, Vanilla and Mocha of the same collagen powder, for people who have picked their function and now want variety.',
    contents: ['Original Café Latte', 'Vanilla Latte', 'Mocha Latte'],
    image: '/images/bundles/collagen-flavours.webp',
  },
]
