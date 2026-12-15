import { afterEach, expect, it, vi } from 'vitest'
import { scheduleSave, saveStatus } from './autosave'

afterEach(() => { vi.useRealTimers() })

it('restarts the inactivity window on another edit', () => {
  vi.useFakeTimers()
  const save = vi.fn()
  const stop = scheduleSave(save, true)
  vi.advanceTimersByTime(1300)
  stop()
  scheduleSave(save, true)
  vi.advanceTimersByTime(1499)
  expect(save).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(save).toHaveBeenCalledTimes(1)
})

it('cancels obsolete and manual-save timers and never loops', () => {
  vi.useFakeTimers()
  const save = vi.fn()
  scheduleSave(save, true)()
  scheduleSave(save, false)
  vi.runAllTimers()
  expect(save).not.toHaveBeenCalled()
  scheduleSave(save, true)
  vi.advanceTimersByTime(60000)
  expect(save).toHaveBeenCalledTimes(1)
})

it('never reports a confirmed save for uncertain, stale or denied drafts', () => {
  expect(saveStatus(false, false)).toBe('All changes saved')
  expect(saveStatus(true, true)).toBe('Saving')
  expect(saveStatus(true, false)).toBe('Unsaved changes')
  expect(saveStatus(false, false, 'failure')).toBe('Save failed')
  expect(saveStatus(true, false, 'conflict')).toBe('Version conflict')
  expect(saveStatus(true, false, 'removed')).toContain('Access removed')
})
