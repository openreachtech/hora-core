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

    test('should wait for an explicit server protocol before writing a contract for an undeclared backend', () => {
      const received = readFileSync(new URL('../../../kit/skills/hora-plan/SKILL.md', import.meta.url), 'utf8')

      expect(received)
        .toContain('If the backend is undeclared, use the protocol named in the server row. If absent, ask which protocol that server uses (`undefined-detail`, `blocking: yes`) and write no contract for it until answered.')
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
        .toMatch(/missing from a consuming row's `consumes`[^.]+stop and ask \(`contradiction`, `blocking: yes`\)/u)
      expect(received)
        .toContain('Write no contracts or tasks until resolved.')
    })

    test('should reject origins outside the selected stack, except origins with no role', () => {
      expect(received)
        .toMatch(/every repository row[^\n]+`stack\.backend`[^\n]+`stack\.frontends`[^\n]+no `role`/iu)
      expect(received)
        .toMatch(/If an origin is ineligible,[^.]+stop and ask \(`contradiction`, `blocking: yes`\)/u)
    })

    test('should skip a server with an undeclared backend even when its protocol uses a legacy name', () => {
      expect(received)
        .toContain('If the backend is undeclared, skip all protocol checks for its servers, including legacy names.')
    })

    test('should accept a legacy name only when it uniquely identifies a declared protocol', () => {
      expect(received)
        .toMatch(/legacy name[^\n]+case-insensitively[^\n]+before `@`[^\n]+exactly one ID/u)
      expect(received)
        .toMatch(/legacy name has no match or several[^\n]+stop and ask/u)
    })

    test('should ask to change the stack or the protocol when an explicit protocol is unsupported', () => {
      expect(received)
        .toMatch(/ask for a protocol only if the needed default is `null`/iu)
      expect(received)
        .toMatch(/for an unsupported protocol, ask whether to change the server's protocol or the stack/iu)
    })

    test('should record an undeclared origin and skip only that row', () => {
      expect(received)
        .toMatch(/`serves` and `consumes` are both empty and its `defaultProtocol` is `null`[^.]+undeclared/u)
      expect(received)
        .toMatch(/Record `protocols not declared for <origin>`[^.]+skip only that row's protocol check/u)
    })
  })
})

describe('skills/hora-plan/references/protocol-handover.md', () => {
  describe('protocol rule sources', () => {
    const received = readFileSync(new URL('../../../kit/skills/hora-plan/references/protocol-handover.md', import.meta.url), 'utf8')

    test('should prefer the protocol pack and fall back to artifacts for each missing rule', () => {
      expect(received)
        .toMatch(/protocol pack skill[^\n]+operation kinds and contract format[\s\S]+For each rule the skill lacks, or if no skill matches, read the backend origin's `origins\[\]\.pages\.artifacts`[^\n]+Stop and ask only if neither supplies that rule/u)
    })

    test('should preserve the format and extension from protocol guidance outside the two Markdown protocols', () => {
      expect(received)
        .toContain('Use `.md` for `action-call@1` and `rest@1`. For other protocols, keep the format and extension their guidance specifies.')
    })
  })
})
