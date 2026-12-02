import {
  execFileSync,
} from 'node:child_process'

export default class ResidentMemorySnapshot {
  /**
   * Constructor.
   *
   * @param {{
   *   processCount: number
   * }} params - Parameters.
   */
  constructor ({
    processCount,
  }) {
    this.processCount = processCount
  }

  /**
   * Factory method.
   *
   * @param {{
   *   processCount?: number
   * }} [params] - Parameters.
   * @returns {ResidentMemorySnapshot} Instance of this class.
   */
  static create ({
    processCount = 10,
  } = {}) {
    return new this({
      processCount,
    })
  }

  /**
   * List the processes holding the most resident memory.
   *
   * @returns {string} One line per process, largest first.
   */
  capture () {
    try {
      return execFileSync('ps', ['-axo', 'pid=,rss=,comm='], { encoding: 'utf8' })
        .split('\n')
        .map(it => it.trim()
          .match(/^(\d+)\s+(\d+)\s+(.*)$/u))
        .filter(it => it !== null)
        .map(([, pid, rssKilobytes, command]) => ({
          pid,
          rssKilobytes: Number(rssKilobytes),
          command,
        }))
        .toSorted((left, right) => right.rssKilobytes - left.rssKilobytes)
        .slice(0, this.processCount)
        .map(it => `${it.pid} ${Math.round(it.rssKilobytes / 1024)}MB ${it.command}`)
        .join('\n')
    } catch (error) {
      return `unavailable: ${error.message}`
    }
  }
}
