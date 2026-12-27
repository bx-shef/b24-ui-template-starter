export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { ok: true, revision: useRuntimeConfig(event).vibeRevision }
})
