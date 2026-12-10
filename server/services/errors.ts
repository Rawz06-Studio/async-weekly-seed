/**
 * Framework-free error with an HTTP status. h3 turns any thrown error carrying
 * `statusCode` into the matching response, so services stay testable on their own.
 */
export class ServiceError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message)
    this.name = 'ServiceError'
  }
}
