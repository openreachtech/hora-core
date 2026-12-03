import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/**
 * A consuming project built in a temporary directory, for the tests of `hora-core resolve`.
 */
export default class ResolveProjectFixture {
  /**
   * Constructor.
   *
   * @param {{
   *   rootPath: string
   * }} params - Parameters.
   */
  constructor ({
    rootPath,
  }) {
    this.rootPath = rootPath
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof ResolveProjectFixture ? X : never} T, X
   * @param {{}} [params] - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create (params = {}) {
    const prefix = path.join(
      os.tmpdir(),
      'hora-resolve-'
    )
    const rootPath = fs.mkdtempSync(prefix)

    return new this({
      rootPath,
      ...params,
    })
  }

  /**
   * get: Scope directory every installed package sits in.
   *
   * @returns {string} Scope directory name.
   */
  static get scopeName () {
    return '@openreachtech'
  }

  /**
   * Constructor of this instance.
   *
   * @returns {typeof ResolveProjectFixture} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof ResolveProjectFixture} */ (this.constructor)
  }

  /**
   * Build the path of a file in the project.
   *
   * @param {{
   *   relativePath: string
   * }} params - Parameters.
   * @returns {string} Absolute path.
   */
  buildPath ({
    relativePath,
  }) {
    return path.join(
      this.rootPath,
      relativePath
    )
  }

  /**
   * Write a text file, creating the directories above it.
   *
   * @param {{
   *   relativePath: string
   *   text: string
   * }} params - Parameters.
   * @returns {void}
   */
  writeText ({
    relativePath,
    text,
  }) {
    const filePath = this.buildPath({ relativePath })

    fs.mkdirSync(
      path.dirname(filePath),
      { recursive: true }
    )
    fs.writeFileSync(
      filePath,
      text
    )
  }

  /**
   * Write a JSON file.
   *
   * @param {{
   *   relativePath: string
   *   hash: unknown
   * }} params - Parameters.
   * @returns {void}
   */
  writeJson ({
    relativePath,
    hash,
  }) {
    const json = JSON.stringify(
      hash,
      null,
      2
    )

    this.writeText({
      relativePath,
      text: `${json}\n`,
    })
  }

  /**
   * Read a text file of the project.
   *
   * @param {{
   *   relativePath: string
   * }} params - Parameters.
   * @returns {string | null} Text, or null when the file is absent.
   */
  readText ({
    relativePath,
  }) {
    const filePath = this.buildPath({ relativePath })

    if (!fs.existsSync(filePath)) {
      return null
    }

    return fs.readFileSync(
      filePath,
      'utf8'
    )
  }

  /**
   * Install a package into `node_modules`, and equip it unless told otherwise.
   *
   * @param {{
   *   directoryName: string
   *   version?: string
   *   declarationHash?: unknown
   *   skillNames?: Array<string>
   *   binHash?: Record<string, string> | null
   *   pageHash?: Record<string, string>
   *   isEquipped?: boolean
   *   recordName?: string | null
   *   recordVersion?: string
   * }} params - Parameters.
   * @returns {void}
   */
  installPackage ({
    directoryName,
    version = '1.0.0',
    declarationHash = null,
    skillNames = [],
    binHash = {
      [directoryName]: 'lib/equip/cli.js',
    },
    pageHash = {},
    isEquipped = true,
    recordName = directoryName,
    recordVersion = version,
  }) {
    const packageRelativePath = path.join(
      'node_modules',
      this.Ctor.scopeName,
      directoryName
    )

    const binPart = binHash
      ? { bin: binHash }
      : {}
    const distRelativePath = path.join(
      packageRelativePath,
      'dist'
    )

    this.writeJson({
      relativePath: path.join(
        packageRelativePath,
        'package.json'
      ),
      hash: {
        name: `${this.Ctor.scopeName}/${directoryName}`,
        version,
        ...binPart,
      },
    })
    fs.mkdirSync(
      this.buildPath({ relativePath: distRelativePath }),
      { recursive: true }
    )

    if (declarationHash) {
      this.writeJson({
        relativePath: path.join(
          distRelativePath,
          'hora-package.json'
        ),
        hash: declarationHash,
      })
    }

    skillNames.forEach(it => {
      this.writeText({
        relativePath: path.join(
          distRelativePath,
          'skills',
          it,
          'SKILL.md'
        ),
        text: `# ${it}\n`,
      })
    })

    Object.entries(pageHash)
      .forEach(([pagePath, text]) => {
        this.writeText({
          relativePath: path.join(
            distRelativePath,
            'stack',
            pagePath
          ),
          text,
        })
      })

    if (isEquipped) {
      this.writeEquipRecord({
        recordName,
        entryNames: skillNames,
        version: recordVersion,
      })
      this.placeSkills({ skillNames })
    }
  }

  /**
   * Place the skills an installer copies into `.claude/skills/`.
   *
   * @param {{
   *   skillNames: Array<string>
   * }} params - Parameters.
   * @returns {void}
   */
  placeSkills ({
    skillNames,
  }) {
    skillNames.forEach(it => {
      this.writeText({
        relativePath: path.join(
          '.claude',
          'skills',
          it,
          'SKILL.md'
        ),
        text: `# ${it}\n`,
      })
    })
  }

  /**
   * Write the record an installer leaves in `.hora/`.
   *
   * @param {{
   *   recordName: string
   *   entryNames: Array<string>
   *   key?: string
   *   version?: string
   * }} params - Parameters.
   * @returns {void}
   */
  writeEquipRecord ({
    recordName,
    entryNames,
    key = 'skillNames',
    version = '1.0.0',
  }) {
    this.writeJson({
      relativePath: path.join(
        '.hora',
        `${recordName}.json`
      ),
      hash: {
        version,
        installations: {
          '.claude/skills': {
            [key]: entryNames,
          },
        },
      },
    })
  }

  /**
   * Install the baseline project: a core pack, a principles pack, a protocol pack and
   * one backend and one frontend origin.
   *
   * @returns {void}
   */
  installSampleProject () {
    this.installPackage({
      directoryName: 'hora',
      version: '0.19.0',
      skillNames: ['hora'],
      binHash: {
        'hora-core': 'lib/equip/hora-core.js',
      },
      recordName: 'equip-core',
    })
    this.installPackage({
      directoryName: 'hora-skills-sample-core',
      version: '0.5.0',
      declarationHash: {
        schemaVersion: 1,
        kind: 'principles',
        horaKit: '>=0.1.0 <1.0.0',
        skillLanguages: {
          'sample-principles-js': 'js-ts',
          'sample-principles-any': 'any',
        },
      },
      skillNames: ['sample-principles-js', 'sample-principles-any'],
    })
    this.installPackage({
      directoryName: 'hora-skills-sample-protocols',
      version: '1.0.0',
      declarationHash: {
        schemaVersion: 1,
        kind: 'protocol',
        horaKit: '>=0.1.0 <1.0.0',
        protocols: ['graphql@1', 'rest@1'],
        skillProtocols: {
          'sample-graphql': 'graphql@1',
          'sample-rest': 'rest@1',
        },
      },
      skillNames: ['sample-graphql', 'sample-rest'],
    })
    this.installPackage({
      directoryName: 'hora-skills-sample-api',
      version: '0.7.0',
      declarationHash: {
        schemaVersion: 1,
        kind: 'origin',
        horaKit: '>=0.1.0 <1.0.0',
        name: 'acme-api',
        role: 'backend',
        language: 'js-ts',
        serves: ['graphql@1', 'rest@1'],
        consumes: [],
        defaultProtocol: 'graphql@1',
        template: {
          repository: 'acme/api-template',
          tags: '>=1.0.0 <2.0.0',
        },
      },
      skillNames: ['sample-api-resolvers'],
      pageHash: {
        'origins/acme-api.md': '# acme-api\n',
        'middleware.md': '# middleware\n',
        'artifacts.md': '# artifacts\n',
      },
    })
    this.installPackage({
      directoryName: 'hora-skills-sample-web',
      version: '0.10.0',
      declarationHash: {
        schemaVersion: 1,
        kind: 'origin',
        horaKit: '>=0.1.0 <1.0.0',
        name: 'acme-web',
        displayName: 'Sample Web',
        role: 'frontend',
        language: 'js-ts',
        consumes: ['graphql@1', 'rest@1'],
        template: {
          repository: 'acme/web-template',
          tags: '>=1.0.0 <2.0.0',
        },
      },
      skillNames: ['sample-web-components'],
      pageHash: {
        'middleware.md': '# middleware\n',
      },
    })
  }

  /**
   * Remove the temporary directory.
   *
   * @returns {void}
   */
  remove () {
    fs.rmSync(
      this.rootPath,
      { force: true, recursive: true }
    )
  }
}
