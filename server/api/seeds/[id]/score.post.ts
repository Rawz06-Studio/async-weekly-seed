import { scoreFormSchema } from '#shared/utils/schemas'
import { toScoreDto } from '../../../services/mappers'
import { submitScore } from '../../../services/scores'

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)
  const { id } = await getValidatedRouterParams(event, idParam.parse)
  const body = await readValidatedBody(event, scoreFormSchema.parse)
  const score = await submitScore(
    useDb(),
    id,
    { discordId: user.discordId, name: user.displayName, avatarUrl: user.avatarUrl },
    body,
  )
  return toScoreDto(score)
})
