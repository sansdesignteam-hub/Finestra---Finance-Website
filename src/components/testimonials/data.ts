import albert from '../../assets/img/t-albert.webp'
import gibran from '../../assets/img/t-gibran.webp'
import kaesang from '../../assets/img/t-kaesang.webp'

export type Testimonial = {
  id: string
  name: string
  role: string
  img: string
  quote: string
}

/** The only quote in the Figma file (node 1:5276). */
const FIGMA_QUOTE =
  '“On days when I need extra energy to get through my tasks, this drink is my go-to. It’s refreshing and keeps me alert without making me feel wired”'

/** Order follows Figma: active = 01 Kaesang, next = Albert, previous = Gibran. */
export const TESTIMONIALS: Testimonial[] = [
  { id: 'kaesang', name: 'Kaesang Pangarap', role: 'Product Designer', img: kaesang, quote: FIGMA_QUOTE },
  { id: 'albert', name: 'Albert Stevano', role: 'Product Designer', img: albert, quote: '“Finestra puts my accounts, cards and savings goals in one clear view. I finally know where my money goes, and planning ahead feels easy”' },
  { id: 'gibran', name: 'Pangeran Gibran', role: 'Product Designer', img: gibran, quote: '“Switching to Finestra was my best money move this year. Transfers are instant, the analytics are easy to read and support always replies fast”' },
]
