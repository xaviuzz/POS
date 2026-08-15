import type { IpcChannels } from '@shared/ipc'

type PosApi = {
  [K in keyof IpcChannels]: (
    ...args: Parameters<IpcChannels[K]>
  ) => Promise<ReturnType<IpcChannels[K]>>
}

declare global {
  interface Window {
    pos: PosApi
  }
}

export {}
