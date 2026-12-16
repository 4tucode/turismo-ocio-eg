<template>
  <div>
    <header class="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-b border-ink pb-5">
      <div>
        <p class="mb-3 flex items-center gap-3 text-kicker font-medium uppercase tracking-kicker text-ink">
          <span class="block h-px w-10 bg-accent" aria-hidden="true"></span>
          Provincias
        </p>
        <h2 class="text-h2 leading-none">Guía del país, provincia a provincia</h2>
      </div>
      <p class="max-w-sm font-serif text-lead leading-snug text-ink-soft">
        De las islas del golfo a la selva continental: paisajes, gente y lugares imprescindibles.
      </p>
    </header>

    <div class="grid gap-x-12 sm:grid-cols-2 lg:grid-cols-4">
      <RouterLink
        v-for="(province, index) in entries"
        :key="province.id"
        :to="`/provincia/${province.slug}`"
        class="group relative flex flex-col border-b border-rule py-8 text-ink no-underline before:absolute before:inset-y-8 before:-left-6 before:hidden before:w-px before:bg-rule"
        :class="{ 'sm:max-lg:before:block': index % 2 === 1, 'lg:before:block': index % 4 !== 0 }"
      >
        <p class="mb-3 flex items-baseline justify-between text-kicker font-medium uppercase tracking-kicker">
          <span class="text-accent">{{ province.region }}</span>
          <span class="text-ink-muted" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
        </p>

        <div class="relative aspect-[3/2] overflow-hidden bg-paper-alt">
          <img
            v-if="province.image && !failedImages.has(province.id)"
            :src="province.image"
            alt=""
            loading="lazy"
            class="block h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            @error="failedImages.add(province.id)"
          />
          <span
            v-else
            class="absolute inset-0 flex items-center justify-center font-display text-6xl text-ink-muted"
            aria-hidden="true"
          >
            {{ province.name.charAt(0) }}
          </span>
        </div>

        <h3 class="mt-4 text-h3 leading-tight transition-colors group-hover:text-accent">{{ province.name }}</h3>
        <p v-if="province.capital" class="mt-1 text-kicker font-medium uppercase tracking-kicker text-ink-muted">
          Capital · {{ province.capital }}
        </p>
        <p v-if="province.summary" class="mt-3 line-clamp-3 grow text-sm leading-relaxed text-ink-soft">
          {{ province.summary }}
        </p>
        <span
          class="mt-5 inline-flex items-center gap-2 self-start border-b border-ink pb-1 text-kicker font-medium uppercase tracking-kicker transition-colors group-hover:border-accent group-hover:text-accent"
        >
          Leer la guía <span aria-hidden="true">→</span>
        </span>
      </RouterLink>
    </div>

    <p v-if="credits.length" class="mt-6 text-xs leading-relaxed text-ink-muted">
      Fotos: <template v-for="(credit, index) in credits" :key="credit.match"
        >{{ credit.place }}, {{ credit.author }} ({{ credit.license }}){{ index < credits.length - 1 ? ' · ' : '' }}</template
      >. Vía Wikimedia Commons.
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue'
import { RouterLink } from 'vue-router'
import { useBlogStore } from '../stores/blog'
import type { Province } from '../types/blog'
import annobonPhoto from '../assets/provincias/annobon.webp'
import biokoNortePhoto from '../assets/provincias/bioko-norte.webp'
import biokoSurPhoto from '../assets/provincias/bioko-sur.webp'
import centroSurPhoto from '../assets/provincias/centro-sur.webp'
import kieNtemPhoto from '../assets/provincias/kie-ntem.webp'
import litoralPhoto from '../assets/provincias/litoral.webp'
import weleNzasPhoto from '../assets/provincias/wele-nzas.webp'

const props = defineProps<{
  provinces: Province[]
}>()

const blogStore = useBlogStore()

// Fotos que no cargan: se muestra la inicial en su lugar
const failedImages = reactive(new Set<Province['id']>())

// Fotos reales (Wikimedia Commons) para las provincias que no tienen foto propia en Firestore.
// Las licencias CC BY / CC BY-SA obligan a citar autor y licencia: se muestran bajo la rejilla.
const PHOTOS: { match: string; image: string; place: string; author: string; license: string }[] = [
  { match: 'annobon', image: annobonPhoto, place: 'Annobón', author: 'Bioko Islander', license: 'CC BY-SA 3.0' },
  { match: 'bioko-norte', image: biokoNortePhoto, place: 'Catedral de Santa Isabel, Malabo', author: 'B. Traeger', license: 'CC BY-SA 3.0' },
  { match: 'bioko-sur', image: biokoSurPhoto, place: 'Luba', author: 'Denis Barthel', license: 'CC BY-SA 3.0' },
  { match: 'centro-sur', image: centroSurPhoto, place: 'Parque Nacional de Monte Alén', author: 'Mehlauge', license: 'CC BY-SA 4.0' },
  { match: 'kie-ntem', image: kieNtemPhoto, place: 'Mercado de Ebebiyín', author: 'Miguel Obono Ekieme', license: 'CC BY 2.0' },
  { match: 'litoral', image: litoralPhoto, place: 'Bata', author: 'Ben Sutherland', license: 'CC BY 2.0' },
  { match: 'wele-nzas', image: weleNzasPhoto, place: 'Basílica de la Inmaculada Concepción, Mongomo', author: 'Kachelus', license: 'CC BY-SA 4.0' }
]

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, '-')

const firstSentence = (text: string) => text.match(/^.*?[.!?](\s|$)/)?.[0].trim() ?? text

const entries = computed(() =>
  props.provinces.map((province) => {
    const key = normalize(`${province.slug} ${province.name}`)
    const photo = PHOTOS.find(({ match }) => key.includes(match))
    const info = blogStore.getProvinceInfoBySlug(province.slug)
    return {
      ...province,
      region: key.includes('annobon') || key.includes('bioko') ? 'Región insular' : 'Región continental',
      image: province.imageUrl || photo?.image,
      credit: province.imageUrl ? undefined : photo,
      capital: info?.capital,
      summary: info ? firstSentence(info.description) : ''
    }
  })
)

const credits = computed(() => entries.value.flatMap((entry) => (entry.credit ? [entry.credit] : [])))
</script>
