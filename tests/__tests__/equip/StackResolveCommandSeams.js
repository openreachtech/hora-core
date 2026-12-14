import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import CatalogTable from '../../../lib/equip/CatalogTable.js'
import EquipRecordDirectory from '../../../lib/equip/EquipRecordDirectory.js'
import InstalledPackage from '../../../lib/equip/InstalledPackage.js'
import OriginResolver from '../../../lib/equip/OriginResolver.js'
import ProjectPackageFile from '../../../lib/equip/ProjectPackageFile.js'
import ResolvedStack from '../../../lib/equip/ResolvedStack.js'
import ShadowedSkillInspector from '../../../lib/equip/ShadowedSkillInspector.js'
import SkillResolver from '../../../lib/equip/SkillResolver.js'
import StackFile from '../../../lib/equip/StackFile.js'
import StackResolveCommand from '../../../lib/equip/StackResolveCommand.js'

describe('StackResolveCommand', () => {
  describe('.get:fs', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.fs

        expect(received)
          .toBe(fs) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.get:path', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.path

        expect(received)
          .toBe(path) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.get:fileURLToPath', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.fileURLToPath

        expect(received)
          .toBe(fileURLToPath) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.get:CatalogTableCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.CatalogTableCtor

        expect(received)
          .toBe(CatalogTable) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.get:EquipRecordDirectoryCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.EquipRecordDirectoryCtor

        expect(received)
          .toBe(EquipRecordDirectory) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.get:InstalledPackageCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.InstalledPackageCtor

        expect(received)
          .toBe(InstalledPackage) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.get:OriginResolverCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.OriginResolverCtor

        expect(received)
          .toBe(OriginResolver) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.get:ResolvedStackCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.ResolvedStackCtor

        expect(received)
          .toBe(ResolvedStack) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.get:ShadowedSkillInspectorCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.ShadowedSkillInspectorCtor

        expect(received)
          .toBe(ShadowedSkillInspector) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.get:SkillResolverCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.SkillResolverCtor

        expect(received)
          .toBe(SkillResolver) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.get:ProjectPackageFileCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.ProjectPackageFileCtor

        expect(received)
          .toBe(ProjectPackageFile) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.get:StackFileCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolveCommand.StackFileCtor

        expect(received)
          .toBe(StackFile) // same reference
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.createCatalogTable()', () => {
    describe('should create through the constructor of the catalog table', () => {
      const cases = [
        {
          input: {
            filePath: '/tmp/acme/docs/stack/README.md',
          },
        },
        {
          input: {
            filePath: '/tmp/sample-app/docs/stack/README.md',
          },
        },
      ]

      test.each(cases)('filePath: $input.filePath', ({ input }) => {
        const stub = {
          name: 'stub-table',
        }
        const createSpy = jest.spyOn(CatalogTable, 'create')
          .mockReturnValue(stub)

        const received = StackResolveCommand.createCatalogTable(input)

        expect(createSpy)
          .toHaveBeenCalledWith(input)
        expect(received)
          .toBe(stub)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.createEquipRecordDirectory()', () => {
    describe('should create through the constructor of the equip record directory', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const stub = {
          name: 'stub-directory',
        }
        const createSpy = jest.spyOn(EquipRecordDirectory, 'create')
          .mockReturnValue(stub)

        const received = StackResolveCommand.createEquipRecordDirectory(input)

        expect(createSpy)
          .toHaveBeenCalledWith(input)
        expect(received)
          .toBe(stub)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.createOriginResolver()', () => {
    describe('should create through the constructor of the origin resolver', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
            installedPackages: [],
            catalogRows: [],
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
            installedPackages: [],
            catalogRows: [
              {
                name: 'acme-api',
                cells: {},
              },
            ],
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const stub = {
          name: 'stub-resolver',
        }
        const createSpy = jest.spyOn(OriginResolver, 'create')
          .mockReturnValue(stub)

        const received = StackResolveCommand.createOriginResolver(input)

        expect(createSpy)
          .toHaveBeenCalledWith(input)
        expect(received)
          .toBe(stub)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.createResolvedStack()', () => {
    describe('should create through the constructor of the resolved stack', () => {
      const cases = [
        {
          input: {
            stackHash: null,
            origins: [],
          },
        },
        {
          input: {
            stackHash: {
              backend: 'acme-api',
            },
            origins: [
              {
                name: 'acme-api',
              },
            ],
          },
        },
      ]

      test.each(cases)('stackHash: $input.stackHash', ({ input }) => {
        const stub = {
          name: 'stub-stack',
        }
        const createSpy = jest.spyOn(ResolvedStack, 'create')
          .mockReturnValue(stub)

        const received = StackResolveCommand.createResolvedStack(input)

        expect(createSpy)
          .toHaveBeenCalledWith(input)
        expect(received)
          .toBe(stub)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.createSkillResolver()', () => {
    describe('should create through the constructor of the skill resolver', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
            installedPackages: [],
            equipRecordDirectory: {},
            origins: [],
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
            installedPackages: [],
            equipRecordDirectory: {},
            origins: [
              {
                name: 'acme-api',
              },
            ],
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const stub = {
          name: 'stub-resolver',
        }
        const createSpy = jest.spyOn(SkillResolver, 'create')
          .mockReturnValue(stub)

        const received = StackResolveCommand.createSkillResolver(input)

        expect(createSpy)
          .toHaveBeenCalledWith(input)
        expect(received)
          .toBe(stub)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.createProjectPackageFile()', () => {
    describe('should create through the constructor of the project package file', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const stub = {
          name: 'stub-package-file',
        }
        const createSpy = jest.spyOn(ProjectPackageFile, 'create')
          .mockReturnValue(stub)

        const received = StackResolveCommand.createProjectPackageFile(input)

        expect(createSpy)
          .toHaveBeenCalledWith(input)
        expect(received)
          .toBe(stub)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.createStackFile()', () => {
    describe('should create through the constructor of the stack file', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const stub = {
          name: 'stub-file',
        }
        const createSpy = jest.spyOn(StackFile, 'create')
          .mockReturnValue(stub)

        const received = StackResolveCommand.createStackFile(input)

        expect(createSpy)
          .toHaveBeenCalledWith(input)
        expect(received)
          .toBe(stub)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.readHoraCoreVersion()', () => {
    describe('should read the version of the package.json of this package', () => {
      const cases = [
        {
          input: {
            packagePath: '/tmp/acme/package.json',
            packageText: '{"name":"acme","version":"9.9.9"}',
          },
          expected: '9.9.9',
        },
        {
          input: {
            packagePath: '/tmp/sample-app/package.json',
            packageText: '{"version":"1.2.3"}',
          },
          expected: '1.2.3',
        },
      ]

      test.each(cases)('packagePath: $input.packagePath', ({ input, expected }) => {
        jest.spyOn(StackResolveCommand, 'fileURLToPath', 'get')
          .mockReturnValue(() => input.packagePath)
        const readSpy = jest.spyOn(fs, 'readFileSync')
          .mockReturnValue(input.packageText)

        const received = StackResolveCommand.readHoraCoreVersion()

        expect(readSpy)
          .toHaveBeenCalledWith(input.packagePath, 'utf8')
        expect(received)
          .toBe(expected)
      })
    })

    describe('should read the real package.json when nothing is mocked', () => {
      test('should be a version number', () => {
        const received = StackResolveCommand.readHoraCoreVersion()

        expect(received)
          .toMatch(/^\d+\.\d+\.\d+/u)
      })
    })
  })
})
