import { readFileSync } from 'node:fs'
import pg from 'pg'
export const sql = (file: string) =>
  readFileSync(new URL('../../../database/' + file, import.meta.url), 'utf8')
type Param = string | number
export interface Session {
  rows<T>(statement: string, params?: Param[]): Promise<T[]>
  script(statement: string): Promise<void>
}
export interface Database {
  transaction<T>(
    work: (session: Session) => Promise<T>,
    readOnly?: boolean,
  ): Promise<T>
  close(): Promise<void>
}
export function postgres(
  connectionString = process.env.DATABASE_URL ??
    'postgres://expim:expim@127.0.0.1:5439/expim',
): Database {
  pg.types.setTypeParser(20, (value) => {
    const amount = Number(value)

    if (!Number.isSafeInteger(amount)) {
      throw new RangeError('Amount exceeds precision')
    }

    return amount
  })
  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 4000 })

  return {
    async transaction(work, readOnly) {
      const client = await pool.connect()

      try {
        await client.query(
          readOnly
            ? 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY'
            : 'BEGIN',
        )
        const result = await work({
          async rows<T>(statement: string, params?: Param[]) {
            const { rows } = await client.query(statement, params)

            return rows as T[]
          },
          async script(statement) {
            await client.query(statement)
          },
        })

        await client.query('COMMIT')

        return result
      } catch (error) {
        await client.query('ROLLBACK')
        throw error
      } finally {
        client.release()
      }
    },
    close: () => pool.end(),
  }
}
