import { DatabaseSync } from 'node:sqlite'
import type { Database, Session } from './database.js'

// Один локальный файл, одна очередь транзакций. В PostgreSQL блокируем товар.
export function demo(file = ':memory:'): Database {
  const db = new DatabaseSync(file)
  const session: Session = {
    async rows<T>(statement: string, params: (string | number)[] = []) {
      const query = db.prepare(
        statement.replace(/ FOR UPDATE/g, '').replace(/\$\d+/g, '?'),
      )

      return query.all(...params) as T[]
    },
    async script(statement) {
      db.exec(statement.replaceAll(' GENERATED ALWAYS AS IDENTITY', ''))
    },
  }

  let pending = Promise.resolve()

  return {
    transaction(work) {
      const result = pending.then(async () => {
        db.exec('BEGIN')

        try {
          const value = await work(session)
          db.exec('COMMIT')

          return value
        } catch (error) {
          db.exec('ROLLBACK')
          throw error
        }
      })

      pending = result.then(
        () => {},
        () => {},
      )

      return result
    },
    async close() {
      await pending
      db.close()
    },
  }
}
