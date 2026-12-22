import {
  execFileSync,
} from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  fileURLToPath,
} from 'node:url'

const readKitFile = relativePath => readFileSync(
  fileURLToPath(new URL(`../../../kit/skills/hora-setup/${relativePath}`, import.meta.url)),
  'utf8'
)

describe('kit/skills/hora-setup/SKILL.md', () => {
  const text = readKitFile('SKILL.md')

  describe('frontmatter', () => {
    test('should name the skill hora-setup', () => {
      expect(text)
        .toMatch(/^---\nname: hora-setup\ndescription: [^\n]+\n---\n/u)
    })
  })

  describe('template of a row', () => {
    const cases = [
      {
        name: 'comes from the resolved stack',
        pattern: /`\.hora\/stack\/resolved\.json`[\s\S]*`origins\[\]\.template`/u,
      },
      {
        name: 'is the newest tag of the repository inside the tags range',
        pattern: /newest tag of `repository` inside the `tags` range/u,
      },
      {
        name: 'records the tag taken',
        pattern: /<!-- template: <repository> <tag taken>/u,
      },
      {
        name: 'is null for a row that adopts an existing repository',
        pattern: /`template: null`[\s\S]*adopts an existing repository/u,
      },
      {
        name: 'stops and asks when an adopted row has no Directory',
        pattern: /`template: null` means[^\n]*`Directory`[^\n]*stop and ask/u,
      },
      {
        name: 'names the Boilerplate cell when it is what removed the template',
        pattern: /`template: null` means[^\n]*stop and ask[^\n]*`package` and a `catalogRow\.Boilerplate` that starts with `none`[^\n]*`docs\/stack\/README\.md`[^\n]*as well/u,
      },
      {
        name: 'names both fixes when an adopted row has no Directory',
        pattern: /`template: null` means[^\n]*stop and ask[^\n]*raise the origin package to a release that declares a `template`[^\n]*declare a `Directory`/u,
      },
    ]

    test.each(cases)('$name', ({ pattern }) => {
      expect(text)
        .toMatch(pattern)
    })
  })

  describe('repository layout declaration', () => {
    test('should read the layout from the entry point resolved with what it inherits', () => {
      expect(text)
        .toMatch(/repository layout is read from the entry point `specs\/<version>\/spec\.md`, resolved with the sections it inherits/u)
    })

    test('should not demand the layout be written in this version\'s entry point', () => {
      expect(text)
        .not
        .toMatch(/must be written in the entry point/u)
    })

    test('should still refuse a layout written only in a feature file', () => {
      expect(text)
        .toMatch(/Written only in a feature file, it does not count as the declaration/u)
    })
  })

  describe('names that become paths', () => {
    test('should stop on a project name, Repository or Directory that leaves the project or carries code', () => {
      expect(text)
        .toMatch(/Settle the project name first[^\n]*every `Repository` and `Directory`[^\n]*`\^\[A-Za-z0-9_\]\[A-Za-z0-9\._-\]\*\$`[^\n]*no `\.\.`[^\n]*stop and ask/u)
    })

    test('should write a directory into the root lint config as a quoted string', () => {
      expect(text)
        .toMatch(/Write the entry exactly as declared[^\n]*a quoted string in the lint config/u)
    })
  })

  describe('stack digest', () => {
    const [, script] = text.match(/```\n(set -o pipefail\n[\s\S]*?)```/u)

    const cases = [
      {
        title: 'no file under an existing directory',
        input: { fileHash: {} },
        expected: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      },
      {
        title: 'one file',
        input: { fileHash: { 'a.md': 'a\n' } },
        expected: '21448b45832e1bf37da3889c4dac561ec27b5a528ff6067a218b874616f4eb66',
      },
    ]

    test.each(cases)('should be the same on every OS for $title', ({ input, expected }) => {
      const projectPath = mkdtempSync(path.join(os.tmpdir(), 'hora-setup-'))
      const stackPath = path.join(projectPath, 'docs/stack')

      mkdirSync(stackPath, { recursive: true })
      Object.entries(input.fileHash)
        .forEach(([fileName, content]) => {
          writeFileSync(path.join(stackPath, fileName), content)
        })

      const received = execFileSync('bash', ['-c', script], { cwd: projectPath, encoding: 'utf8' })

      rmSync(projectPath, { force: true, recursive: true })

      expect(received)
        .toBe(`${expected}  -\n`)
    })
  })

  describe('stack layout', () => {
    test('should stop and ask when the resolved layout is anything but multi-repo', () => {
      expect(text)
        .toMatch(/\| `stack\.layout` in `\.hora\/stack\/resolved\.json` is not `multi-repo` \| \*\*stop and ask/u)
    })
  })

  describe('existing row directory', () => {
    test('should count as fetched only when it is its own repository, else stop and ask', () => {
      expect(text)
        .toMatch(/already exists, skip steps 1 to 4[^\n]*`git -C <dir> rev-parse --show-toplevel` prints the directory itself[^\n]*stop and ask/u)
    })
  })

  describe('record in .hora/tree/<repository>.md', () => {
    const cases = [
      {
        name: 'starts with the format line',
        pattern: /```markdown\n<!-- tree-format: 3 -->\n# /u,
      },
      {
        name: 'holds the fixed section How to check',
        pattern: /\n## How to check\n/u,
      },
      {
        name: 'holds the fixed section Dependency files',
        pattern: /\n## Dependency files\n/u,
      },
      {
        name: 'holds the fixed section Internal packages',
        pattern: /\n## Internal packages\n/u,
      },
      {
        name: 'keeps the directory and environment sections',
        pattern: /\n## Directory layout\n[\s\S]*\n## Environment\n/u,
      },
      {
        name: 'takes the digest with a NUL-safe pipeline',
        pattern: /-print0[\s\S]*sort -z[\s\S]*xargs -0 -r shasum/u,
      },
      {
        name: 'fails the digest pipeline on any unreadable file',
        pattern: /set -o pipefail/u,
      },
      {
        name: 'stops and writes no digest where a file cannot be read',
        pattern: /unreadable[^\n]*stop[^\n]*no digest/iu,
      },
      {
        name: 'names the stale condition in one section other skills can point to',
        pattern: /\n### When a tree record is stale\n[\s\S]*no format line, or another[\s\S]*by content, never by time[\s\S]*differs from the tag the row's initial commit names[\s\S]*\n\*\*A rewrite carries over/u,
      },
      {
        name: 'states the stale condition once',
        pattern: /^(?!.*no format line, or another[\s\S]*no format line, or another)/su,
      },
      {
        name: 'is rewritten when the format line is absent or another',
        pattern: /no format line, or another than `<!-- tree-format: 3 -->`/u,
      },
      {
        name: 'treats a format-2 record as stale rather than current',
        pattern: /^(?!.*<!-- tree-format: 2 -->)/su,
      },
      {
        name: 'is rewritten when docs/stack/ or .hora/stack/ change, by content',
        pattern: /`docs\/stack\/` or `\.hora\/stack\/`[^\n]*by content, never by time/u,
      },
      {
        name: 'is rewritten when its tag differs from the tag the row was fetched at',
        pattern: /tag in its `template:` line differs from the tag the row's initial commit names/u,
      },
      {
        name: 'holds the kept-by-hand marker only in prose, never nested in a comment',
        pattern: /^(?!.*<!-- [^\n]*<!-- kept by hand)/su,
      },
      {
        name: 'keeps a section marked kept by hand',
        pattern: /every section that has the line `<!-- kept by hand -->` right under its heading/u,
      },
      {
        name: 'keeps an existing section that differs from the tree on a format upgrade',
        pattern: /Where the file has no format line or an older one[^\n]*Where an existing section differs from what the tree gives, keep the existing text/u,
      },
      {
        name: 'writes the format, template and digest lines on a format upgrade',
        pattern: /format upgrade[^\n]*Write the format line and the `template:` and `stack digest:` lines/u,
      },
      {
        name: 'marks only the kept sections of a format upgrade as kept by hand',
        pattern: /keep the existing text instead, put `<!-- kept by hand -->` under its heading/u,
      },
      {
        name: 'fails the digest when find cannot read a directory of the first loop pass',
        pattern: /find "\$d" -type f -print0 \|\| exit 1/u,
      },
      {
        name: 'asks a person for the commands of an adopted row, per asking.md',
        pattern: /adopted row[^\n]*ask[^\n]*`\.\.\/hora\/references\/asking\.md`/u,
      },
      {
        name: 'writes the answer itself, marked kept by hand',
        pattern: /Write the answer into the section[^\n]*`<!-- kept by hand -->`/u,
      },
      {
        name: 'tells no person to edit a file under .hora/',
        pattern: /^(?!.*(a person writes the commands|person who edits|a person adds|edit this file))/su,
      },
    ]

    test.each(cases)('$name', ({ pattern }) => {
      expect(text)
        .toMatch(pattern)
    })
  })

  describe('source priority', () => {
    test('should rank the repository, docs/stack/, .hora/stack/, and call .hora/tree/ a copy', () => {
      expect(text)
        .toMatch(/1\. The real repository[\s\S]*2\. `docs\/stack\/`[\s\S]*3\. `\.hora\/stack\/`[\s\S]*`\.hora\/tree\/` is a copy, never a source/u)
    })
  })

  describe('text', () => {
    test('should hold no em dash', () => {
      expect(text)
        .not.toContain('—')
    })

    test('should stay under the size of a file the commit hook accepts', () => {
      expect(Buffer.byteLength(text))
        .toBeLessThan(20000)
    })
  })
})

describe('kit/skills/hora-setup/references/handbook.md', () => {
  const text = readKitFile('references/handbook.md')

  describe('entry point', () => {
    test('should treat docs/stack/README.md as an optional override', () => {
      expect(text)
        .toMatch(/`docs\/stack\/README\.md`[^\n]*optional/u)
    })

    test('should not stop a run for a missing docs/stack/README.md', () => {
      expect(text)
        .not.toMatch(/entry point[^\n]*is missing[^\n]*stop and ask/iu)
    })
  })

  describe('where the pages come from', () => {
    test('should read each page from origins[].pages of the resolved stack', () => {
      expect(text)
        .toMatch(/`\.hora\/stack\/resolved\.json`[\s\S]*`origins\[\]\.pages`/u)
    })
  })

  describe('text', () => {
    test('should hold no em dash', () => {
      expect(text)
        .not.toContain('—')
    })

    test('should stay under the size of a file the commit hook accepts', () => {
      expect(Buffer.byteLength(text))
        .toBeLessThan(20000)
    })
  })
})
