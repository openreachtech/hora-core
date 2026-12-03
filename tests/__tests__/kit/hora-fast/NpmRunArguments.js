import NpmRunArguments from '../../../../kit/skills/hora-fast/scripts/NpmRunArguments.mjs'

describe('NpmRunArguments', () => {
  describe('#parse()', () => {
    describe('when the command runs a script', () => {
      const cases = [
        {
          command: 'npm test',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm -w core t',
          expected: { scriptName: 'test', workspaceNames: ['core'], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm --loglevel warn -w core run unit',
          expected: { scriptName: 'unit', workspaceNames: ['core'], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm -C packages/app rum unit',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm run -w core -- unit',
          expected: { scriptName: 'unit', workspaceNames: ['core'], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm run unit -- -w 2',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm --workspace=core --workspace docs -w=web run-script unit',
          expected: { scriptName: 'unit', workspaceNames: ['core', 'docs', 'web'], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm run unit -ws --include-workspace-root=true --include-workspace-root=false',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: true, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm run unit -ws -iwr',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: true, includesRoot: true, ignoresScripts: false },
        },
        {
          command: 'npm run unit --workspaces --no-workspaces',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm --workspaces false run unit',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm --silent run unit',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm run unit --ws',
          expected: { scriptName: 'unit', workspaceNames: [], allWorkspaces: true, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm --color always test',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm --tag -w core run unit',
          expected: { scriptName: 'unit', workspaceNames: ['core'], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm test --ignore-scripts',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: true },
        },
        {
          command: 'npm test --ignore-scripts --no-ignore-scripts=true',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
        {
          command: 'npm test --no-ignore-scripts false',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: true },
        },
        {
          command: 'npm --no-color always test',
          expected: { scriptName: 'test', workspaceNames: [], allWorkspaces: false, includesRoot: false, ignoresScripts: false },
        },
      ]

      test.each(cases)('should read it as npm does: $command', ({ command, expected }) => {
        const received = NpmRunArguments.create({ words: command.split(' ') })
          .parse()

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
})
