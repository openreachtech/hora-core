import PackageManifest from '../../../../kit/skills/hora-fast/scripts/PackageManifest.mjs'

describe('PackageManifest', () => {
  describe('.parse()', () => {
    const cases = [
      {
        title: 'a manifest saved with a byte order mark',
        text: '\uFEFF{"scripts":{"test":"jest"},"workspaces":["packages/*"]}',
        expected: { scripts: { test: 'jest' }, workspaces: ['packages/*'] },
      },
      {
        title: 'a malformed manifest',
        text: '{"scripts":',
        expected: { scripts: {}, workspaces: [] },
      },
      {
        title: 'a missing manifest',
        text: null,
        expected: { scripts: {}, workspaces: [] },
      },
    ]

    test.each(cases)('should read it as npm does: $title', ({ text, expected }) => {
      const received = PackageManifest.parse(text)

      expect({ ...received })
        .toEqual(expected)
    })
  })

  describe('#listRunScripts()', () => {
    const cases = [
      {
        title: 'a script with its pre and post scripts',
        scripts: { test: 'jest', pretest: 'lint' },
        scriptName: 'test',
        ignoresScripts: false,
        expected: [{ name: 'pretest', text: 'lint' }, { name: 'test', text: 'jest' }, { name: 'posttest', text: undefined }],
      },
      {
        title: 'a script under --ignore-scripts',
        scripts: { test: 'jest', pretest: 'lint' },
        scriptName: 'test',
        ignoresScripts: true,
        expected: [{ name: 'test', text: 'jest' }],
      },
      {
        title: 'the env script npm provides',
        scripts: { preenv: 'jest' },
        scriptName: 'env',
        ignoresScripts: false,
        expected: [{ name: 'preenv', text: 'jest' }, { name: 'env', text: 'env' }, { name: 'postenv', text: undefined }],
      },
      {
        title: 'a missing script beside its pre script',
        scripts: { pretest: 'jest' },
        scriptName: 'test',
        ignoresScripts: false,
        expected: [],
      },
    ]

    test.each(cases)('should list what npm runs: $title', ({ scripts, scriptName, ignoresScripts, expected }) => {
      const received = PackageManifest.create({ scripts })
        .listRunScripts({
          scriptName,
          ignoresScripts,
        })

      expect(received)
        .toEqual(expected)
    })
  })
})
