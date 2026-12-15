export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message)
  }
}

export const missing = () => new ApiError(404, 'NOT_FOUND', 'Resource not found.')
export const forbidden = () => new ApiError(403, 'FORBIDDEN', 'You do not have permission for this action.')
