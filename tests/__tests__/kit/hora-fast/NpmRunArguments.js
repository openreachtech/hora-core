import NpmRunArguments from '../../../../kit/skills/hora-fast/scripts/NpmRunArguments.mjs'

const TEST_RUN = {
  scriptName: 'test',
  workspaceNames: [],
  allWorkspaces: false,
  includesRoot: false,
  ignoresScripts: false,
  prefix: null,
  nodeOptions: null,
}

describe('NpmRunArguments', () => {
  describe('#parse()', () => {
    describe('when the command runs a script', () => {
      const cases = [
        {
          command: 'npm test',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm -w core t',
          expected: { scriptName: 'test', workspaceNames: ['core'], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm --loglevel warn -w core run unit',
          expected: { scriptName: 'unit', workspaceNames: ['core'], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm -C packages/app rum unit',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: 'packages/app', nodeOptions: null },
        },
        {
          command: 'npm run -w core -- unit',
          expected: { scriptName: 'unit', workspaceNames: ['core'], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm run unit -- -w 2',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm --workspace=core --workspace docs -w=web run-script unit',
          expected: { scriptName: 'unit', workspaceNames: ['core', 'docs', 'web'], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm run unit -ws --include-workspace-root=true --include-workspace-root=false',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: true, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm run unit -ws -iwr',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: true, includesRoot: true, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm run unit --workspaces --no-workspaces',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm --workspaces false run unit',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm --silent run unit',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm run unit --ws',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: true, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm --color always test',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm --tag -w core run unit',
          expected: { scriptName: 'unit', workspaceNames: ['core'], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm test --ignore-scripts',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: true, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm test --ignore-scripts --no-ignore-scripts=true',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm test --no-ignore-scripts false',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: true, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm --no-color always test',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm --prefix=/work/app -w core --node-options --enable-source-maps test',
          expected: { scriptName: 'test', workspaceNames: ['core'], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: '/work/app', nodeOptions: '--enable-source-maps' },
        },
        {
          command: 'npm run unit',
          environment: { npm_config_ignore_scripts: 'true' },
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: true, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm run unit --no-ignore-scripts',
          environment: { NPM_CONFIG_IGNORE_SCRIPTS: 'true' },
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false, prefix: null, nodeOptions: null },
        },
        {
          command: 'npm --node-opt=--enable-source-maps --ignore-s test',
          expected: { ...TEST_RUN, ignoresScripts: true, nodeOptions: '--enable-source-maps' },
        },
        {
          command: 'npm --works --no-ignore-scr test',
          expected: TEST_RUN,
        },
        {
          command: 'npm --node-options=--trace-warnings --node-options= test',
          expected: { ...TEST_RUN, nodeOptions: '' },
        },
        {
          command: 'npm test',
          environment: { npm_config_workspace: 'core\n\ndocs', npm_config_workspaces: 'true', npm_config_include_workspace_root: 'true' },
          expected: { ...TEST_RUN, workspaceNames: ['core', 'docs'], allWorkspaces: true, includesRoot: true },
        },
        {
          command: 'npm test -w web --no-workspaces',
          environment: { npm_config_workspace: 'core', npm_config_workspaces: 'true', npm_config_prefix: '/opt/npm' },
          expected: { ...TEST_RUN, workspaceNames: ['web'] },
        },
        {
          command: 'npm test',
          environment: { npm_config_node_options: '--trace-warnings', npm_config_ignore_scripts: '' },
          expected: { ...TEST_RUN, nodeOptions: '--trace-warnings' },
        },
      ]

      test.each(cases)('should read it as npm does: $command', ({ command, environment = {}, expected }) => {
        const received = NpmRunArguments.create({ words: command.split(' ') })
          .parse({ environment })

        expect(received)
          .toEqual(expected)
      })
    })

    describe('when the command runs no script', () => {
      const cases = [
        { command: 'npm install jest' },
        { command: 'npm run' },
        { command: 'npm --loglevel run' },
        { command: 'npm --loglevel -w core run unit' },
        { command: 'npx jest' },
      ]

      test.each(cases)('should return null: $command', ({ command }) => {
        const received = NpmRunArguments.create({ words: command.split(' ') })
          .parse()

        expect(received)
          .toBeNull()
      })
    })
  })

  describe('.disablesWorkspaces()', () => {
    const cases = [
      { command: 'npm test --no-workspaces', expected: true },
      { command: 'npm test --workspaces=false', expected: true },
      { command: 'npm test', expected: false },
      { command: 'npm test --no-workspaces --workspaces', expected: false },
      { command: 'npm test -- --no-workspaces', expected: false },
    ]

    test.each(cases)('should tell whether the command line turns workspaces off: $command', ({ command, expected }) => {
      const received = NpmRunArguments.disablesWorkspaces(command.split(' '))

      expect(received)
        .toBe(expected)
    })
  })

  describe('.exportEnvironment()', () => {
    const cases = [
      { title: 'with --ignore-scripts', environment: {}, ignoresScripts: true, expected: { npm_config_ignore_scripts: 'true' } },
      { title: 'without it, from an environment lacking the variable', environment: { HOME: '/home' }, ignoresScripts: false, expected: { HOME: '/home' } },
      { title: 'without it, from an environment holding the variable', environment: { npm_config_ignore_scripts: 'true' }, ignoresScripts: false, expected: { npm_config_ignore_scripts: '' } },
    ]

    test.each(cases)('should export ignore-scripts as npm does: $title', ({ environment, ignoresScripts, expected }) => {
      const received = NpmRunArguments.exportEnvironment({
        environment,
        ignoresScripts,
      })

      expect(received)
        .toEqual(expected)
    })
  })
})
