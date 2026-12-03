import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
} from 'node:fs'
import os from 'node:os'
import {
  join,
} from 'node:path'

import PackageLocator from '../../../../kit/skills/hora-fast/scripts/PackageLocator.mjs'

/**
 * Build a locator over a table of absolute file paths.
 *
 * @param {{
 *   cwd: string
 *   files: Record<string, string>
 * }} params - Parameters.
 * @returns {PackageLocator} Locator.
 */
function createLocator ({
  cwd,
  files,
}) {
  return PackageLocator.create({
    cwd,
    readFile: filePath => files[filePath] ?? null,
    exists: filePath => Object.keys(files)
      .some(it => it === filePath || it.startsWith(`${filePath}/`)),
    listDirectory: directoryPath => [
      ...new Set(Object.keys(files)
        .filter(it => it.startsWith(`${directoryPath}/`) && it.slice(directoryPath.length + 1)
          .includes('/'))
        .map(it => it.slice(directoryPath.length + 1)
          .split('/')[0])),
    ],
  })
}

const ROOT_MANIFEST = JSON.stringify({ workspaces: ['packages/*'] })
const MANIFEST = JSON.stringify({ scripts: {} })

describe('PackageLocator', () => {
  describe('#locate()', () => {
    const cases = [
      {
        title: 'a package with no workspace root above it',
        cwd: '/work/app',
        files: { '/work/app/package.json': MANIFEST },
        expected: { rootPath: '/work/app', directory: '.', workingDirectory: '.', unreadablePattern: null },
      },
      {
        title: 'a workspace of the package above it',
        cwd: '/work/app/packages/core',
        files: {
          '/work/app/package.json': ROOT_MANIFEST,
          '/work/app/packages/core/package.json': MANIFEST,
        },
        expected: { rootPath: '/work/app', directory: 'packages/core', workingDirectory: 'packages/core', unreadablePattern: null },
      },
      {
        title: 'a folder inside a workspace, holding no package.json',
        cwd: '/work/app/packages/core/src',
        files: {
          '/work/app/package.json': ROOT_MANIFEST,
          '/work/app/packages/core/package.json': MANIFEST,
          '/work/app/packages/core/src/index.js': '',
        },
        expected: { rootPath: '/work/app', directory: 'packages/core', workingDirectory: 'packages/core/src', unreadablePattern: null },
      },
      {
        title: 'a package the workspaces above it leave out',
        cwd: '/work/app/tools/lint',
        files: {
          '/work/app/package.json': ROOT_MANIFEST,
          '/work/app/tools/lint/package.json': MANIFEST,
        },
        expected: { rootPath: '/work/app/tools/lint', directory: '.', workingDirectory: '.', unreadablePattern: null },
      },
      {
        title: 'a workspace of a root whose pattern cannot be expanded',
        cwd: '/work/app/packages/a',
        files: {
          '/work/app/package.json': JSON.stringify({ workspaces: ['packages/@(a|b)'] }),
          '/work/app/packages/a/package.json': MANIFEST,
        },
        expected: { rootPath: '/work/app/packages/a', directory: '.', workingDirectory: '.', unreadablePattern: 'packages/@(a|b)' },
      },
      {
        title: 'a folder with no package anywhere above it',
        cwd: '/work/notes',
        files: { '/work/notes/a.txt': '' },
        expected: { rootPath: '/work/notes', directory: '.', workingDirectory: '.', unreadablePattern: null },
      },
    ]

    test.each(cases)('should find the package npm runs in: $title', ({ cwd, files, expected }) => {
      const received = createLocator({
        cwd,
        files,
      })
        .locate()

      expect(received)
        .toEqual(expected)
    })
  })

  describe('#locate() with crossesWorkspaces false', () => {
    test('should stay at the nearest package, without reading the root pattern', () => {
      const received = createLocator({
        cwd: '/work/app/packages/a/src',
        files: {
          '/work/app/package.json': JSON.stringify({ workspaces: ['packages/@(a|b)'] }),
          '/work/app/packages/a/package.json': MANIFEST,
          '/work/app/packages/a/src/index.js': '',
        },
      })
        .locate({ crossesWorkspaces: false })

      expect(received)
        .toEqual({ rootPath: '/work/app/packages/a', directory: '.', workingDirectory: 'src', unreadablePattern: null })
    })
  })

  describe('.listSubdirectories()', () => {
    const sandbox = {
      rootPath: '',
    }

    beforeEach(() => {
      sandbox.rootPath = mkdtempSync(join(os.tmpdir(), 'package-locator-'))
      mkdirSync(join(sandbox.rootPath, 'packages/core'), { recursive: true })
      mkdirSync(join(sandbox.rootPath, 'real'))
      symlinkSync(join(sandbox.rootPath, 'real'), join(sandbox.rootPath, 'packages/linked'))
      symlinkSync(join(sandbox.rootPath, 'missing'), join(sandbox.rootPath, 'packages/broken'))
    })

    afterEach(() => {
      rmSync(sandbox.rootPath, { recursive: true, force: true })
    })

    const cases = [
      {
        includesLinks: true,
        expected: ['core', 'linked'],
      },
      {
        includesLinks: false,
        expected: ['core'],
      },
    ]

    test.each(cases)('should list symlinked directories only on request: $includesLinks', ({ includesLinks, expected }) => {
      const received = PackageLocator.listSubdirectories(join(sandbox.rootPath, 'packages'), { includesLinks })

      expect(received.toSorted())
        .toEqual(expected)
    })

    test('should return null for a directory that cannot be read', () => {
      const received = PackageLocator.listSubdirectories(join(sandbox.rootPath, 'absent'), { includesLinks: true })

      expect(received)
        .toBeNull()
    })
  })
})
