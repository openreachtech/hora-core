const STACK_FORMAT = {
  SCHEMA_VERSION: 1,
  NAME_PATTERN: /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/u,
  PROTOCOL_ID_PATTERN: /^[a-z][a-z0-9]*(-[a-z0-9]+)*@[1-9][0-9]*$/u,
  REPOSITORY_PATTERN: /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u,
  PACKAGE_KINDS: [
    'origin',
    'protocol',
    'language',
    'principles',
  ],
  ROLES: [
    'backend',
    'frontend',
    'fullstack',
  ],
  LAYOUTS: [
    'multi-repo',
    'shared-repo',
    'monorepo',
  ],
  TOPOLOGIES: [
    'spa',
  ],
  ANY_LANGUAGE: 'any',
  PACKAGE_SCOPE: '@openreachtech',
  NODE_MODULES: 'node_modules',
  EQUIP_RECORD_DIRECTORY: '.hora',
  STACK_FILE_NAME: 'hora.stack.json',
  INIT_SCRIPT_NAME: 'hora:init',
  RESOLVED_SEGMENTS: [
    '.hora',
    'stack',
    'resolved.json',
  ],
  CATALOG_SEGMENTS: [
    'docs',
    'stack',
    'README.md',
  ],
  ADDON_DEFINITIONS_SEGMENTS: [
    '.hora',
    'addons',
  ],
  OWN_SKILLS_SEGMENTS: [
    '.claude',
    'skills',
  ],
  OWN_SKILL_SOURCE_SEGMENTS: [
    'kit',
    'skills',
  ],
  PAGES_ROOT: 'docs/stack',
}

export default STACK_FORMAT
