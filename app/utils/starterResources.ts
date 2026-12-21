import build from '../../template-build.json'
import { project } from './project'

const repository = project.repositoryUrl.replace(/\/$/, '')
const revision = repository === 'https://github.com/bx-shef/b24-ui-template-starter' && /^[a-f0-9]{40}$/.test(build.sourceSha) ? build.sourceSha : ''

export const installGuide = 'https://b24-ui.bx-shef.by/docs/getting-started/installation/nuxt/'
export const forkUrl = repository ? `${repository}/fork` : ''
export const sourceUrl = revision ? `${repository}/tree/${revision}` : repository

export const homepageCommands = [
  ...(repository ? [`git clone ${repository}.git`, `cd ${repository.split('/').at(-1)}`] : []),
  ...(revision ? [`git switch -c my-project ${revision}`] : []),
  'npm ci',
  'npm run dev'
].join('\n')
