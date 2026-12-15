export const autosaveDelay = 1500

export const scheduleSave = (save: () => void, enabled: boolean) => {
  if (!enabled) return () => {}
  const timer = setTimeout(save, autosaveDelay)
  return () => clearTimeout(timer)
}

export const saveStatus = (dirty: boolean, saving: boolean, issue?: 'failure' | 'conflict' | 'removed') => {
  if (issue === 'removed') return 'Access removed or document unavailable'
  if (issue === 'conflict') return 'Version conflict'
  if (saving) return 'Saving'
  if (issue === 'failure') return 'Save failed'
  return dirty ? 'Unsaved changes' : 'All changes saved'
}
