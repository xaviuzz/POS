import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { PluginMainModule } from '../../src/shared/plugin'

interface ItemImageCatalog {
  default?: string
  [itemId: string]: string | undefined
}

async function readCatalog(catalogPath: string): Promise<ItemImageCatalog | null> {
  try {
    return JSON.parse(await readFile(catalogPath, 'utf-8')) as ItemImageCatalog
  } catch (error) {
    console.warn(`[item-image] Failed to read ${catalogPath}:`, error)
    return null
  }
}

const MIME_TYPES_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  svg: 'image/svg+xml'
}

function mimeTypeFor(filename: string): string {
  const extension = filename.split('.').pop()?.toLowerCase() ?? 'png'
  return MIME_TYPES_BY_EXTENSION[extension] ?? `image/${extension}`
}

async function readImageDataUri(imagesDir: string, filename: string): Promise<string | null> {
  try {
    const bytes = await readFile(join(imagesDir, filename))
    return `data:${mimeTypeFor(filename)};base64,${bytes.toString('base64')}`
  } catch (error) {
    console.warn(`[item-image] Failed to read image ${filename}:`, error)
    return null
  }
}

async function resolveImage(
  catalog: ItemImageCatalog | null,
  imagesDir: string,
  itemId: string
): Promise<string> {
  const candidates = [catalog?.[itemId], catalog?.default]
  for (const filename of candidates) {
    if (!filename) continue
    const dataUri = await readImageDataUri(imagesDir, filename)
    if (dataUri) return dataUri
  }
  return ''
}

export async function resolveItemImages(
  catalogPath: string,
  imagesDir: string,
  itemIds: string[]
): Promise<Record<string, string>> {
  const catalog = await readCatalog(catalogPath)
  const entries = await Promise.all(
    itemIds.map(async (itemId) => [itemId, await resolveImage(catalog, imagesDir, itemId)] as const)
  )
  return Object.fromEntries(entries)
}

function createItemImagePlugin(pluginDir: string): PluginMainModule<string> {
  const catalogPath = join(pluginDir, 'catalog.json')
  const imagesDir = join(pluginDir, 'images')
  return {
    id: 'item-image',
    getData: (itemIds) => resolveItemImages(catalogPath, imagesDir, itemIds)
  }
}

export default createItemImagePlugin
