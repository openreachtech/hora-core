import HoraCoreCli from '../../../lib/equip/HoraCoreCli.js'

describe('HoraCoreCli', () => {
  describe('.get:usageText', () => {
    describe('when the uninstall command is described', () => {
      test('should name the removal of your own entries named like a kit entry', () => {
        const received = HoraCoreCli.usageText

        expect(received)
          .toContain([
            '  uninstall  Remove every entry this package installed, and any of your own',
            '             named like a kit entry (such as .claude/skills/hora-setup)',
          ].join('\n'))
      })
    })
  })
})
