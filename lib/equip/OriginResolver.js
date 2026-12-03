import fs from 'node:fs'
import path from 'node:path'

import CatalogTable from './CatalogTable.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * Every origin of the project, from the declarations of the installed packages and from
 * the rows of `docs/stack/README.md`.
 */
export default class OriginResolver {
  /**
   * Constructor.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   installedPackages: Array<import('./InstalledPackage.js').default>
   *   catalogRows: Array<{ name: string, cells: Record<string, string> }>
   * }} params - Parameters.
   */
  constructor ({
    workingDirectoryPath,
    installedPackages,
    catalogRows,
  }) {
    this.workingDirectoryPath = workingDirectoryPath
    this.installedPackages = installedPackages
    this.catalogRows = catalogRows
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof OriginResolver ? X : never} T, X
   * @param {{
   *   workingDirectoryPath: string
   *   installedPackages: Array<import('./InstalledPackage.js').default>
   *   catalogRows: Array<{ name: string, cells: Record<string, string> }>
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    workingDirectoryPath,
    installedPackages,
    catalogRows,
  }) {
    return new this({
      workingDirectoryPath,
      installedPackages,
      catalogRows,
    })
  }

  /**
   * Pick the keys a hash holds, leaving out those it lacks.
   *
   * @param {{
   *   hash: Record<string, any>
   *   keys: Array<string>
   * }} params - Parameters.
   * @returns {Record<string, any>} Hash of the keys present.
   */
  static pickPresent ({
    hash,
    keys,
  }) {
    return Object.fromEntries(
      keys.filter(it => Object.hasOwn(hash, it))
        .map(it => [it, hash[it]])
    )
  }

  /**
   * Constructor of this instance.
   *
   * @returns {typeof OriginResolver} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof OriginResolver} */ (this.constructor)
  }

  /**
   * Node file system module.
   *
   * @returns {typeof fs} Node file system module.
   */
  get fs () {
    return fs
  }

  /**
   * Packages that declare an origin.
   *
   * @returns {Array<import('./InstalledPackage.js').default>} Origin packages.
   */
  get originPackages () {
    return this.installedPackages.filter(it => it.kind === 'origin')
  }

  /**
   * Collect what is wrong with the declarations as a set.
   *
   * @returns {Array<string>} Problems, one for each origin two packages declare.
   * @public
   */
  collectProblems () {
    return [
      ...new Set(
        this.originPackages.map(it => it.declaration.hash.name)
      ),
    ]
      .map(name => ({
        name,
        packageNames: this.originPackages
          .filter(it => it.declaration.hash.name === name)
          .map(it => it.name),
      }))
      .filter(it => it.packageNames.length > 1)
      .map(it => `${it.name} is declared by more than one package (${it.packageNames.join(', ')})`)
  }

  /**
   * Build every origin, sorted by name.
   *
   * @returns {Array<Record<string, any>>} Origins in the shape of the resolved file.
   * @public
   */
  buildOrigins () {
    return [
      ...new Set([
        ...this.originPackages.map(it => it.declaration.hash.name),
        ...this.catalogRows.map(it => it.name),
      ]),
    ]
      .toSorted()
      .map(it => this.buildOrigin({ name: it }))
  }

  /**
   * Build one origin.
   *
   * @param {{
   *   name: string
   * }} params - Parameters.
   * @returns {Record<string, any>} Origin.
   */
  buildOrigin ({
    name,
  }) {
    const installedPackage = this.originPackages
      .find(it => it.declaration.hash.name === name)
      ?? null
    const row = this.catalogRows.find(it => it.name === name)
      ?? null
    const pages = this.buildPages({ name, installedPackage })

    if (installedPackage === null) {
      return this.buildRowOrigin({ row, pages })
    }

    return this.buildDeclaredOrigin({ installedPackage, row, pages })
  }

  /**
   * Build an origin only a row of the catalog names.
   *
   * @param {{
   *   row: { name: string, cells: Record<string, string> }
   *   pages: Record<string, string | null>
   * }} params - Parameters.
   * @returns {Record<string, any>} Origin with what the row cannot tell left empty.
   */
  buildRowOrigin ({
    row,
    pages,
  }) {
    return {
      name: row.name,
      from: 'docs/stack',
      package: null,
      role: CatalogTable.inferRole({ text: row.cells.Role ?? '' }),
      language: null,
      serves: [],
      consumes: [],
      defaultProtocol: null,
      template: null,
      catalogRow: row.cells,
      pages,
    }
  }

  /**
   * Build an origin a package declares, with the cells of its row winning.
   *
   * @param {{
   *   installedPackage: import('./InstalledPackage.js').default
   *   row: { name: string, cells: Record<string, string> } | null
   *   pages: Record<string, string | null>
   * }} params - Parameters.
   * @returns {Record<string, any>} Origin.
   */
  buildDeclaredOrigin ({
    installedPackage,
    row,
    pages,
  }) {
    const { hash } = installedPackage.declaration
    const cells = row?.cells ?? {}

    return {
      name: hash.name,
      from: row === null
        ? 'declaration'
        : 'both',
      package: installedPackage.name,
      ...this.Ctor.pickPresent({ hash, keys: ['displayName'] }),
      role: CatalogTable.inferRole({ text: cells.Role ?? '' })
        ?? hash.role,
      language: hash.language,
      serves: hash.serves ?? [],
      consumes: hash.consumes ?? [],
      defaultProtocol: installedPackage.declaration.extractDefaultProtocol(),
      template: this.overrideTemplate({ template: hash.template, repository: cells.Boilerplate ?? '' }),
      ...this.Ctor.pickPresent({ hash, keys: ['requires'] }),
      ...this.buildCatalogRowPart({ row }),
      pages,
    }
  }

  /**
   * Build the part of an origin that holds the cells of its row.
   *
   * @param {{
   *   row: { name: string, cells: Record<string, string> } | null
   * }} params - Parameters.
   * @returns {Record<string, any>} The cells, or nothing without a row.
   */
  buildCatalogRowPart ({
    row,
  }) {
    if (row === null) {
      return {}
    }

    return {
      catalogRow: row.cells,
    }
  }

  /**
   * Replace the repository of a template with the one a row names.
   *
   * The tags stay as declared, an origin without a template gets none because a row has no
   * tags to complete one with, and a row that says `none` removes the template.
   *
   * @param {{
   *   template: { repository: string, tags: string } | null
   *   repository: string
   * }} params - Parameters.
   * @returns {{ repository: string, tags: string } | null} Template.
   */
  overrideTemplate ({
    template,
    repository,
  }) {
    if (/^none\b/iu.test(repository)) {
      return null
    }

    if (template === null || !STACK_FORMAT.REPOSITORY_PATTERN.test(repository)) {
      return template
    }

    return {
      repository,
      tags: template.tags,
    }
  }

  /**
   * Build where to read each handbook page of an origin.
   *
   * @param {{
   *   name: string
   *   installedPackage: import('./InstalledPackage.js').default | null
   * }} params - Parameters.
   * @returns {Record<string, string | null>} Page paths by page.
   */
  buildPages ({
    name,
    installedPackage,
  }) {
    return {
      origin: this.resolvePage({ pagePath: `origins/${name}.md`, installedPackage }),
      middleware: this.resolvePage({ pagePath: 'middleware.md', installedPackage }),
      artifacts: this.resolvePage({ pagePath: 'artifacts.md', installedPackage }),
    }
  }

  /**
   * Resolve a page, a file of `docs/stack/` winning over the package's.
   *
   * @param {{
   *   pagePath: string
   *   installedPackage: import('./InstalledPackage.js').default | null
   * }} params - Parameters.
   * @returns {string | null} Path relative to the project, or null when neither has the page.
   */
  resolvePage ({
    pagePath,
    installedPackage,
  }) {
    const overridePath = `${STACK_FORMAT.PAGES_ROOT}/${pagePath}`

    if (this.fs.existsSync(path.join(this.workingDirectoryPath, overridePath))) {
      return overridePath
    }

    return installedPackage?.buildPagePath({ pagePath })
      ?? null
  }
}
