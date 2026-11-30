import {
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import {
  join,
} from 'node:path'
import {
  setTimeout as sleep,
} from 'node:timers/promises'

export default class HeavyCommandQueue {
  /**
   * Constructor.
   *
   * @param {{
   *   directoryPath: string
   *   command: string
   *   pid: number
   *   pollMilliseconds: number
   *   onWait: (holder: object | null) => void
   * }} params - Parameters.
   */
  constructor ({
    directoryPath,
    command,
    pid,
    pollMilliseconds,
    onWait,
  }) {
    this.directoryPath = directoryPath
    this.command = command
    this.pid = pid
    this.pollMilliseconds = pollMilliseconds
    this.onWait = onWait
    this.ticketName = null
  }

  /**
   * Factory method.
   *
   * @param {{
   *   directoryPath: string
   *   command: string
   *   pid?: number
   *   pollMilliseconds?: number
   *   onWait?: (holder: object | null) => void
   * }} params - Parameters.
   * @returns {HeavyCommandQueue} Instance of this class.
   */
  static create ({
    directoryPath,
    command,
    pid = process.pid,
    pollMilliseconds = 1000,
    onWait = () => {},
  }) {
    return new this({
      directoryPath,
      command,
      pid,
      pollMilliseconds,
      onWait,
    })
  }

  /**
   * Check whether a process is still running.
   *
   * @param {number} pid - Process to check.
   * @returns {boolean} true while it runs.
   */
  static isAlive (pid) {
    try {
      process.kill(pid, 0)

      return true
    } catch (error) {
      return error.code === 'EPERM'
    }
  }

  /**
   * Take a ticket and wait until every live ticket ahead of it has left.
   *
   * @returns {Promise<void>} Resolves once this caller holds the queue.
   */
  async enter () {
    mkdirSync(this.directoryPath, { recursive: true })

    this.ticketName = this.writeTicket()

    await this.waitForTurn({
      reportedHolderName: null,
    })
  }

  /**
   * Give the queue to the next caller.
   */
  leave () {
    if (this.ticketName === null) {
      return
    }

    rmSync(join(this.directoryPath, this.ticketName), { force: true })
    this.ticketName = null
  }

  /**
   * Poll until this caller's ticket is the first live one, reporting each new holder once.
   *
   * @param {{
   *   reportedHolderName: string | null
   * }} params - Parameters.
   * @returns {Promise<void>} Resolves once this caller holds the queue.
   */
  async waitForTurn ({
    reportedHolderName,
  }) {
    const holderName = this.findLiveHolderName()

    if (holderName === this.ticketName) {
      return
    }

    if (holderName !== reportedHolderName) {
      this.onWait(this.readTicket(holderName))
    }

    await sleep(this.pollMilliseconds)

    await this.waitForTurn({
      reportedHolderName: holderName,
    })
  }

  /**
   * Write this caller's ticket, named so that names sort in arrival order.
   *
   * @returns {string} Ticket file name.
   */
  writeTicket () {
    const ticketName = `${String(Date.now())
      .padStart(15, '0')}-${String(this.pid)
      .padStart(10, '0')}.json`
    const draftPath = join(this.directoryPath, `${ticketName}.draft`)

    writeFileSync(
      draftPath,
      JSON.stringify({
        pid: this.pid,
        command: this.command,
        startedAt: new Date()
          .toISOString(),
      }),
      { flag: 'wx' }
    )
    renameSync(draftPath, join(this.directoryPath, ticketName))

    return ticketName
  }

  /**
   * Find the first ticket whose caller still runs, removing dead ones ahead of it.
   *
   * @returns {string} Ticket file name of the holder.
   */
  findLiveHolderName () {
    const holderName = readdirSync(this.directoryPath)
      .filter(it => it.endsWith('.json'))
      .toSorted()
      .find(it => it === this.ticketName || this.holdsLiveCaller(it))

    return holderName ?? this.ticketName
  }

  /**
   * Check a ticket ahead of this one, removing it when its caller has died.
   *
   * @param {string} ticketName - Ticket file name.
   * @returns {boolean} true when its caller still runs.
   */
  holdsLiveCaller (ticketName) {
    const ticket = this.readTicket(ticketName)

    if (ticket === null) {
      return false
    }

    if (this.constructor.isAlive(ticket.pid)) {
      return true
    }

    rmSync(join(this.directoryPath, ticketName), { force: true })

    return false
  }

  /**
   * Read a ticket, or null when it vanished.
   *
   * @param {string} ticketName - Ticket file name.
   * @returns {{ pid: number, command: string, startedAt: string } | null} Ticket content.
   */
  readTicket (ticketName) {
    try {
      return JSON.parse(readFileSync(join(this.directoryPath, ticketName), 'utf8'))
    } catch {
      return null
    }
  }
}
