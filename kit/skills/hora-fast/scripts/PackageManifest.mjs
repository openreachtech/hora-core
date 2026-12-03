const BUILT_IN_SCRIPTS = {
  env: 'env',
}

export default class PackageManifest {
  /**
   * Constructor.
   *
   * @param {{
   *   scripts?: Record<string, string>
   *   workspaces?: Array<string> | { packages?: Array<string> }
   * }} params - Parameters.
   */
  constructor ({
    scripts = {},
    workspaces = [],
  }) {
    this.scripts = scripts
    this.workspaces = workspaces
  }

  /**
   * Factory method.
   *
   * @param {{
   *   scripts?: Record<string, string>
   *   workspaces?: Array<string> | { packages?: Array<string> }
   * }} params - Parameters.
   * @returns {PackageManifest} Instance of this class.
   */
  static create ({
    scripts,
    workspaces,
  }) {
    return new this({
      scripts,
      workspaces,
    })
  }

  /**
   * Parse a `package.json` that may be missing, malformed, or saved with a byte order mark, as npm reads it.
   *
   * @param {string | null} text - File content.
   * @returns {PackageManifest} Manifest, empty when unreadable.
   */
  static parse (text) {
    const content = this.parseContent(text)

    return this.create({
      scripts: content.scripts ?? {},
      workspaces: content.workspaces ?? [],
    })
  }

  /**
   * Parse JSON text that may be missing or malformed.
   *
   * @param {string | null} text - File content.
   * @returns {Record<string, any>} Content, empty when unreadable.
   */
  static parseContent (text) {
    try {
      return JSON.parse((text ?? '{}').replace(/^\uFEFF/u, '')) ?? {}
    } catch {
      return {}
    }
  }

  /**
   * List the scripts npm runs for one script name, with its pre and post scripts and the scripts npm provides.
   *
   * @param {{
   *   scriptName: string
   *   ignoresScripts: boolean
   * }} params - Parameters.
   * @returns {Array<{ name: string, text: string }>} Scripts, none when the script is missing.
   */
  listRunScripts ({
    scriptName,
    ignoresScripts,
  }) {
    const scripts = {
      ...BUILT_IN_SCRIPTS,
      ...this.scripts,
    }

    if (!Object.hasOwn(scripts, scriptName)) {
      return []
    }

    const names = ignoresScripts
      ? [scriptName]
      : [`pre${scriptName}`, scriptName, `post${scriptName}`]

    return names.map(name => ({
      name,
      text: scripts[name],
    }))
  }
}
