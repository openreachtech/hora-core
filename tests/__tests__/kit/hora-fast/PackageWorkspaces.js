import PackageWorkspaces from '../../../../kit/skills/hora-fast/scripts/PackageWorkspaces.mjs'

/**
 * Build a workspace reader over a table of files, as the package directory would hold them.
 *
 * @param {{
 *   workspaces: Array<string> | { packages?: Array<string> }
 *   files: Record<string, string>
 * }} params - Parameters.
 * @returns {PackageWorkspaces} Reader.
 */
function createWorkspaces ({
  workspaces,
  files,
}) {
  return PackageWorkspaces.create({
    workspaces,
    readFile: filePath => files[filePath] ?? null,
    listDirectory: directoryPath => {
      const prefix = directoryPath === '.'
        ? ''
        : `${directoryPath}/`
      const names = Object.keys(files)
        .filter(it => it.startsWith(prefix) && it.slice(prefix.length)
          .includes('/'))
        .map(it => it.slice(prefix.length)
          .split('/')[0])

      return names.length === 0
        ? null
        : [...new Set(names)]
    },
  })
}

const MANIFEST = JSON.stringify({ scripts: {} })

describe('PackageWorkspaces', () => {
  describe('#select()', () => {
    const cases = [
      {
        title: '** matching nested directories, but no node_modules',
        workspaces: ['packages/**'],
        files: {
          'packages/team/core/package.json': MANIFEST,
          'packages/web/package.json': MANIFEST,
          'packages/web/node_modules/dep/package.json': MANIFEST,
        },
        selection: { workspaceNames: [], allWorkspaces: true },
        expected: ['packages/team/core', 'packages/web'],
      },
      {
        title: 'a brace list',
        workspaces: ['packages/{core,web}'],
        files: {
          'packages/core/package.json': MANIFEST,
          'packages/web/package.json': MANIFEST,
          'packages/docs/package.json': MANIFEST,
        },
        selection: { workspaceNames: [], allWorkspaces: true },
        expected: ['packages/core', 'packages/web'],
      },
      {
        title: 'a negation a later pattern cancels',
        workspaces: ['packages/*', '!packages/legacy', 'packages/legacy'],
        files: {
          'packages/core/package.json': MANIFEST,
          'packages/legacy/package.json': MANIFEST,
        },
        selection: { workspaceNames: [], allWorkspaces: true },
        expected: ['packages/core', 'packages/legacy'],
      },
      {
        title: 'a negation that stays, written with ./ and three !',
        workspaces: ['./packages/*', '!!!packages/legacy'],
        files: {
          'packages/core/package.json': MANIFEST,
          'packages/legacy/package.json': MANIFEST,
        },
        selection: { workspaceNames: [], allWorkspaces: true },
        expected: ['packages/core'],
      },
      {
        title: 'a scoped folder with no name, selected by its folder pair',
        workspaces: ['packages/*/*'],
        files: { 'packages/@scope/core/package.json': MANIFEST },
        selection: { workspaceNames: ['@scope/core'], allWorkspaces: false },
        expected: ['packages/@scope/core'],
      },
      {
        title: '-w . beside -w docs, selecting docs only',
        workspaces: ['*'],
        files: {
          'core/package.json': MANIFEST,
          'docs/package.json': MANIFEST,
        },
        selection: { workspaceNames: ['.', 'docs'], allWorkspaces: false },
        expected: ['docs'],
      },
      {
        title: 'a glob filter matching the children of its matches',
        workspaces: ['packages/*/*'],
        files: {
          'packages/team/core/package.json': MANIFEST,
          'packages/docs/site/package.json': MANIFEST,
        },
        selection: { workspaceNames: ['packages/t*'], allWorkspaces: false },
        expected: ['packages/team/core'],
      },
      {
        title: 'a sibling named by its path from another workspace',
        workspaces: ['packages/*'],
        files: {
          'packages/a/package.json': MANIFEST,
          'packages/b/package.json': MANIFEST,
        },
        selection: { workspaceNames: ['../b'], allWorkspaces: false, relativeFrom: 'packages/a' },
        expected: ['packages/b'],
      },
      {
        title: 'the root declared as a workspace',
        workspaces: ['.', 'packages/docs'],
        files: {
          'package.json': MANIFEST,
          'packages/docs/package.json': MANIFEST,
        },
        selection: { workspaceNames: [], allWorkspaces: true },
        expected: ['.', 'packages/docs'],
      },
      {
        title: 'a negation written with a trailing slash',
        workspaces: ['packages/{core,docs}', '!packages/core/'],
        files: {
          'packages/core/package.json': MANIFEST,
          'packages/docs/package.json': MANIFEST,
        },
        selection: { workspaceNames: [], allWorkspaces: true },
        expected: ['packages/docs'],
      },
      {
        title: '** leaving out the root',
        workspaces: ['**'],
        files: {
          'package.json': MANIFEST,
          'packages/core/package.json': MANIFEST,
        },
        selection: { workspaceNames: [], allWorkspaces: true },
        expected: ['packages/core'],
      },
      {
        title: 'a slash-ended negation a later pattern without the slash leaves in place',
        workspaces: ['packages/*', '!packages/core/', 'packages/core'],
        files: {
          'packages/core/package.json': MANIFEST,
          'packages/docs/package.json': MANIFEST,
        },
        selection: { workspaceNames: [], allWorkspaces: true },
        expected: ['packages/docs'],
      },
    ]

    test.each(cases)('should select as npm does: $title', ({ workspaces, files, selection, expected }) => {
      const received = createWorkspaces({
        workspaces,
        files,
      })
        .select(selection)
        .map(it => it.directory)

      expect(received.toSorted())
        .toEqual(expected)
    })
  })

  describe('#findUnreadablePattern()', () => {
    const cases = [
      {
        title: 'a character class',
        workspaces: ['packages/*', 'packages/[ab]*'],
        expected: 'packages/[ab]*',
      },
      {
        title: 'an extglob',
        workspaces: { packages: ['!packages/@(old|legacy)'] },
        expected: '!packages/@(old|legacy)',
      },
      {
        title: 'a brace range',
        workspaces: ['packages/v{1..3}'],
        expected: 'packages/v{1..3}',
      },
      {
        title: 'plain patterns only',
        workspaces: ['packages/*', 'apps/{web,api}', 'tools/**', 'packages/@scope/*'],
        expected: null,
      },
    ]

    test.each(cases)('should name the pattern it cannot read: $title', ({ workspaces, expected }) => {
      const received = createWorkspaces({
        workspaces,
        files: {},
      })
        .findUnreadablePattern()

      expect(received)
        .toBe(expected)
    })
  })
})
