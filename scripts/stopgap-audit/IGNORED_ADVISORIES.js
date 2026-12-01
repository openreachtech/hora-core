/**
 * Advisories `npm run audit:npm` lets through, as a stopgap until a release fixes them.
 *
 * Each entry carries its reason and the condition for removing it.
 * The reason names the code of the dependency that was read to confirm the path is not reached.
 * An entry whose advisory is no longer reported fails the audit,
 * so this list cannot outlive the reasons it was written for.
 *
 * @type {Array<NpmAuditType.IgnoredAdvisory>}
 * @example
 * const IGNORED_ADVISORIES = [
 *   {
 *     id: 'GHSA-xxxx-xxxx-xxxx',
 *     package: 'example-package',
 *     path: 'example-parent > example-package',
 *     reason: 'No patched release exists, and the vulnerable code path is not reached from this repository.',
 *     removeWhen: 'example-package publishes a release outside the affected range, or the advisory is withdrawn',
 *   },
 * ]
 */
const IGNORED_ADVISORIES = [
  {
    id: 'GHSA-ghv9-86vm-4v8m',
    package: 'cross-spawn',
    path: 'eslint > cross-spawn, and jest > @jest/core > jest-changed-files > execa > cross-spawn',
    reason: 'The patched 7.1.0 was published on 2026-11-28 and is younger than min-release-age in .npmrc. The flaw is in the batch-file escaping of cross-spawn, which lib/parse.js runs only when process.platform is win32 (parseNonShell returns early otherwise). cross-spawn is reached through eslint and jest alone, devDependencies that are not shipped, and CI and development run on Linux and macOS.',
    removeWhen: 'cross-spawn 7.1.0 is older than min-release-age and package-lock.json moves to it, so that npm audit stops reporting the advisory',
  },
]

export default IGNORED_ADVISORIES
