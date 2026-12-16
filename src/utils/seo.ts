import type { RouteLocationNormalized } from 'vue-router'
import type { Article } from '../services/articleService'
import { useBlogStore } from '../stores/blog'
import { categoryLabel, categoryPath, plainExcerpt } from './editorial'

// Dominio de producción: las URL canónicas apuntan siempre aquí, también desde las vistas previas.
// Al tener dominio propio, cambiarlo aquí, en api/share.ts, api/sitemap.ts, public/robots.txt e index.html
export const SITE_URL = 'https://turismo-ocio-eg.vercel.app'
// Sufijo corto de los títulos de artículo
const SITE_NAME = 'Turismo y Ocio'
// Nombre completo de la marca: es lo que la gente busca en Google
export const BRAND = 'Turismo y Ocio Guinea Ecuatorial'
const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`

const JSON_LD_ID = 'article-jsonld'

// Ruta única de cada artículo: /{categoría}/{slug}; sin categoría conocida, /post/{slug}
export const articlePath = (article: Pick<Article, 'category' | 'slug'>) =>
  categoryPath(article.category) === '/' ? `/post/${article.slug}` : `/${article.category}/${article.slug}`

const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

const setCanonical = (href: string) => {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.appendChild(el)
  }
  el.href = href
}

const setJsonLd = (json: string | null) => {
  let el = document.getElementById(JSON_LD_ID)
  if (!json) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('script')
    el.id = JSON_LD_ID
    el.setAttribute('type', 'application/ld+json')
    document.head.appendChild(el)
  }
  el.textContent = json
}

interface PageMeta {
  title: string
  description: string
  url: string
  type: 'website' | 'article'
  image?: string
  robots?: string
}

const applyMeta = ({ title, description, url, type, image = DEFAULT_IMAGE, robots }: PageMeta) => {
  document.title = title
  setMeta('name', 'description', description)
  setMeta('name', 'robots', robots ?? 'index, follow, max-image-preview:large')
  setCanonical(url)
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', description)
  setMeta('property', 'og:type', type)
  setMeta('property', 'og:url', url)
  setMeta('property', 'og:image', image)
  setMeta('name', 'twitter:title', title)
  setMeta('name', 'twitter:description', description)
  setMeta('name', 'twitter:image', image)
}

// JSON-LD para los artículos que no traen uno propio en Firestore
const fallbackJsonLd = (article: Article, url: string, description: string) =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': article.category === 'noticias' ? 'NewsArticle' : 'BlogPosting',
    headline: article.title.trim(),
    description,
    image: article.imageUrl || undefined,
    datePublished: article.date || undefined,
    dateModified: article.date || undefined,
    inLanguage: 'es',
    articleSection: categoryLabel(article.category),
    keywords: ['Guinea Ecuatorial', categoryLabel(article.category)],
    contentLocation: { '@type': 'Country', name: 'Guinea Ecuatorial' },
    author: { '@type': 'Organization', name: BRAND, url: `${SITE_URL}/` },
    publisher: {
      '@type': 'Organization',
      name: BRAND,
      url: `${SITE_URL}/`,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` }
    },
    mainEntityOfPage: url
  })

// Un JSON-LD guardado a mano que no sea JSON válido se descarta, para no publicar un bloque roto
const validJsonLd = (json?: string) => {
  if (!json) return null
  try {
    JSON.parse(json)
    return json
  } catch {
    return null
  }
}

export function applyArticleSeo(article: Article) {
  const url = SITE_URL + articlePath(article)
  const description = article.metaDescription?.trim() || plainExcerpt(article, 155)
  applyMeta({
    title: `${(article.seoTitle || article.title).trim()} | ${SITE_NAME}`,
    description,
    url,
    type: 'article',
    image: article.imageUrl || undefined
  })
  setJsonLd(validJsonLd(article.jsonLd) ?? fallbackJsonLd(article, url, description))
}

// Título y descripción de las páginas que no son artículos, pensados para las búsquedas
// más habituales («turismo Guinea Ecuatorial», «qué ver en Guinea Ecuatorial», etc.)
const PAGES: Record<string, { title: string; description: string }> = {
  '/': {
    title: `${BRAND}: qué ver, hacer y comer`,
    description:
      'Guía de turismo y ocio en Guinea Ecuatorial: qué ver en Malabo, Bata y las provincias, cultura, naturaleza, gastronomía, noticias y agenda de eventos.'
  },
  '/noticias': {
    title: `Noticias de Guinea Ecuatorial: cultura, turismo y ocio | ${SITE_NAME}`,
    description:
      'Actualidad de Guinea Ecuatorial: cultura, turismo, música, cine, eventos y ocio en Malabo, Bata y el resto del país, contada cada semana.'
  },
  '/cultura': {
    title: `Cultura e historia de Guinea Ecuatorial | ${SITE_NAME}`,
    description:
      'Tradiciones, patrimonio, arte y música de Guinea Ecuatorial: pueblos fang, bubi y ndowé, catedrales, arquitectura colonial y memoria viva del país.'
  },
  '/naturaleza': {
    title: `Naturaleza en Guinea Ecuatorial: parques y playas | ${SITE_NAME}`,
    description:
      'Parques nacionales, playas, tortugas marinas, selva y cascadas: los mejores lugares de naturaleza y aventura para visitar en Guinea Ecuatorial.'
  },
  '/gastronomia': {
    title: `Gastronomía de Guinea Ecuatorial: platos típicos | ${SITE_NAME}`,
    description:
      'Platos típicos, recetas, ingredientes locales y dónde comer en Guinea Ecuatorial: la cocina ecuatoguineana de Malabo, Bata y las provincias.'
  },
  '/ocio': {
    title: `Ocio en Guinea Ecuatorial: planes y vida nocturna | ${SITE_NAME}`,
    description:
      'Qué hacer en Guinea Ecuatorial: planes de fin de semana, música, discotecas, paseos y vida nocturna en Malabo, Bata y el resto del país.'
  },
  '/about': {
    title: `Quiénes somos | ${BRAND}`,
    description:
      'Turismo y Ocio Guinea Ecuatorial es una revista digital sobre la cultura, la naturaleza, la gastronomía y el ocio del país. Conoce al equipo.'
  }
}

const EVENT_LABELS: Record<string, string> = {
  musical: 'musicales',
  artistico: 'artísticos',
  cultural: 'culturales',
  gastronomico: 'gastronómicos',
  deportivo: 'deportivos'
}

// Se llama tras cada navegación. Los artículos aplican su propio SEO al cargar (applyArticleSeo)
export function applyRouteSeo(route: RouteLocationNormalized) {
  const slug = typeof route.params.slug === 'string' ? route.params.slug : ''
  const url = SITE_URL + (route.path === '/' ? '/' : route.path.replace(/\/$/, ''))

  if (slug && route.name !== 'province') return

  setJsonLd(null)

  if (route.name === 'admin') {
    applyMeta({ title: `Administración | ${SITE_NAME}`, description: '', url, type: 'website', robots: 'noindex, nofollow' })
    return
  }

  if (route.name === 'province') {
    const info = useBlogStore().getProvinceInfoBySlug(slug)
    const name = info?.name ?? slug.replace(/-/g, ' ')
    applyMeta({
      title: `${name}: qué ver y hacer en la provincia | ${BRAND}`,
      description: info?.description ? plainExcerpt({ excerpt: info.description, content: '' }, 155) : `Guía de ${name}, Guinea Ecuatorial: capital, lugares imprescindibles, cultura y naturaleza.`,
      url,
      type: 'website',
      image: info?.heroImage || undefined
    })
    return
  }

  if (route.name === 'event-category') {
    const label = EVENT_LABELS[String(route.params.category)] ?? 'y actividades'
    applyMeta({
      title: `Eventos ${label} en Guinea Ecuatorial | ${SITE_NAME}`,
      description: `Agenda de eventos ${label} en Guinea Ecuatorial: fechas, lugares y planes en Malabo, Bata y el resto del país.`,
      url,
      type: 'website'
    })
    return
  }

  const page = PAGES[route.path.replace(/\/$/, '') || '/'] ?? PAGES['/']
  applyMeta({ ...page, url, type: 'website' })
}
