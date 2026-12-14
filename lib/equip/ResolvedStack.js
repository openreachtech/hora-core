import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The stack in use: what `hora.stack.json` names, or every installed origin without it.
 */
export default class ResolvedStack {
  /**
   * Constructor.
   *
   * @param {{
   *   stackHash: Record<string, *> | null
   *   origins: Array<Record<string, *>>
   * }} params - Parameters.
   */
  constructor ({
    stackHash,
    origins,
  }) {
    this.stackHash = stackHash
    this.origins = origins
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof ResolvedStack ? X : never} T, X
   * @param {{
   *   stackHash: Record<string, *> | null
   *   origins: Array<Record<string, *>>
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    stackHash,
    origins,
  }) {
    return new this({
      stackHash,
      origins,
    })
  }

  /**
   * Collect why the stack cannot be resolved.
   *
   * @returns {Array<string>} Problems, empty when the stack can be resolved.
   * @public
   */
  collectProblems () {
    if (this.stackHash === null) {
      return this.collectInstalledProblems()
    }

    return this.collectFileProblems()
  }

  /**
   * Build the stack in the shape of the resolved file.
   *
   * @returns {Record<string, *>} Stack.
   * @public
   */
  toHash () {
    if (this.stackHash === null) {
      return this.buildInstalledHash()
    }

    return {
      source: STACK_FORMAT.STACK_FILE_NAME,
      topology: this.stackHash.topology,
      layout: this.stackHash.layout,
      backend: this.stackHash.backend,
      frontends: this.stackHash.frontends,
      defaultProtocol: this.stackHash.defaultProtocol,
    }
  }

  /**
   * Collect the origins of a role.
   *
   * @param {{
   *   role: string
   * }} params - Parameters.
   * @returns {Array<Record<string, *>>} Origins of the role.
   */
  collectOriginsByRole ({
    role,
  }) {
    return this.origins.filter(it => it.role === role)
  }

  /**
   * Collect why the installed origins cannot make a stack.
   *
   * @returns {Array<string>} Problems.
   */
  collectInstalledProblems () {
    const installedBackends = this.collectOriginsByRole({ role: 'backend' })

    if (installedBackends.length < 2) {
      return this.collectProtocolProblems({ stackHash: this.buildInstalledHash() })
    }

    const names = installedBackends.map(it => it.name)

    return [`More than one backend origin is installed (${names.join(', ')}). Name the one to use in ${STACK_FORMAT.STACK_FILE_NAME}`]
  }

  /**
   * Build the stack of the installed origins.
   *
   * @returns {Record<string, *>} Stack.
   */
  buildInstalledHash () {
    const backend = this.decideInstalledBackend()
    const [topology] = STACK_FORMAT.TOPOLOGIES
    const [layout] = STACK_FORMAT.LAYOUTS
    const backendName = backend?.name
      ?? null
    const defaultProtocol = backend?.defaultProtocol
      ?? null
    const frontendNames = this.collectOriginsByRole({ role: 'frontend' })
      .map(it => it.name)

    return {
      source: 'installed-origins',
      topology,
      layout,
      backend: backendName,
      frontends: frontendNames,
      defaultProtocol,
    }
  }

  /**
   * Decide the origin that stands as the backend of the installed origins.
   *
   * A fullstack origin stands there only when no backend origin is installed and no other fullstack origin is.
   *
   * @returns {Record<string, *> | null} The backend origin, else the sole fullstack origin, else null.
   */
  decideInstalledBackend () {
    const [backend = null] = this.collectOriginsByRole({ role: 'backend' })

    if (backend !== null) {
      return backend
    }

    const fullstackOrigins = this.collectOriginsByRole({ role: 'fullstack' })

    if (fullstackOrigins.length !== 1) {
      return null
    }

    const [fullstackOrigin] = fullstackOrigins

    return fullstackOrigin
  }

  /**
   * Collect what the file names that the installed origins cannot meet.
   *
   * @param {{
   *   stackHash?: Record<string, *>
   * }} [params] - Parameters, the stack hash of the file by default.
   * @returns {Array<string>} Problems.
   */
  collectFileProblems ({
    stackHash = this.stackHash,
  } = {}) {
    const frontendRoles = stackHash.frontends.map(it => ({ name: it, role: 'frontend' }))
    const namedRoles = [
      { name: stackHash.backend, role: 'backend' },
      ...frontendRoles,
    ]

    return [
      ...namedRoles.flatMap(it => this.collectNamedOriginProblems(it)),
      ...this.collectProtocolProblems({ stackHash }),
    ]
  }

  /**
   * Collect what one named origin lacks to play the role the file gives it.
   *
   * @param {{
   *   name: string
   *   role: string
   * }} params - Parameters.
   * @returns {Array<string>} Problems.
   */
  collectNamedOriginProblems ({
    name,
    role,
  }) {
    const originHash = this.origins.find(it => it.name === name)
      ?? null

    if (originHash === null) {
      return [`${name} is not an installed origin`]
    }

    if (originHash.role === null || originHash.role === role) {
      return []
    }

    return [`${name} is the ${role} in ${STACK_FORMAT.STACK_FILE_NAME}, and its role is ${originHash.role}`]
  }

  /**
   * Collect where the default protocol is not served or not consumed.
   *
   * Only an origin a package declares is checked, because a row lists no protocols.
   *
   * @param {{
   *   stackHash?: Record<string, *>
   * }} [params] - Parameters, the stack hash of the file by default.
   * @returns {Array<string>} Problems.
   */
  collectProtocolProblems ({
    stackHash = this.stackHash,
  } = {}) {
    const { defaultProtocol } = stackHash

    if (defaultProtocol === null) {
      return []
    }

    const declaredOrigins = this.origins.filter(it => it.package !== null)
    const backend = declaredOrigins.find(it => it.name === stackHash.backend)
      ?? null
    const frontends = declaredOrigins.filter(it => stackHash.frontends.includes(it.name))

    return [
      ...[backend]
        .filter(it => it !== null && !it.serves.includes(defaultProtocol))
        .map(it => `${defaultProtocol} is not served by ${it.name}, the backend`),
      ...frontends
        .filter(it => !it.consumes.includes(defaultProtocol))
        .map(it => `${defaultProtocol} is not consumed by ${it.name}, a frontend`),
    ]
  }
}
