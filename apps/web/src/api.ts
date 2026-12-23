import { apiErrors } from './constants/api'

export async function request<T>(path: string, body?: unknown): Promise<T> {
  const options = body
    ? {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    : {}

  const response = await fetch(path, {
    ...options,
    signal: AbortSignal.timeout(10000),
  }).catch(() => {
    throw new Error(
      'Нет ответа от сервера. Проверьте подключение и журнал операций.',
    )
  })

  if (!response.ok) {
    const { code } = await response.json().catch(() => ({}))
    throw new Error(
      apiErrors[code] ??
        'Не удалось получить данные. Проверьте API и базу данных.',
    )
  }

  return response.json()
}
