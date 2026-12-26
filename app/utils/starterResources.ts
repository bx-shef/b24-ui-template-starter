import { project } from './project'

const repository = project.repositoryUrl.replace(/\/$/, '')

export const installGuide = 'https://b24-ui.bx-shef.by/docs/getting-started/installation/nuxt/'
export const forkUrl = repository ? `${repository}/fork` : ''
export const sourceUrl = repository === 'https://github.com/bx-shef/b24-ui-template-starter' ? `${repository}/tree/main` : repository

export const homepageCommands = [
  ...(repository ? [`git clone ${sourceUrl !== repository ? '--branch main ' : ''}${repository}.git`, `cd ${repository.split('/').at(-1)}`] : []),
  'npm ci',
  'npm run dev'
].join('\n')
