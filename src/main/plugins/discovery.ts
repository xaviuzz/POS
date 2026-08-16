import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { PluginManifest } from '../../shared/plugin'

export interface DiscoveredPlugin {
  manifest: PluginManifest
  dir: string
}

export interface PluginDiscoveryFailure {
  dir: string
  reason: string
}

export interface PluginDiscoveryResult {
  plugins: DiscoveredPlugin[]
  failures: PluginDiscoveryFailure[]
}

function parseManifest(packageJson: unknown): PluginManifest | null {
  if (!packageJson || typeof packageJson !== 'object') return null

  const pos = (packageJson as { pos?: unknown }).pos
  if (!pos || typeof pos !== 'object') return null

  const { id, version, main, renderer, slot } = pos as Record<string, unknown>
  if (
    typeof id !== 'string' ||
    typeof version !== 'string' ||
    typeof main !== 'string' ||
    typeof renderer !== 'string' ||
    typeof slot !== 'string'
  ) {
    return null
  }

  return { id, version, main, renderer, slot }
}

async function discoverOne(dir: string): Promise<DiscoveredPlugin | PluginDiscoveryFailure> {
  let raw: unknown
  try {
    raw = JSON.parse(await readFile(join(dir, 'package.json'), 'utf-8'))
  } catch (error) {
    return { dir, reason: `Failed to read package.json: ${describe(error)}` }
  }

  const manifest = parseManifest(raw)
  if (!manifest) {
    return { dir, reason: 'package.json is missing a valid "pos" field' }
  }

  return { manifest, dir }
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function isFailure(
  result: DiscoveredPlugin | PluginDiscoveryFailure
): result is PluginDiscoveryFailure {
  return 'reason' in result
}

export async function discoverPlugins(pluginsDir: string): Promise<PluginDiscoveryResult> {
  let entries: string[]
  try {
    const dirEntries = await readdir(pluginsDir, { withFileTypes: true })
    entries = dirEntries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
  } catch {
    return { plugins: [], failures: [] }
  }

  const results = await Promise.all(entries.map((name) => discoverOne(join(pluginsDir, name))))

  return {
    plugins: results.filter((result): result is DiscoveredPlugin => !isFailure(result)),
    failures: results.filter(isFailure)
  }
}
