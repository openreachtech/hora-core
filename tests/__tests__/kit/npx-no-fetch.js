import {
  readdirSync,
  readFileSync,
} from 'node:fs'
import {
  join,
} from 'node:path'
import {
  fileURLToPath,
} from 'node:url'

const sourceRoot = fileURLToPath(new URL('../../../kit/', import.meta.url))

/**
 * List every file below a directory, as paths relative to it.
 *
 * @param {string} root - Directory to walk.
 * @param {Array<string>} segments - Path segments accumulated so far.
 * @returns {Array<string>} Relative file paths, in directory order.
 */
function listFiles (
  root,
  segments
) {
  const entries = readdirSync(join(root, ...segments), { withFileTypes: true })

  const files = entries
    .filter(it => it.isFile())
    .map(it => [...segments, it.name].join('/'))

  const nested = entries
    .filter(it => it.isDirectory())
    .flatMap(it => listFiles(root, [...segments, it.name]))

  return [
    ...files,
    ...nested,
  ]
}

describe('npx in kit/', () => {
  describe('when a kit file runs the hora-core bin through npx', () => {
    const cases = listFiles(sourceRoot, [])
      .map(it => ({ relativePath: it }))

    test.each(cases)('$relativePath should pass --no so npx never fetches the unscoped name', ({ relativePath }) => {
      const text = readFileSync(join(sourceRoot, relativePath), 'utf8')

      expect(text)
        .not
        .toMatch(/npx hora-core/u)
    })
  })
})
