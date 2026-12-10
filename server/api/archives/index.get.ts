import { getArchives } from '../../services/seeds'

export default defineEventHandler(() => getArchives(useDb()))
