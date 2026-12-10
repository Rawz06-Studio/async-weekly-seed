import { getRulesets } from '../services/leaderboards'

export default defineEventHandler(() => getRulesets(useDb()))
