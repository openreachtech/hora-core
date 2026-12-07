import {
  readFileSync,
} from 'node:fs'

describe('skills/hora-plan/SKILL.md', () => {
  describe('spec verification', () => {
    test('should require the stack check before contract derivation', () => {
      const received = readFileSync(new URL('../../../kit/skills/hora-plan/SKILL.md', import.meta.url), 'utf8')

      expect(received)
        .toMatch(/## 2\. Verify the spec[\s\S]*\]\(\.\/references\/stack-check\.md\)[\s\S]*## 3\. Derive the contracts/u)
    })
  })
})

describe('skills/hora-plan/references/stack-check.md', () => {
  describe('stack compatibility', () => {
    const received = readFileSync(new URL('../../../kit/skills/hora-plan/references/stack-check.md', import.meta.url), 'utf8')

    test('should check the origin of every repository row', () => {
      expect(received)
        .toMatch(/every repository row[^.]+`Origin`[^.]+`origins\[\]\.name`/iu)
    })

    test('should require the backend origin to serve each API server protocol', () => {
      expect(received)
        .toMatch(/each API server[^.]+protocol[^.]+backend origin's `serves`/iu)
    })

    test('should require every consuming row to consume the protocol', () => {
      expect(received)
        .toMatch(/`consumes` of every consuming row/u)
    })

    test('should stop and ask before writing contracts when a consumer lacks the protocol', () => {
      expect(received)
        .toMatch(/missing from a consuming row's `consumes`[^.]+stop and ask[^.]+`blocking: yes`/u)
    })

    test('should record an undeclared origin and skip only that row', () => {
      expect(received)
        .toMatch(/`serves` and `consumes` are both empty and its `defaultProtocol` is `null`[^.]+undeclared/u)
      expect(received)
        .toMatch(/Record `protocols not declared for <origin>`[^.]+skip only that row's protocol check/u)
    })
  })
})
