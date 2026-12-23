import Fastify from 'fastify'
import Ajv from 'ajv'
import formats from 'ajv-formats'
import type { Database } from './database.js'
import { Problem } from './modules/ledger/fifo.js'
import { ledger } from './routes/ledger.js'
export function buildApp(database: Database) {
  const app = Fastify()
  const body = new Ajv({ strict: false })
  const query = new Ajv({ coerceTypes: true, strict: false })
  formats(body)
  formats(query)
  app.setValidatorCompiler(({ schema, httpPart }) =>
    (httpPart === 'body' ? body : query).compile(schema),
  )
  app.setErrorHandler(
    (error: Error & { statusCode?: number }, request, reply) => {
      let status = 500
      let code = 'SERVER_ERROR'

      if (error instanceof Problem) {
        status = error.status
        code = error.code
      } else if (error.statusCode && error.statusCode < 500) {
        status = error.statusCode
        code = 'INVALID_REQUEST'
      } else {
        console.error(error.message)
      }

      return reply.status(status).send({ code, requestId: request.id })
    },
  )
  app.addHook('onClose', () => database.close())
  void app.register(ledger, { database, prefix: '/api' })

  return app
}
