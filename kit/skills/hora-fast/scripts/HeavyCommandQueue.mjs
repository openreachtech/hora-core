import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import {
  join,
} from 'node:path'
import {
  setTimeout as sleep,
} from 'node:timers/promises'

const TICKET_NAME_PATTERN = /^(\d+)-(\d+)\.json$/u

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
    const holder = this.findLiveHolder()

    if (holder.name === this.ticketName) {
      return
    }

    if (holder.name !== reportedHolderName) {
      this.onWait(this.describeTicket(holder))
    }

    await sleep(this.pollMilliseconds)

    await this.waitForTurn({
      reportedHolderName: holder.name,
    })
  }

  /**
   * Take the number after the last ticket, retrying when another caller took it first.
   *
   * @returns {string} Ticket file name.
   * @throws {Error} When the ticket cannot be written for another reason.
   */
  writeTicket () {
    const lastSequence = this.listTickets()
      .at(-1)
      ?.sequence
      ?? 0
    const ticketName = `${String(lastSequence + 1)
      .padStart(12, '0')}-${this.pid}.json`

    try {
      writeFileSync(
        join(this.directoryPath, ticketName),
        JSON.stringify({
          command: this.command,
          startedAt: new Date()
            .toISOString(),
        }),
        { flag: 'wx' }
      )
    } catch (error) {
      if (error.code === 'EEXIST') {
        return this.writeTicket()
      }

      throw error
    }

    return ticketName
  }

  /**
   * List the tickets in arrival order, each with the PID its name carries.
   *
   * @returns {Array<{ name: string, sequence: number, pid: number }>} Tickets.
   */
  listTickets () {
    return readdirSync(this.directoryPath)
      .map(it => it.match(TICKET_NAME_PATTERN))
      .filter(it => it !== null)
      .map(([name, sequence, pid]) => ({
        name,
        sequence: Number(sequence),
        pid: Number(pid),
      }))
      .toSorted((left, right) => left.sequence - right.sequence)
  }

  /**
   * Find the first ticket whose caller still runs, removing dead ones ahead of it.
   *
   * @returns {{ name: string, sequence: number, pid: number }} Ticket of the holder.
   */
  findLiveHolder () {
    const tickets = this.listTickets()
    const ownTicket = {
      name: this.ticketName,
      sequence: Infinity,
      pid: this.pid,
    }

    return tickets.find(it => it.name === this.ticketName || this.holdsLiveCaller(it))
      ?? ownTicket
  }

  /**
   * Check a ticket ahead of this one, removing it when its caller has died.
   *
   * @param {{ name: string, pid: number }} ticket - Ticket to check.
   * @returns {boolean} true when its caller still runs.
   */
  holdsLiveCaller (ticket) {
    if (this.constructor.isAlive(ticket.pid)) {
      return true
    }

    rmSync(join(this.directoryPath, ticket.name), { force: true })

    return false
  }

  /**
   * Describe a ticket for a caller that waits behind it.
   *
   * @param {{ name: string, pid: number }} ticket - Ticket to describe.
   * @returns {{ pid: number, command: string | null, startedAt: string | null }} Description.
   */
  describeTicket (ticket) {
    const content = this.readTicketContent(ticket.name)

    return {
      pid: ticket.pid,
      command: content?.command ?? null,
      startedAt: content?.startedAt ?? null,
    }
  }

  /**
   * Read what a ticket holds, or null while it is still being written or after it left.
   *
   * @param {string} ticketName - Ticket file name.
   * @returns {{ command: string, startedAt: string } | null} Ticket content.
   */
  readTicketContent (ticketName) {
    try {
      return JSON.parse(readFileSync(join(this.directoryPath, ticketName), 'utf8'))
    } catch {
      return null
    }
  }
}
