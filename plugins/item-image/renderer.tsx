import type { PluginRendererModule } from '@shared/plugin'
import { ItemImage } from './ItemImage'

const itemImagePlugin: PluginRendererModule<string> = {
  id: 'item-image',
  render: (item, data) => <ItemImage item={item} src={data} />
}

export default itemImagePlugin
