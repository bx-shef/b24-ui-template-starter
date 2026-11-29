export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      meta: [
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'en_US' }
      ]
    }
  },
  css: ['~/main.css']
})
