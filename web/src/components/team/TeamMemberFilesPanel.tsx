'use client'

import { useState, useTransition } from 'react'
import { Paperclip, FilePdf, FileText, FileDoc, Certificate, File, Trash, Plus, X } from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { cn } from '@/lib/utils/cn'
import { addTeamMemberFile, deleteTeamMemberFile } from '@/app/actions/team'
import type { TeamMemberFile } from '@/lib/types/team'

const FILE_TYPE_ICONS: Record<TeamMemberFile['fileType'], React.ElementType> = {
  cv:                   FilePdf,
  bio:                  FileText,
  capability_statement: FileDoc,
  certification:        Certificate,
  other:                File,
}

const FILE_TYPE_LABELS: Record<TeamMemberFile['fileType'], string> = {
  cv:                   'CV',
  bio:                  'Bio',
  capability_statement: 'Capability Statement',
  certification:        'Certification',
  other:                'Other',
}

const FILE_TYPES = Object.keys(FILE_TYPE_LABELS) as TeamMemberFile['fileType'][]

interface Props {
  memberId: string
  files: TeamMemberFile[]
}

export function TeamMemberFilesPanel({ memberId, files }: Props) {
  const [showForm, setShowForm] = useState(false)
  const [label, setLabel] = useState('')
  const [fileType, setFileType] = useState<TeamMemberFile['fileType']>('cv')
  const [filePath, setFilePath] = useState('')
  const [isPending, startTransition] = useTransition()

  const inputCls =
    'text-xs border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 transition-colors'

  function handleAdd() {
    if (!label.trim() || !filePath.trim()) return
    startTransition(async () => {
      await addTeamMemberFile(memberId, { label: label.trim(), filePath: filePath.trim(), fileType })
      setLabel('')
      setFilePath('')
      setFileType('cv')
      setShowForm(false)
    })
  }

  function handleDelete(fileId: string) {
    startTransition(async () => {
      await deleteTeamMemberFile(fileId, memberId)
    })
  }

  return (
    <Card className="p-0 overflow-hidden">
      <div className="px-5 pt-5 pb-4">
        <CardHeader
          icon={<Paperclip size={15} weight="bold" />}
          title="Files"
          meta={
            files.length > 0 ? (
              <span className="text-xs font-semibold text-slate-500">{files.length}</span>
            ) : undefined
          }
        />
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="divide-y divide-slate-100 px-3 pb-2">
          {files.map((f) => {
            const Icon = FILE_TYPE_ICONS[f.fileType]
            const isUrl = f.filePath.startsWith('http')
            return (
              <div key={f.id} className="flex items-center gap-3 px-2 py-2.5">
                <Icon size={16} className="text-violet-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  {isUrl ? (
                    <a
                      href={f.filePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-violet-600 hover:text-violet-700 truncate block transition-colors"
                    >
                      {f.label}
                    </a>
                  ) : (
                    <p className="text-sm font-medium text-slate-800 truncate">{f.label}</p>
                  )}
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                      {FILE_TYPE_LABELS[f.fileType]}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(f.uploadedAt).toLocaleDateString('default', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(f.id)}
                  disabled={isPending}
                  className="p-1 rounded text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0"
                  aria-label="Delete file"
                >
                  <Trash size={13} />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Add file form */}
      {showForm ? (
        <div className="px-5 pb-5 pt-2 space-y-2 border-t border-slate-100">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-semibold text-slate-600">Add file</p>
            <button onClick={() => setShowForm(false)} className="p-0.5 text-slate-400 hover:text-slate-700">
              <X size={13} />
            </button>
          </div>
          <input
            className={cn(inputCls, 'w-full')}
            placeholder="Label (e.g. CV – March 2025)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <div className="flex gap-2">
            <select
              className={cn(inputCls, 'flex-1')}
              value={fileType}
              onChange={(e) => setFileType(e.target.value as TeamMemberFile['fileType'])}
            >
              {FILE_TYPES.map((t) => (
                <option key={t} value={t}>{FILE_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </div>
          <input
            className={cn(inputCls, 'w-full')}
            placeholder="File path or URL"
            value={filePath}
            onChange={(e) => setFilePath(e.target.value)}
          />
          <button
            onClick={handleAdd}
            disabled={isPending || !label.trim() || !filePath.trim()}
            className="w-full py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors"
          >
            {isPending ? 'Saving…' : 'Add file'}
          </button>
        </div>
      ) : (
        <div className="px-5 pb-5">
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-violet-600 transition-colors"
          >
            <Plus size={13} weight="bold" />
            Add file
          </button>
        </div>
      )}
    </Card>
  )
}
