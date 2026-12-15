import { convertFile } from './documentImport'
import type { Conversion } from '../types/import'

self.onmessage = async ({ data }: MessageEvent<File>) => {
  let result: Conversion
  try { result = { body: await convertFile(data) } }
  catch (error) {
    result = { error: error instanceof Error ? error.message : 'Could not convert this file.' }
  }
  self.postMessage(result)
}
