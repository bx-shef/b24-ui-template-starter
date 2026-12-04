import build from '../../template-build.json'

const repository = 'https://github.com/bx-shef/b24-ui-template-starter'
const revision = /^[a-f0-9]{40}$/.test(build.sourceSha) ? build.sourceSha : ''

export const installGuide = 'https://b24-ui.bx-shef.by/docs/getting-started/installation/nuxt/'
export const forkUrl = `${repository}/fork`
export const sourceUrl = revision ? `${repository}/tree/${revision}` : repository
