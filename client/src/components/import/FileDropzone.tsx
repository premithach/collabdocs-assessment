import { useRef, useState } from 'react'
import { FileText, UploadCloud, X } from 'lucide-react'
import { formatBytes, fileKind } from '../../utils/fileValidation'

type Props = { file?: File; choose: (files: File[]) => void; disabled: boolean }

export const FileDropzone = ({ file, choose, disabled }: Props) => {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  return <div className={'file-zone' + (dragging ? ' dragging' : '')}
    onDragOver={event => { event.preventDefault(); if (!disabled) setDragging(true) }}
    onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false) }}
    onDrop={event => {
      event.preventDefault()
      setDragging(false)
      if (!disabled) choose(Array.from(event.dataTransfer.files))
    }}>
    <input type="file" accept=".txt,.md" hidden ref={input} disabled={disabled} onChange={event => {
      const files = Array.from(event.target.files ?? [])
      event.target.value = ''
      if (files.length) choose(files)
    }}/>
    {file ? <div className="file-info">
      <FileText size={28} />
      <div><strong>{file.name}</strong>
        <p>{fileKind(file.name) === 'md' ? 'Markdown' : 'Plain text'} · {formatBytes(file.size)}</p>
      </div>
      <button aria-label="Remove file" disabled={disabled} onClick={() => choose([])}><X size={18}/></button>
    </div> : <>
      <span className="upload-symbol"><UploadCloud size={26}/></span>
      <strong>Drop a file here</strong>
    </>}
    <button className="outline" onClick={() => input.current?.click()} disabled={disabled}>
      {file ? 'Replace file' : 'Browse files'}
    </button>
  </div>
}
