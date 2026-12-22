import fs from 'node:fs'
import path from 'node:path'

import CatalogTable from './CatalogTable.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * @typedef {{ name: string, cells: Record<string, string> }} CatalogRow
 */

/**
 * Every origin of the project, from installed packages and catalog rows.
 */
export default class OriginResolver {
  /**
   * Constructor.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   installedPackages: Array<import('./InstalledPackage.js').default>
   *   catalogRows: Array<CatalogRow>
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
   *   catalogRows: Array<CatalogRow>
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
   * get: Constructor of the catalog table.
   *
   * @returns {typeof CatalogTable} Constructor of the catalog table.
   */
  static get CatalogTableCtor () {
    return CatalogTable
  }

  /**
   * get: Node file system module.
   *
   * @returns {typeof fs} Node file system module.
   */
  static get fs () {
    return fs
  }

  /**
   * get: Node path module.
   *
   * @returns {typeof path} Node path module.
   */
  static get path () {
    return path
  }

  /**
   * Pick the keys a hash holds, leaving out those it lacks.
   *
   * @param {{
   *   hash: Record<string, *>
   *   keys: Array<string>
   * }} params - Parameters.
   * @returns {Record<string, *>} Hash of the keys present.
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
   * get: Constructor of this instance.
   *
   * @returns {typeof OriginResolver} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof OriginResolver} */ (this.constructor)
  }

  /**
   * Collect the packages that declare an origin.
   *
   * @returns {Array<import('./InstalledPackage.js').default>} Origin packages.
   */
  collectOriginPackages () {
    return this.installedPackages.filter(it => it.kind === 'origin')
  }

  /**
   * Collect one problem for each origin that two packages declare.
   *
   * @returns {Array<string>} Problems.
   * @public
   */
  collectProblems () {
    const originPackages = this.collectOriginPackages()
    const originNames = originPackages.map(it => it.declaration.hash.name)
    const distinctNames = [...new Set(originNames)]

    return distinctNames.flatMap(it => this.collectDuplicateProblems({
      originName: it,
      originPackages,
    }))
  }

  /**
   * Collect the problem of an origin that more than one package declares.
   *
   * @param {{
   *   originName: string
   *   originPackages: Array<import('./InstalledPackage.js').default>
   * }} params - Parameters.
   * @returns {Array<string>} Problems, empty when one package declares the origin.
   */
  collectDuplicateProblems ({
    originName,
    originPackages,
  }) {
    const packageNames = originPackages
      .filter(it => it.declaration.hash.name === originName)
      .map(it => it.name)

    if (packageNames.length < 2) {
      return []
    }

    return [`${originName} is declared by more than one package (${packageNames.join(', ')})`]
  }

  /**
   * Build every origin, sorted by name.
   *
   * @returns {Array<Record<string, *>>} Origins in the shape of the resolved file.
   * @public
   */
  buildOrigins () {
    const declaredNames = this.collectOriginPackages()
      .map(it => it.declaration.hash.name)
    const rowNames = this.catalogRows.map(it => it.name)
    const distinctNames = [...new Set([...declaredNames, ...rowNames])]

    return distinctNames
      .toSorted()
      .map(it => this.buildOrigin({ name: it }))
  }

  /**
   * Build one origin.
   *
   * @param {{
   *   name: string
   * }} params - Parameters.
   * @returns {Record<string, *>} Origin.
   */
  buildOrigin ({
    name,
  }) {
    const installedPackage = this.collectOriginPackages()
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
   *   row: CatalogRow
   *   pages: Record<string, string | null>
   * }} params - Parameters.
   * @returns {Record<string, *>} Origin with what the row cannot tell left empty.
   */
  buildRowOrigin ({
    row,
    pages,
  }) {
    const { cells, name } = row
    const roleText = cells.Role
      ?? ''
    const role = this.Ctor.CatalogTableCtor.inferRole({ text: roleText })

    return {
      name,
      from: 'docs/stack',
      package: null,
      role,
      language: null,
      serves: [],
      consumes: [],
      defaultProtocol: null,
      template: null,
      catalogRow: cells,
      pages,
    }
  }

  /**
   * Build an origin a package declares, with the cells of its row winning.
   *
   * @param {{
   *   installedPackage: import('./InstalledPackage.js').default
   *   row: CatalogRow | null
   *   pages: Record<string, string | null>
   * }} params - Parameters.
   * @returns {Record<string, *>} Origin.
   */
  buildDeclaredOrigin ({
    installedPackage,
    row,
    pages,
  }) {
    const { hash } = installedPackage.declaration
    const cells = row?.cells
      ?? {}
    const roleText = cells.Role
      ?? ''
    const repositoryText = cells.Boilerplate
      ?? ''
    const from = row === null
      ? 'declaration'
      : 'both'
    const displayNamePart = this.Ctor.pickPresent({ hash, keys: ['displayName'] })
    const inferredRole = this.Ctor.CatalogTableCtor.inferRole({ text: roleText })
    const role = inferredRole
      ?? hash.role
    const serves = hash.serves
      ?? []
    const consumes = hash.consumes
      ?? []
    const defaultProtocol = installedPackage.declaration.decideDefaultProtocol()
    const template = this.overrideTemplate({
      template: hash.template,
      repository: repositoryText,
    })
    const requiresPart = this.Ctor.pickPresent({ hash, keys: ['requires'] })
    const catalogRowPart = this.buildCatalogRowPart({ row })

    return {
      name: hash.name,
      from,
      package: installedPackage.name,
      ...displayNamePart,
      role,
      language: hash.language,
      serves,
      consumes,
      defaultProtocol,
      template,
      ...requiresPart,
      ...catalogRowPart,
      pages,
    }
  }

  /**
   * Build the part of an origin that holds the cells of its row.
   *
   * @param {{
   *   row: CatalogRow | null
   * }} params - Parameters.
   * @returns {Record<string, *>} The cells, or nothing without a row.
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
   * A row that says `none` removes the template, and a row cannot complete a missing one.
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
    const isRepository = STACK_FORMAT.REPOSITORY_PATTERN.test(repository)

    if (!isRepository && /^none\b/ui.test(repository)) {
      return null
    }

    if (template === null || !isRepository) {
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
    const originPage = this.resolvePage({ pagePath: `origins/${name}.md`, installedPackage })
    const middleware = this.resolvePage({ pagePath: 'middleware.md', installedPackage })
    const artifacts = this.resolvePage({ pagePath: 'artifacts.md', installedPackage })

    return {
      origin: originPage,
      middleware,
      artifacts,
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
   * @throws {Error} When the path under `docs/stack/` is a directory.
   */
  resolvePage ({
    pagePath,
    installedPackage,
  }) {
    const overridePath = `${STACK_FORMAT.PAGES_ROOT}/${pagePath}`
    const overrideFilePath = this.Ctor.path.join(
      this.workingDirectoryPath,
      overridePath
    )

    if (!this.Ctor.fs.existsSync(overrideFilePath)) {
      return installedPackage?.buildPagePath({ pagePath })
        ?? null
    }

    if (this.Ctor.fs.statSync(overrideFilePath)
      .isDirectory()) {
      throw new Error(`${overridePath} is a directory, and a file is expected there`)
    }

    return overridePath
  }
}
