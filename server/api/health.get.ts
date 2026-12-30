export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const { vibeBuiltRevision, vibeRevision } = useRuntimeConfig(event)
  return { ok: true, revision: vibeBuiltRevision || vibeRevision }
})
