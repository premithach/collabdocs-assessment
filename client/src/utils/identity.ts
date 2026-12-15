const key = 'collabdocs.user'
export const remembered = () => {
  try { return localStorage.getItem(key) } catch { return null }
}
export const remember = (id: string) => {
  try { localStorage.setItem(key, id) } catch { /* Session state still works. */ }
}
export const initials = (name: string) => name.split(' ').map(word => word[0]).join('').slice(0, 2)
