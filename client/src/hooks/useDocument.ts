import { useCallback } from 'react'
import { getDocument } from '../services/documents'
import { useLoad } from './useLoad'

export const useDocument = (actor: string, id: string) =>
  useLoad(useCallback((signal: AbortSignal) => getDocument(actor, id, signal), [actor, id]))
