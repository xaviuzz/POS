import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { resolveItemImages } from './main'

describe('resolveItemImages', () => {
  let sut: ItemImageResolverSut

  afterEach(() => sut.cleanup())

  it('resolves a known id to its mapped image', async () => {
    sut = await ItemImageResolverSut.create()
    await sut.withCatalog({ default: 'default.png', 'tea-green': 'tea.png' })
    await sut.withImage('tea.png', 'tea-bytes')
    await sut.withImage('default.png', 'default-bytes')

    const images = await sut.resolve(['tea-green'])

    expect(images).toEqual({ 'tea-green': sut.dataUriFor('tea-bytes') })
  })

  it('falls back to the default image for an unknown id', async () => {
    sut = await ItemImageResolverSut.create()
    await sut.withCatalog({ default: 'default.png', 'tea-green': 'tea.png' })
    await sut.withImage('tea.png', 'tea-bytes')
    await sut.withImage('default.png', 'default-bytes')

    const images = await sut.resolve(['unknown-item'])

    expect(images).toEqual({ 'unknown-item': sut.dataUriFor('default-bytes') })
  })

  it('falls back to the default image when the mapped file is missing', async () => {
    sut = await ItemImageResolverSut.create()
    await sut.withCatalog({ default: 'default.png', 'tea-green': 'ghost.png' })
    await sut.withImage('default.png', 'default-bytes')

    const images = await sut.resolve(['tea-green'])

    expect(images).toEqual({ 'tea-green': sut.dataUriFor('default-bytes') })
  })

  it('resolves to no image when catalog.json is malformed', async () => {
    sut = await ItemImageResolverSut.create()
    await sut.withMalformedCatalog()

    const images = await sut.resolve(['tea-green'])

    expect(images).toEqual({ 'tea-green': '' })
  })

  it('resolves to no image when catalog.json is missing', async () => {
    sut = await ItemImageResolverSut.create()

    const images = await sut.resolve(['tea-green'])

    expect(images).toEqual({ 'tea-green': '' })
  })

  it('resolves a .jpg image to an image/jpeg data URI', async () => {
    sut = await ItemImageResolverSut.create()
    await sut.withCatalog({ 'tea-green': 'tea.jpg' })
    await sut.withImage('tea.jpg', 'tea-bytes')

    const images = await sut.resolve(['tea-green'])

    expect(images).toEqual({ 'tea-green': sut.dataUriFor('tea-bytes', 'image/jpeg') })
  })
})

class ItemImageResolverSut {
  private constructor(
    private readonly dir: string,
    private readonly catalogPath: string,
    private readonly imagesDir: string
  ) {}

  static async create(): Promise<ItemImageResolverSut> {
    const dir = await mkdtemp(join(tmpdir(), 'pos-item-image-'))
    const catalogPath = join(dir, 'catalog.json')
    const imagesDir = join(dir, 'images')
    await mkdir(imagesDir)
    return new ItemImageResolverSut(dir, catalogPath, imagesDir)
  }

  async withCatalog(catalog: Record<string, string>): Promise<void> {
    await writeFile(this.catalogPath, JSON.stringify(catalog))
  }

  async withMalformedCatalog(): Promise<void> {
    await writeFile(this.catalogPath, '{ not valid json')
  }

  async withImage(filename: string, contents: string): Promise<void> {
    await writeFile(join(this.imagesDir, filename), contents)
  }

  resolve(itemIds: string[]): Promise<Record<string, string>> {
    return resolveItemImages(this.catalogPath, this.imagesDir, itemIds)
  }

  dataUriFor(contents: string, mimeType = 'image/png'): string {
    return `data:${mimeType};base64,${Buffer.from(contents).toString('base64')}`
  }

  async cleanup(): Promise<void> {
    await rm(this.dir, { recursive: true, force: true })
  }
}
