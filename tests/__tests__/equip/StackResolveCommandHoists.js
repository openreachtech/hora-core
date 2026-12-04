import fs from 'node:fs'

import StackResolveCommand from '../../../lib/equip/StackResolveCommand.js'
import StackResolvedFile from '../../../lib/equip/StackResolvedFile.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

const memberRelativePath = 'packages/sample-app'

/**
 * Build a workspace whose packages sit in the root `node_modules`, equipped in one member.
 *
 * @returns {ResolveProjectFixture} Fixture of the workspace.
 */
const createWorkspaceFixture = () => {
  const fixture = ResolveProjectFixture.create()

  fixture.installSampleProject()
  fs.mkdirSync(
    fixture.buildPath({ relativePath: memberRelativePath }),
    { recursive: true }
  )
  fs.renameSync(
    fixture.buildPath({ relativePath: '.hora' }),
    fixture.buildPath({ relativePath: `${memberRelativePath}/.hora` })
  )
  fs.renameSync(
    fixture.buildPath({ relativePath: '.claude' }),
    fixture.buildPath({ relativePath: `${memberRelativePath}/.claude` })
  )

  return fixture
}

describe('StackResolveCommand', () => {
  describe('#resolveStack()', () => {
    describe('in a workspace member whose packages are hoisted to the root', () => {
      test('should write the hoisted packages and their pages relative to the member', () => {
        const fixture = createWorkspaceFixture()
        const memberPath = fixture.buildPath({ relativePath: memberRelativePath })

        const received = StackResolveCommand.create({
          workingDirectoryPath: memberPath,
          resolvedFile: StackResolvedFile.create({
            workingDirectoryPath: memberPath,
          }),
          logger: {
            log: () => {},
            error: () => {},
          },
          horaCoreVersion: '0.19.0',
        })
          .resolveStack()
        const resolved = JSON.parse(fixture.readText({
          relativePath: `${memberRelativePath}/.hora/stack/resolved.json`,
        }))

        fixture.remove()

        const apiPackagePath = '../../node_modules/@openreachtech/hora-skills-sample-api/dist/stack'

        expect(received)
          .toBe(0)
        expect(resolved.packages.map(it => it.name))
          .toEqual([
            '@openreachtech/hora',
            '@openreachtech/hora-skills-sample-api',
            '@openreachtech/hora-skills-sample-core',
            '@openreachtech/hora-skills-sample-protocols',
            '@openreachtech/hora-skills-sample-web',
          ])
        expect(resolved.origins[0].pages)
          .toEqual({
            origin: `${apiPackagePath}/origins/acme-api.md`,
            middleware: `${apiPackagePath}/middleware.md`,
            artifacts: `${apiPackagePath}/artifacts.md`,
          })
      })
    })
  })
})
