import { useEditorState, type Editor } from '@tiptap/react'
import { Bold, Italic, Underline, List, ListOrdered, Undo2, Redo2, Heading1, Heading2,
  Heading3, Pilcrow, type LucideIcon } from 'lucide-react'

type Tool = {
  label: string
  icon: LucideIcon
  shortcut?: string
  active?: boolean
  disabled?: boolean
  run: () => void
}

const Action = ({ label, icon: Icon, shortcut, active, disabled, run }: Tool) =>
  <button type="button" aria-label={label} aria-pressed={active} disabled={disabled}
    onMouseDown={event => event.preventDefault()} onClick={run}>
    <Icon size={18} />
    <span role="tooltip">{label}{shortcut && ' · ' + shortcut}</span>
  </button>

export const Toolbar = ({ editor }: { editor: Editor }) => {
  const state = useEditorState({ editor, selector: ({ editor: e }) => ({
    undo: e.can().undo(), redo: e.can().redo(),
    paragraph: e.isActive('paragraph'), heading: e.getAttributes('heading').level as number | undefined,
    bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'),
    bullets: e.isActive('bulletList'), numbers: e.isActive('orderedList'),
  }) })
  const chain = () => editor.chain().focus()
  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl+'
  return <div className="format-bar" role="group" aria-label="Text formatting">
    <div>
      <Action label="Undo" shortcut={mod+'Z'} icon={Undo2} disabled={!state.undo} run={() => chain().undo().run()} />
      <Action label="Redo" shortcut={mod+'Shift+Z'} icon={Redo2} disabled={!state.redo} run={() => chain().redo().run()} />
    </div>
    <div>
      <Action label="Paragraph" icon={Pilcrow} active={state.paragraph} run={() => chain().setParagraph().run()} />
      {([1,2,3] as const).map(level => <Action key={level} label={'Heading ' + level}
        icon={level === 1 ? Heading1 : level === 2 ? Heading2 : Heading3} active={state.heading === level}
        run={() => chain().toggleHeading({ level }).run()} />)}
    </div>
    <div>
      <Action label="Bold" shortcut={mod+'B'} icon={Bold} active={state.bold} run={() => chain().toggleBold().run()} />
      <Action label="Italic" shortcut={mod+'I'} icon={Italic} active={state.italic} run={() => chain().toggleItalic().run()} />
      <Action label="Underline" shortcut={mod+'U'} icon={Underline} active={state.underline} run={() => chain().toggleUnderline().run()} />
    </div>
    <div>
      <Action label="Bulleted list" icon={List} active={state.bullets} run={() => chain().toggleBulletList().run()} />
      <Action label="Numbered list" icon={ListOrdered} active={state.numbers} run={() => chain().toggleOrderedList().run()} />
    </div>
  </div>
}
