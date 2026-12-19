import build from '../../template-build.json'

const repository = 'https://github.com/bx-shef/b24-ui-template-starter'
const revision = /^[a-f0-9]{40}$/.test(build.sourceSha) ? build.sourceSha : ''

export const installGuide = 'https://b24-ui.bx-shef.by/docs/getting-started/installation/nuxt/'
export const forkUrl = `${repository}/fork`
export const sourceUrl = revision ? `${repository}/tree/${revision}` : repository

export const homepageCommands = [
  `git clone ${repository}.git`,
  'cd b24-ui-template-starter',
  ...(revision ? [`git switch -c my-project ${revision}`] : []),
  'npm ci',
  'npm run dev'
].join('\n')
