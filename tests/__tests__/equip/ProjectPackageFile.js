import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import JsonFile from '../../../lib/equip/JsonFile.js'
import ProjectPackageFile from '../../../lib/equip/ProjectPackageFile.js'
import ValueValidator from '../../../lib/equip/ValueValidator.js'

describe('ProjectPackageFile', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      describe('#workingDirectoryPath', () => {
        const cases = [
          {
            input: {
              workingDirectoryPath: '/tmp/acme',
            },
            expected: '/tmp/acme',
          },
          {
            input: {
              workingDirectoryPath: 'relative/sample-app',
            },
            expected: 'relative/sample-app',
          },
        ]

        test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input, expected }) => {
          const projectPackageFile = new ProjectPackageFile(input)

          expect(projectPackageFile)
            .toHaveProperty('workingDirectoryPath', expected)
        })
      })
    })
  })
})

describe('ProjectPackageFile', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
          },
        },
        {
          input: {
            workingDirectoryPath: 'relative/sample-app',
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const received = ProjectPackageFile.create(input)

        expect(received)
          .toBeInstanceOf(ProjectPackageFile)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          tally: {
            workingDirectoryPath: '/tmp/acme',
          },
        },
        {
          tally: {
            workingDirectoryPath: 'relative/sample-app',
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $tally.workingDirectoryPath', ({ tally }) => {
        const SpyClass = constructorSpy.spyOn(ProjectPackageFile)

        SpyClass.create(tally)

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })
  })
})

describe('ProjectPackageFile', () => {
  describe('.get:path', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = ProjectPackageFile.path

        expect(received)
          .toBe(path) // same reference
      })
    })
  })
})

describe('ProjectPackageFile', () => {
  describe('.get:JsonFileCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = ProjectPackageFile.JsonFileCtor

        expect(received)
          .toBe(JsonFile) // same reference
      })
    })
  })
})

describe('ProjectPackageFile', () => {
  describe('.get:ValueValidatorCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = ProjectPackageFile.ValueValidatorCtor

        expect(received)
          .toBe(ValueValidator) // same reference
      })
    })
  })
})

describe('ProjectPackageFile', () => {
  describe('#get:Ctor', () => {
    class AlphaProjectPackageFile extends ProjectPackageFile {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            FileCtor: ProjectPackageFile,
          },
          expected: ProjectPackageFile,
        },
        {
          input: {
            FileCtor: AlphaProjectPackageFile,
          },
          expected: AlphaProjectPackageFile,
        },
      ]

      test.each(cases)('FileCtor: $input.FileCtor.name', ({ input, expected }) => {
        const projectPackageFile = input.FileCtor.create({
          workingDirectoryPath: '/tmp/acme',
        })

        const received = projectPackageFile.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ProjectPackageFile', () => {
  describe('#hasInitScript()', () => {
    describe('should tell whether package.json has a filled hora:init script', () => {
      const cases = [
        {
          input: {
            text: JSON.stringify({ scripts: { 'hora:init': 'sh scripts/hora-init.sh' } }),
          },
          expected: true,
        },
        {
          input: {
            text: JSON.stringify({ scripts: { 'hora:init': '' } }),
          },
          expected: false,
        },
        {
          input: {
            text: JSON.stringify({ scripts: { lint: 'eslint .' } }),
          },
          expected: false,
        },
        {
          input: {
            text: JSON.stringify({ name: 'sample-app' }),
          },
          expected: false,
        },
        {
          input: {
            text: 'null',
          },
          expected: false,
        },
        {
          input: {
            text: '{broken',
          },
          expected: false,
        },
      ]

      test.each(cases)('text: $input.text', ({ input, expected }) => {
        const directoryPath = fs.mkdtempSync(`${os.tmpdir()}/hora-project-package-file-`)

        fs.writeFileSync(
          `${directoryPath}/package.json`,
          input.text
        )

        const projectPackageFile = ProjectPackageFile.create({
          workingDirectoryPath: directoryPath,
        })

        const received = projectPackageFile.hasInitScript()

        fs.rmSync(
          directoryPath,
          { recursive: true }
        )

        expect(received)
          .toBe(expected)
      })
    })

    describe('when the project has no package.json', () => {
      test('should be false', () => {
        const directoryPath = fs.mkdtempSync(`${os.tmpdir()}/hora-project-package-file-`)

        const projectPackageFile = ProjectPackageFile.create({
          workingDirectoryPath: directoryPath,
        })

        const received = projectPackageFile.hasInitScript()

        fs.rmSync(
          directoryPath,
          { recursive: true }
        )

        expect(received)
          .toBe(false)
      })
    })
  })
})
