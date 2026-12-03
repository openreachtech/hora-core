import {
  basename,
} from 'node:path'

import {
  CONFIG_KEYS,
  STRING_KEYS,
  VALUE_KEYS,
} from './NpmConfigKeys.mjs'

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
const ENVIRONMENT_KEY_PATTERN = /^npm_config_/iu
const ENVIRONMENT_LIST_SEPARATOR = '\n\n'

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
   *   environment?: Record<string, string | undefined>
   * }} [params] - Parameters, with the environment whose `npm_config_*` variables npm reads below the command.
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
    environment = {},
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
    const configured = this.constructor.readEnvironment(environment)
    const commandWorkspaceNames = options.filter(it => it.key === 'workspace' && it.value !== '')
      .map(it => it.value)
    const workspaceNames = commandWorkspaceNames.length > 0
      ? commandWorkspaceNames
      : (configured.get('workspace') ?? '').split(ENVIRONMENT_LIST_SEPARATOR)
        .filter(it => it !== '')
    const flagOf = key => this.constructor.readLastFlag({
      options,
      key,
      fallback: this.constructor.readConfiguredFlag({
        configured,
        key,
      }),
    })

    return {
      scriptName,
      workspaceNames,
      allWorkspaces: flagOf('workspaces'),
      includesRoot: flagOf('include-workspace-root'),
      ignoresScripts: flagOf('ignore-scripts'),
      prefix: this.constructor.readLastValue({
        options,
        key: 'prefix',
      }),
      nodeOptions: options.findLast(it => it.key === 'node-options')
        ?.value
        ?? configured.get('node-options')
        ?? null,
    }
  }

  /**
   * Read the `npm_config_*` variables npm takes as its environment config layer.
   *
   * @param {Record<string, string | undefined>} environment - Environment.
   * @returns {Map<string, string>} Config values by key.
   */
  static readEnvironment (environment) {
    return new Map(Object.entries(environment)
      .filter(([name, value]) => ENVIRONMENT_KEY_PATTERN.test(name) && typeof value === 'string' && value !== '')
      .map(([name, value]) => [
        name.slice('npm_config_'.length)
          .replace(/(?!^)_/gu, '-')
          .toLowerCase(),
        value,
      ]))
  }

  /**
   * Read a boolean config value, false when it is absent.
   *
   * @param {{
   *   configured: Map<string, string>
   *   key: string
   * }} params - Parameters.
   * @returns {boolean} The value.
   */
  static readConfiguredFlag ({
    configured,
    key,
  }) {
    return configured.has(key)
      && !FALSE_WORDS.includes(configured.get(key))
  }

  /**
   * Check whether an environment makes npm skip pre and post scripts.
   *
   * @param {Record<string, string | undefined>} environment - Environment.
   * @returns {boolean} true when it does.
   */
  static readsIgnoreScripts (environment) {
    return this.readConfiguredFlag({
      configured: this.readEnvironment(environment),
      key: 'ignore-scripts',
    })
  }

  /**
   * Build the environment npm hands its scripts, which exports `ignore-scripts` when set and nothing of the workspace flags.
   *
   * @param {{
   *   environment: Record<string, string | undefined>
   *   ignoresScripts: boolean
   * }} params - Parameters.
   * @returns {Record<string, string | undefined>} Environment.
   */
  static exportEnvironment ({
    environment,
    ignoresScripts,
  }) {
    if (ignoresScripts) {
      return {
        ...environment,
        npm_config_ignore_scripts: 'true',
      }
    }

    return Object.hasOwn(environment, 'npm_config_ignore_scripts')
      ? {
        ...environment,
        npm_config_ignore_scripts: '',
      }
      : environment
  }

  /**
   * Check whether the command line turns workspaces off, which keeps npm from looking above the package.
   *
   * @param {Array<string>} words - Command words, from `npm` on.
   * @returns {boolean} true when it does.
   */
  static disablesWorkspaces (words) {
    const options = this.readTokens(words.slice(1))
      .filter(it => 'option' in it)
      .map(it => it.option)

    return !this.readLastFlag({
      options,
      key: 'workspaces',
      fallback: true,
    })
  }

  /**
   * Expand an unambiguous abbreviation of a config key, as nopt does.
   *
   * @param {string} key - Key as the command gives it.
   * @returns {string} Full key, or the key itself.
   */
  static expandAbbreviation (key) {
    const matches = CONFIG_KEYS.filter(it => it.startsWith(key))

    return !CONFIG_KEYS.includes(key) && matches.length === 1
      ? matches[0]
      : key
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
      key: SHORTHAND_KEYS.get(key) ?? this.expandAbbreviation(key),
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
