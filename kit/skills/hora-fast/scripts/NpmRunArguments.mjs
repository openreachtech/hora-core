import {
  basename,
} from 'node:path'

const RUN_SUBCOMMANDS = [
  'run',
  'run-script',
  'rum',
  'urn',
]
const TEST_SUBCOMMANDS = [
  'test',
  't',
  'tst',
]
const SHORTHAND_KEYS = new Map([
  ['w', 'workspace'],
  ['ws', 'workspaces'],
  ['iwr', 'include-workspace-root'],
  ['C', 'prefix'],
  ['L', 'location'],
  ['c', 'call'],
  ['m', 'message'],
  ['reg', 'registry'],
  ['enjoy-by', 'before'],
])
const BOOLEAN_WORDS = [
  'true',
  'false',
]
const MIXED_VALUES = new Map([
  ['color', ['always']],
])
const OPTION_WORD_PATTERN = /^-{1,2}[^-]/u
const NEGATED_WORDS = new Map([
  ['true', 'false'],
  ['false', 'true'],
])
const FALSE_WORDS = [
  'false',
  'null',
  '',
]

/**
 * Config keys whose type leaves out Boolean in npm 11.19.1, so the next word is their value.
 */
const VALUE_KEYS = [
  '_auth',
  'access',
  'allow-directory',
  'allow-file',
  'allow-git',
  'allow-remote',
  'allow-scripts',
  'also',
  'audit-level',
  'auth-type',
  'before',
  'ca',
  'cache',
  'cache-max',
  'cache-min',
  'cafile',
  'call',
  'cert',
  'cidr',
  'cpu',
  'depth',
  'diff',
  'diff-dst-prefix',
  'diff-src-prefix',
  'diff-unified',
  'editor',
  'expect-result-count',
  'expires',
  'fetch-retries',
  'fetch-retry-factor',
  'fetch-retry-maxtimeout',
  'fetch-retry-mintimeout',
  'fetch-timeout',
  'git',
  'globalconfig',
  'heading',
  'https-proxy',
  'include',
  'init-author-email',
  'init-author-name',
  'init-author-url',
  'init-license',
  'init-module',
  'init-type',
  'init-version',
  'init.author.email',
  'init.author.name',
  'init.author.url',
  'init.license',
  'init.module',
  'init.version',
  'install-strategy',
  'key',
  'libc',
  'local-address',
  'location',
  'lockfile-version',
  'loglevel',
  'logs-dir',
  'logs-max',
  'name',
  'maxsockets',
  'message',
  'min-release-age',
  'min-release-age-exclude',
  'node-gyp',
  'node-options',
  'noproxy',
  'omit',
  'only',
  'orgs',
  'os',
  'otp',
  'package',
  'pack-destination',
  'packages',
  'prefix',
  'preid',
  'provenance-file',
  'proxy',
  'registry',
  'replace-registry-host',
  'save-prefix',
  'sbom-format',
  'sbom-type',
  'scope',
  'scopes',
  'packages-and-scopes-permission',
  'orgs-permission',
  'password',
  'token-description',
  'script-shell',
  'searchexclude',
  'searchlimit',
  'searchopts',
  'searchstaleness',
  'shell',
  'tag',
  'tag-version-prefix',
  'umask',
  'user-agent',
  'userconfig',
  'viewer',
  'which',
  'workspace',
]

/**
 * Config keys typed String alone in npm 11.19.1, which nopt leaves an option-like next word to.
 */
const STRING_KEYS = [
  'call',
  'diff-dst-prefix',
  'diff-src-prefix',
  'editor',
  'git',
  'heading',
  'init-author-email',
  'init-author-name',
  'init-license',
  'init-type',
  'init.author.email',
  'init.author.name',
  'init.license',
  'message',
  'pack-destination',
  'preid',
  'save-prefix',
  'scope',
  'searchexclude',
  'searchopts',
  'shell',
  'tag',
  'tag-version-prefix',
  'user-agent',
  'viewer',
]

export default class NpmRunArguments {
  /**
   * Constructor.
   *
   * @param {{
   *   words: Array<string>
   * }} params - Parameters.
   */
  constructor ({
    words,
  }) {
    this.words = words
  }

  /**
   * Factory method.
   *
   * @param {{
   *   words: Array<string>
   * }} params - Parameters.
   * @returns {NpmRunArguments} Instance of this class.
   */
  static create ({
    words,
  }) {
    return new this({
      words,
    })
  }

  /**
   * Read the script an `npm run` or `npm test` runs, and the workspaces it selects.
   *
   * @param {{
   *   inheritedIgnoreScripts?: boolean
   * }} [params] - Parameters, with whether an outer npm passed down `--ignore-scripts`.
   * @returns {{
   *   scriptName: string
   *   workspaceNames: Array<string>
   *   allWorkspaces: boolean
   *   includesRoot: boolean
   *   ignoresScripts: boolean
   *   prefix: string | null
   *   nodeOptions: string | null
   * } | null} The run, or null when the command runs no script.
   */
  parse ({
    inheritedIgnoreScripts = false,
  } = {}) {
    if (basename(this.words[0]) !== 'npm') {
      return null
    }

    const tokens = this.constructor.readTokens(this.words.slice(1))
    const [subcommand, runName] = tokens.filter(it => 'positional' in it)
      .map(it => it.positional)
    const scriptName = this.constructor.resolveScriptName({
      subcommand,
      runName,
    })

    if (scriptName === null) {
      return null
    }

    const options = tokens.filter(it => 'option' in it)
      .map(it => it.option)

    return {
      scriptName,
      workspaceNames: options.filter(it => it.key === 'workspace' && it.value !== '')
        .map(it => it.value),
      allWorkspaces: this.constructor.readLastFlag({
        options,
        key: 'workspaces',
      }),
      includesRoot: this.constructor.readLastFlag({
        options,
        key: 'include-workspace-root',
      }),
      ignoresScripts: this.constructor.readLastFlag({
        options,
        key: 'ignore-scripts',
        fallback: inheritedIgnoreScripts,
      }),
      prefix: this.constructor.readLastValue({
        options,
        key: 'prefix',
      }),
      nodeOptions: this.constructor.readLastValue({
        options,
        key: 'node-options',
      }),
    }
  }

  /**
   * Read npm arguments into positionals and options, each option with its value, as nopt does.
   *
   * @param {Array<string>} args - Arguments after `npm`.
   * @returns {Array<{ positional: string } | { option: { key: string, value: string } }>} Tokens.
   */
  static readTokens (args) {
    if (args.length === 0) {
      return []
    }

    const [word, ...rest] = args

    if (word === '--') {
      return rest.map(it => ({ positional: it }))
    }

    if (!word.startsWith('-') || word === '-') {
      return [
        { positional: word },
        ...this.readTokens(rest),
      ]
    }

    const option = this.readOption(word)
    const takesNext = option.value === null
      && rest.length > 0
      && this.takesWord({
        key: option.key,
        next: rest[0],
      })
    const givenValue = takesNext
      ? rest[0]
      : option.value ?? this.defaultValue(option.key)
    const value = option.isNegated
      ? NEGATED_WORDS.get(givenValue) ?? givenValue
      : givenValue

    return [
      {
        option: {
          key: option.key,
          value,
        },
      },
      ...this.readTokens(takesNext
        ? rest.slice(1)
        : rest),
    ]
  }

  /**
   * Check whether an option with no inline value takes the next word as its value, as nopt does.
   *
   * @param {{
   *   key: string
   *   next: string
   * }} params - Parameters.
   * @returns {boolean} true when it does.
   */
  static takesWord ({
    key,
    next,
  }) {
    if (VALUE_KEYS.includes(key)) {
      return next !== '--'
        && !(STRING_KEYS.includes(key) && OPTION_WORD_PATTERN.test(next))
    }

    return BOOLEAN_WORDS.includes(next)
      || (MIXED_VALUES.get(key) ?? []).includes(next)
  }

  /**
   * Read the key of an option word, the value it carries after `=`, and whether `--no-` negates it.
   *
   * @param {string} word - Option word.
   * @returns {{ key: string, value: string | null, isNegated: boolean }} Option.
   */
  static readOption (word) {
    const [flag, ...valueParts] = word.split('=')
    const name = flag.replace(/^-+/u, '')
    const inlineValue = valueParts.length > 0
      ? valueParts.join('=')
      : null

    const isNegated = flag.startsWith('--') && name.startsWith('no-')
    const key = isNegated
      ? name.slice('no-'.length)
      : name

    return {
      key: SHORTHAND_KEYS.get(key) ?? key,
      value: inlineValue,
      isNegated,
    }
  }

  /**
   * Name the value an option takes when the command gives it none.
   *
   * @param {string} key - Option key.
   * @returns {string} Value.
   */
  static defaultValue (key) {
    return VALUE_KEYS.includes(key)
      ? ''
      : 'true'
  }

  /**
   * Read a boolean option, where its last value wins.
   *
   * @param {{
   *   options: Array<{ key: string, value: string }>
   *   key: string
   *   fallback?: boolean
   * }} params - Parameters.
   * @returns {boolean} The value, the fallback when the option is absent.
   */
  static readLastFlag ({
    options,
    key,
    fallback = false,
  }) {
    const last = options.findLast(it => it.key === key)

    return last
      ? !FALSE_WORDS.includes(last.value)
      : fallback
  }

  /**
   * Read the last non-empty value of an option.
   *
   * @param {{
   *   options: Array<{ key: string, value: string }>
   *   key: string
   * }} params - Parameters.
   * @returns {string | null} The value, or null when the option is absent.
   */
  static readLastValue ({
    options,
    key,
  }) {
    return options.findLast(it => it.key === key && it.value !== '')
      ?.value
      ?? null
  }

  /**
   * Name the script an npm subcommand runs.
   *
   * @param {{
   *   subcommand: string | undefined
   *   runName: string | undefined
   * }} params - Parameters.
   * @returns {string | null} The script name, or null when the subcommand runs none.
   */
  static resolveScriptName ({
    subcommand,
    runName,
  }) {
    if (RUN_SUBCOMMANDS.includes(subcommand)) {
      return runName ?? null
    }

    if (TEST_SUBCOMMANDS.includes(subcommand)) {
      return 'test'
    }

    return null
  }
}
