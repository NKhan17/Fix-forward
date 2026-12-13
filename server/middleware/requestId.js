import { randomUUID } from 'node:crypto'

export default function requestId(request, response, next) {
  request.requestId = randomUUID()
  response.setHeader('X-Request-ID', request.requestId)
  next()
}
