import build from '../vibecode-build.json'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const { vibeRevision } = useRuntimeConfig(event)
  return { ok: true, revision: build.revision || vibeRevision }
})
