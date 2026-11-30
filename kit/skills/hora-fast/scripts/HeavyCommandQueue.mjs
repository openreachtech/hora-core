import {
  linkSync,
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

import ProcessIdentity from './ProcessIdentity.mjs'

const TICKET_NAME_PATTERN = /^(\d+)\.json$/u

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
   *   startedAt: string
   *   pidStartTime: string | null
   * }} params - Parameters.
   */
  constructor ({
    directoryPath,
    command,
    pid,
    pollMilliseconds,
    onWait,
    startedAt,
    pidStartTime,
  }) {
    this.directoryPath = directoryPath
    this.command = command
    this.pid = pid
    this.pidStartTime = pidStartTime
    this.pollMilliseconds = pollMilliseconds
    this.onWait = onWait
    this.startedAt = startedAt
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
   *   startedAt?: string
   * }} params - Parameters.
   * @returns {HeavyCommandQueue} Instance of this class.
   */
  static create ({
    directoryPath,
    command,
    pid = process.pid,
    pollMilliseconds = 1000,
    onWait = () => {},
    startedAt = new Date()
      .toISOString(),
  }) {
    return new this({
      directoryPath,
      command,
      pid,
      pollMilliseconds,
      onWait,
      startedAt,
      pidStartTime: ProcessIdentity.readStartTime(pid),
    })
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
   * Record the process group of the command this caller started, so the queue stays held while it runs.
   *
   * @param {number} childGroupId - PID of the started command, which leads its own process group.
   */
  attachChild (childGroupId) {
    const draftPath = this.writeDraft({
      child: ProcessIdentity.capture(childGroupId),
    })

    renameSync(draftPath, join(this.directoryPath, this.ticketName))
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
   * Claim the number after the last ticket, retrying when another caller claimed it first.
   *
   * @returns {string} Ticket file name.
   */
  writeTicket () {
    const draftPath = this.writeDraft({
      child: null,
    })

    try {
      return this.claimNextNumber(draftPath)
    } finally {
      rmSync(draftPath, { force: true })
    }
  }

  /**
   * Link a finished draft under the next free number, so a ticket never appears half written.
   *
   * @param {string} draftPath - Draft to link.
   * @returns {string} Ticket file name.
   * @throws {Error} When the link fails for another reason than a taken number.
   */
  claimNextNumber (draftPath) {
    const lastSequence = this.listTickets()
      .at(-1)
      ?.sequence
      ?? 0
    const ticketName = `${String(lastSequence + 1)
      .padStart(12, '0')}.json`

    try {
      linkSync(draftPath, join(this.directoryPath, ticketName))
    } catch (error) {
      if (error.code === 'EEXIST') {
        return this.claimNextNumber(draftPath)
      }

      throw error
    }

    const isStale = this.listTickets()
      .some(it => it.sequence > lastSequence + 1)

    if (isStale) {
      rmSync(join(this.directoryPath, ticketName), { force: true })

      return this.claimNextNumber(draftPath)
    }

    return ticketName
  }

  /**
   * Write this caller's ticket content to a draft of its own.
   *
   * @param {{
   *   child: ProcessIdentity | null
   * }} params - Parameters.
   * @returns {string} Draft path.
   */
  writeDraft ({
    child,
  }) {
    const draftPath = join(this.directoryPath, `${this.pid}.draft`)

    writeFileSync(
      draftPath,
      JSON.stringify({
        pid: this.pid,
        pidStartTime: this.pidStartTime,
        childGroupId: child?.pid ?? null,
        childStartTime: child?.startTime ?? null,
        command: this.command,
        startedAt: this.startedAt,
      })
    )

    return draftPath
  }

  /**
   * List the tickets in arrival order.
   *
   * @returns {Array<{ name: string, sequence: number }>} Tickets.
   */
  listTickets () {
    return readdirSync(this.directoryPath)
      .map(it => it.match(TICKET_NAME_PATTERN))
      .filter(it => it !== null)
      .map(([name, sequence]) => ({
        name,
        sequence: Number(sequence),
      }))
      .toSorted((left, right) => left.sequence - right.sequence)
  }

  /**
   * Find the first ticket whose caller or command still runs, removing dead ones ahead of it.
   *
   * @returns {{ name: string, sequence: number }} Ticket of the holder.
   */
  findLiveHolder () {
    const ownTicket = {
      name: this.ticketName,
      sequence: Infinity,
    }

    return this.listTickets()
      .find(it => it.name === this.ticketName || this.holdsLiveCaller(it))
      ?? ownTicket
  }

  /**
   * Check a ticket ahead of this one, removing it once its caller and its command have both died.
   *
   * @param {{ name: string }} ticket - Ticket to check.
   * @returns {boolean} true while either still runs.
   */
  holdsLiveCaller (ticket) {
    const content = this.readTicketContent(ticket.name)

    if (content === null) {
      return false
    }

    const isRunning = this.isCallerRunning(content)
      || this.isChildGroupRunning(content)

    if (isRunning) {
      return true
    }

    rmSync(join(this.directoryPath, ticket.name), { force: true })

    return false
  }

  /**
   * Check whether the caller that wrote a ticket still runs.
   *
   * @param {{ pid: number, pidStartTime: string | null }} content - Ticket content.
   * @returns {boolean} true while it runs.
   */
  isCallerRunning (content) {
    return ProcessIdentity.create({
      pid: content.pid,
      startTime: content.pidStartTime ?? null,
    })
      .isRunning()
  }

  /**
   * Check whether any process of the command a ticket started still runs.
   *
   * @param {{ childGroupId: number | null, childStartTime: string | null }} content - Ticket content.
   * @returns {boolean} true while one does.
   */
  isChildGroupRunning (content) {
    if (typeof content.childGroupId !== 'number') {
      return false
    }

    return ProcessIdentity.create({
      pid: content.childGroupId,
      startTime: content.childStartTime ?? null,
    })
      .isGroupRunning()
  }

  /**
   * Describe a ticket for a caller that waits behind it.
   *
   * @param {{ name: string }} ticket - Ticket to describe.
   * @returns {{ pid: number | null, command: string | null, startedAt: string | null }} Description.
   */
  describeTicket (ticket) {
    const content = this.readTicketContent(ticket.name)

    return {
      pid: content?.pid ?? null,
      command: content?.command ?? null,
      startedAt: content?.startedAt ?? null,
    }
  }

  /**
   * Read what a ticket holds, or null once it has left.
   *
   * @param {string} ticketName - Ticket file name.
   * @returns {{ pid: number, pidStartTime: string | null, childGroupId: number | null, childStartTime: string | null, command: string, startedAt: string } | null} Ticket content.
   */
  readTicketContent (ticketName) {
    try {
      return JSON.parse(readFileSync(join(this.directoryPath, ticketName), 'utf8'))
    } catch {
      return null
    }
  }
}
