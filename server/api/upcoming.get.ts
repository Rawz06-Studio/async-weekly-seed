import { getUpcoming } from '../services/seeds'

export default defineEventHandler(() => getUpcoming(useDb(), useNextRotation()))
