import {
  execFileSync,
} from 'node:child_process'

export default class ProcessIdentity {
  /**
   * Constructor.
   *
   * @param {{
   *   pid: number
   *   startTime: string | null
   * }} params - Parameters.
   */
  constructor ({
    pid,
    startTime,
  }) {
    this.pid = pid
    this.startTime = startTime
  }

  /**
   * Factory method.
   *
   * @param {{
   *   pid: number
   *   startTime: string | null
   * }} params - Parameters.
   * @returns {ProcessIdentity} Instance of this class.
   */
  static create ({
    pid,
    startTime,
  }) {
    return new this({
      pid,
      startTime,
    })
  }

  /**
   * Identify a running process by its PID and the start time ps reports for it.
   *
   * @param {number} pid - Process to identify.
   * @returns {ProcessIdentity} Its identity.
   */
  static capture (pid) {
    return this.create({
      pid,
      startTime: this.readStartTime(pid),
    })
  }

  /**
   * Read the start time ps reports for a process.
   *
   * @param {number} pid - Process to read.
   * @returns {string | null} Its start time, or null when ps names none.
   */
  static readStartTime (pid) {
    try {
      const startTime = execFileSync('ps', ['-o', 'lstart=', '-p', String(pid)], {
        encoding: 'utf8',
        env: {
          ...process.env,
          LC_ALL: 'C',
          TZ: 'UTC',
        },
      })
        .trim()

      if (startTime === '') {
        return null
      }

      return startTime
    } catch {
      return null
    }
  }

  /**
   * Check whether a signal can reach a process or, given a negative number, a process group.
   *
   * @param {number} target - PID, or minus a process group id.
   * @returns {boolean} true while it exists.
   */
  static canSignal (target) {
    try {
      process.kill(target, 0)

      return true
    } catch (error) {
      return error.code === 'EPERM'
    }
  }

  /**
   * Check whether a process group still holds a process that is not a zombie.
   *
   * @param {number} groupId - Process group to check.
   * @returns {boolean} true while one does, or while ps cannot tell.
   */
  static hasLiveGroupMember (groupId) {
    if (!this.canSignal(-groupId)) {
      return false
    }

    const states = this.readGroupStates(groupId)

    if (states === null) {
      return true
    }

    return states.some(it => !it.startsWith('Z'))
  }

  /**
   * Read the ps state of every process in a group.
   *
   * @param {number} groupId - Process group to read.
   * @returns {Array<string> | null} One state per process, or null when ps fails.
   */
  static readGroupStates (groupId) {
    try {
      return execFileSync('ps', ['-A', '-o', 'pgid=,stat='], { encoding: 'utf8' })
        .split('\n')
        .map(it => it.trim()
          .split(/\s+/u))
        .filter(([pgid]) => Number(pgid) === groupId)
        .map(([, state]) => state)
    } catch {
      return null
    }
  }

  /**
   * Send a signal to every process of a group, which may already have ended.
   *
   * @param {{
   *   groupId: number
   *   signal: string
   * }} params - Parameters.
   */
  static signalGroup ({
    groupId,
    signal,
  }) {
    try {
      process.kill(-groupId, signal)
    } catch {
      // noop
    }
  }

  /**
   * Check whether this process still runs, and is not another one that took its PID.
   *
   * @returns {boolean} true while it runs.
   */
  isRunning () {
    if (!this.constructor.canSignal(this.pid)) {
      return false
    }

    return this.hasOwnStartTime()
  }

  /**
   * Check whether any process of the group this process leads still runs.
   *
   * @returns {boolean} true while one does.
   */
  isGroupRunning () {
    if (!this.constructor.hasLiveGroupMember(this.pid)) {
      return false
    }

    if (!this.constructor.canSignal(this.pid)) {
      return true
    }

    return this.hasOwnStartTime()
  }

  /**
   * Compare the start time recorded with the one ps reports now.
   * An unknown time on either side counts as a match, so a missing ps keeps the queue held.
   *
   * @returns {boolean} true unless the two differ.
   */
  hasOwnStartTime () {
    if (this.startTime === null) {
      return true
    }

    const currentStartTime = this.constructor.readStartTime(this.pid)

    return currentStartTime === null
      || currentStartTime === this.startTime
  }
}
