import project from './project.config.json' with { type: 'json' }
import { links, metadata, separatorIconName, structuredData } from './project-meta.ts'

export default defineNuxtConfig({
  runtimeConfig: { vibeBuiltRevision: process.env.GITHUB_SHA || '', vibeRevision: 'local', vibeAppKey: '', vibeAllowDeals: false, public: { vibeResize: false } },
  modules: ['@bxshefby/b24ui-nuxt'],
  icon: { clientBundle: { icons: separatorIconName ? ['bx24:' + separatorIconName] : [] } },
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title: project.title,
      meta: metadata,
      link: links,
      script: structuredData ? [{ type: 'application/ld+json', textContent: structuredData }] : []
    }
  },
  css: ['~/main.css']
})
