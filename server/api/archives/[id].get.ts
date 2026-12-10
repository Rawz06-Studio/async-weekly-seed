import { getArchive } from '../../services/seeds'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParam.parse)
  const archive = await getArchive(useDb(), id)
  if (!archive) throw createError({ statusCode: 404, message: 'Archive not found' })
  return archive
})
