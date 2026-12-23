import { globSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const root = 'apps/web/src/'
const read = (path: string) => readFileSync(root + path, 'utf8')

test('цветовые токены ссылаются на палитру, а компоненты используют только токены', () => {
  const palette = read('styles/primitives.css')
  const tokens = read('styles/tokens.css')
  const primitives = new Set(palette.match(/--palette-[\w-]+(?=:)/g))
  const roles = new Set<string>()

  for (const [, name, value] of tokens.matchAll(
    /(--color-[\w-]+):\s*([^;]+);/g,
  )) {
    expect(value, name).toMatch(/^var\(--palette-[\w-]+\)$/)
    expect(primitives.has(value!.slice(4, -1)), name).toBe(true)
    roles.add(name!)
  }

  expect(roles.size).toBeGreaterThan(0)

  for (const file of globSync('**/*.{css,tsx,ts,svg}', { cwd: root })) {
    if (['styles/primitives.css', 'styles/tokens.css'].includes(file)) {
      continue
    }

    const source = read(file)
    expect(source, file).not.toMatch(
      /--palette-|#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|hwb|lab|lch|color)\(|[\s'"](?:black|white|transparent|red|green|blue)(?=[;'"])/i,
    )

    for (const [name] of source.matchAll(/--color-[\w-]+/g)) {
      expect(roles.has(name), file + ' ' + name).toBe(true)
    }
  }
})
