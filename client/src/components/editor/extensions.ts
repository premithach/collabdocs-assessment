import Document from '@tiptap/extension-document'
import Text from '@tiptap/extension-text'
import Paragraph from '@tiptap/extension-paragraph'
import Bold from '@tiptap/extension-bold'
import Italic from '@tiptap/extension-italic'
import Underline from '@tiptap/extension-underline'
import Heading from '@tiptap/extension-heading'
import HardBreak from '@tiptap/extension-hard-break'
import { BulletList, OrderedList, ListItem, ListKeymap } from '@tiptap/extension-list'
import { Placeholder, UndoRedo } from '@tiptap/extensions'

export const extensions = [
  Document, Text, Paragraph, Heading, Bold, Italic, Underline, HardBreak,
  BulletList, OrderedList, ListItem, ListKeymap, UndoRedo,
  Placeholder.configure({ placeholder: 'Start writing…' }),
]
