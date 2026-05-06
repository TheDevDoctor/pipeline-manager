'use client'

import { useTransition } from 'react'
import { FilePdf, FileText, FileDoc, Certificate, File, Trash } from '@phosphor-icons/react'
import { deleteTeamMemberFile } from '@/app/actions/team'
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

interface Props {
  file: TeamMemberFile
  memberId: string
}

export function FileAttachmentRow({ file, memberId }: Props) {
  const [isPending, startTransition] = useTransition()
  const Icon = FILE_TYPE_ICONS[file.fileType]
  const isUrl = file.filePath.startsWith('http')

  function handleDelete() {
    startTransition(async () => {
      await deleteTeamMemberFile(file.id, memberId)
    })
  }

  return (
    <div className="flex items-center gap-3 py-2.5 px-3 rounded-lg border border-slate-100 bg-slate-50/50">
      <Icon size={16} className="text-violet-400 shrink-0" />
      <div className="flex-1 min-w-0">
        {isUrl ? (
          <a
            href={file.filePath}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-violet-600 hover:text-violet-700 truncate block transition-colors"
          >
            {file.label}
          </a>
        ) : (
          <p className="text-sm font-medium text-slate-800 truncate">{file.label}</p>
        )}
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[10px] text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
            {FILE_TYPE_LABELS[file.fileType]}
          </span>
          <span className="text-[10px] text-slate-400">
            {new Date(file.uploadedAt).toLocaleDateString('default', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
      </div>
      <button
        onClick={handleDelete}
        disabled={isPending}
        className="p-1.5 rounded text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0 disabled:opacity-40"
        aria-label="Delete file"
      >
        <Trash size={14} />
      </button>
    </div>
  )
}
