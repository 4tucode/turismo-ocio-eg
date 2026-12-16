// sitemap.xml generado al vuelo con todas las páginas y los artículos publicados en Firestore,
// para que Google descubra cada artículo nuevo sin esperar a encontrarlo por enlaces.

// Debe coincidir con SITE_URL de src/utils/seo.ts
const SITE_URL = 'https://turismo-ocio-eg.vercel.app'
const PROJECT_ID = 'turismo-ocio-eg'
const CATEGORIES = ['cultura', 'gastronomia', 'naturaleza', 'ocio', 'noticias']
// Provincias con guía propia (provinceInfos de src/stores/blog.ts)
const PROVINCES = ['annobon', 'bioko-norte', 'bioko-sur', 'centro-sur', 'kie-ntem', 'litoral', 'wele-nzas']
const EVENT_CATEGORIES = ['musical', 'artistico', 'cultural', 'gastronomico', 'deportivo']

type Value = { stringValue?: string; timestampValue?: string }
type Doc = { fields?: Record<string, Value | undefined>; updateTime?: string }

const escapeXml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

async function listPosts(): Promise<Doc[]> {
  const docs: Doc[] = []
  let pageToken = ''
  const mask = ['slug', 'category', 'date', 'createdAt', 'updatedAt'].map((f) => `mask.fieldPaths=${f}`).join('&')
  for (let page = 0; page < 20; page++) {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/posts?pageSize=300&${mask}${pageToken ? `&pageToken=${pageToken}` : ''}`
    )
    if (!res.ok) break
    const data = (await res.json()) as { documents?: Doc[]; nextPageToken?: string }
    docs.push(...(data.documents ?? []))
    if (!data.nextPageToken) break
    pageToken = encodeURIComponent(data.nextPageToken)
  }
  return docs
}

const day = (value?: string) => (value ? value.slice(0, 10) : '')

export async function GET() {
  const entries: { loc: string; lastmod?: string; priority: string; changefreq: string }[] = [
    { loc: '/', priority: '1.0', changefreq: 'daily' },
    ...CATEGORIES.map((c) => ({ loc: `/${c}`, priority: '0.8', changefreq: 'daily' })),
    ...PROVINCES.map((p) => ({ loc: `/provincia/${p}`, priority: '0.7', changefreq: 'monthly' })),
    ...EVENT_CATEGORIES.map((e) => ({ loc: `/eventos/${e}`, priority: '0.5', changefreq: 'weekly' })),
    { loc: '/about', priority: '0.3', changefreq: 'yearly' }
  ]

  try {
    for (const doc of await listPosts()) {
      const f = doc.fields ?? {}
      const slug = f.slug?.stringValue?.trim()
      if (!slug) continue
      const category = f.category?.stringValue ?? ''
      const path = CATEGORIES.includes(category) ? `/${category}/${slug}` : `/post/${slug}`
      const lastmod = day(f.updatedAt?.timestampValue || doc.updateTime || f.date?.timestampValue || f.createdAt?.timestampValue)
      entries.push({ loc: path, lastmod, priority: '0.6', changefreq: 'monthly' })
    }
  } catch {
    // Sin Firestore se sirve al menos el sitemap de las páginas fijas
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) =>
      `  <url><loc>${escapeXml(SITE_URL + (e.loc === '/' ? '/' : e.loc))}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}<changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority></url>`
  )
  .join('\n')}
</urlset>
`

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
    }
  })
}

export async function HEAD() {
  const res = await GET()
  return new Response(null, { status: res.status, headers: res.headers })
}
