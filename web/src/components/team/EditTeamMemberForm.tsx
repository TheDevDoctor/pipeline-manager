'use client'

import { useState, useTransition } from 'react'
import { Plus, X, FilePdf, FileText, FileDoc, Certificate, File } from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { cn } from '@/lib/utils/cn'
import { User, IdentificationCard, Envelope, MapPin, CalendarBlank, LinkedinLogo, Paperclip } from '@phosphor-icons/react'
import { addTeamMemberFile } from '@/app/actions/team'
import { FileAttachmentRow } from './FileAttachmentRow'
import type { TeamMemberDetail } from '@/lib/types/team'
import type { TeamMemberProfileData, TeamMemberFile } from '@/lib/types/team'

const FILE_TYPE_LABELS: Record<TeamMemberFile['fileType'], string> = {
  cv:                   'CV',
  bio:                  'Bio',
  capability_statement: 'Capability Statement',
  certification:        'Certification',
  other:                'Other',
}

const FILE_TYPES = Object.keys(FILE_TYPE_LABELS) as TeamMemberFile['fileType'][]

const inputCls =
  'w-full text-sm border border-slate-200 rounded-lg px-3 py-2 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 transition-colors placeholder:text-slate-300'

const labelCls = 'block text-xs font-semibold text-slate-500 mb-1'

interface Props {
  member: TeamMemberDetail
  onDirty: () => void
  action: (data: TeamMemberProfileData) => Promise<void>
}

export function EditTeamMemberForm({ member, onDirty, action }: Props) {
  const [additionalTitle, setAdditionalTitle] = useState(member.additionalTitle ?? '')
  const [bio, setBio] = useState(member.bio ?? '')
  const [email, setEmail] = useState(member.email ?? '')
  const [photoUrl, setPhotoUrl] = useState(member.photoUrl ?? '')
  const [linkedinUrl, setLinkedinUrl] = useState(member.linkedinUrl ?? '')
  const [startDate, setStartDate] = useState(member.startDate ?? '')
  const [baseMarket, setBaseMarket] = useState(member.baseMarket ?? '')

  const [isSaving, startSaveTransition] = useTransition()

  // File add form state
  const [showFileForm, setShowFileForm] = useState(false)
  const [fileLabel, setFileLabel] = useState('')
  const [fileType, setFileType] = useState<TeamMemberFile['fileType']>('cv')
  const [filePath, setFilePath] = useState('')
  const [isAddingFile, startFileTransition] = useTransition()

  function markDirty() {
    onDirty()
  }

  function handleSubmit() {
    startSaveTransition(async () => {
      await action({
        additionalTitle,
        bio,
        email,
        photoUrl,
        linkedinUrl,
        startDate,
        baseMarket,
      })
    })
  }

  function handleAddFile() {
    if (!fileLabel.trim() || !filePath.trim()) return
    startFileTransition(async () => {
      await addTeamMemberFile(member.id, {
        label: fileLabel.trim(),
        filePath: filePath.trim(),
        fileType,
      })
      setFileLabel('')
      setFilePath('')
      setFileType('cv')
      setShowFileForm(false)
    })
  }

  return (
    <div className="space-y-5">
      {/* Profile fields */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 pt-5 pb-4">
          <CardHeader
            icon={<User size={15} weight="bold" />}
            title="Profile"
          />
        </div>
        <div className="px-5 pb-5 space-y-4">
          <div>
            <label className={labelCls}>Additional Title</label>
            <input
              className={inputCls}
              placeholder="e.g. Saudi Market Lead, Digital Health Specialist"
              value={additionalTitle}
              onChange={(e) => { setAdditionalTitle(e.target.value); markDirty() }}
            />
          </div>
          <div>
            <label className={labelCls}>Bio</label>
            <textarea
              className={cn(inputCls, 'resize-none min-h-[96px]')}
              placeholder="Professional summary…"
              value={bio}
              onChange={(e) => { setBio(e.target.value); markDirty() }}
            />
          </div>
        </div>
      </Card>

      {/* Contact + location */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 pt-5 pb-4">
          <CardHeader
            icon={<IdentificationCard size={15} weight="bold" />}
            title="Contact & Location"
          />
        </div>
        <div className="px-5 pb-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>
              <span className="flex items-center gap-1"><Envelope size={11} /> Email</span>
            </label>
            <input
              type="email"
              className={inputCls}
              placeholder="name@firm.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); markDirty() }}
            />
          </div>
          <div>
            <label className={labelCls}>
              <span className="flex items-center gap-1"><MapPin size={11} /> Base Market</span>
            </label>
            <input
              className={inputCls}
              placeholder="e.g. KSA, UAE"
              value={baseMarket}
              onChange={(e) => { setBaseMarket(e.target.value); markDirty() }}
            />
          </div>
          <div>
            <label className={labelCls}>
              <span className="flex items-center gap-1"><CalendarBlank size={11} /> Start Date</span>
            </label>
            <input
              type="date"
              className={inputCls}
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); markDirty() }}
            />
          </div>
          <div>
            <label className={labelCls}>
              <span className="flex items-center gap-1"><LinkedinLogo size={11} /> LinkedIn URL</span>
            </label>
            <input
              type="url"
              className={inputCls}
              placeholder="https://linkedin.com/in/…"
              value={linkedinUrl}
              onChange={(e) => { setLinkedinUrl(e.target.value); markDirty() }}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Photo URL</label>
            <input
              type="url"
              className={inputCls}
              placeholder="https://… or /images/…"
              value={photoUrl}
              onChange={(e) => { setPhotoUrl(e.target.value); markDirty() }}
            />
          </div>
        </div>
      </Card>

      {/* Files */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 pt-5 pb-4">
          <CardHeader
            icon={<Paperclip size={15} weight="bold" />}
            title="Files"
            meta={
              member.files.length > 0 ? (
                <span className="text-xs font-semibold text-slate-500">{member.files.length}</span>
              ) : undefined
            }
          />
        </div>
        {member.files.length > 0 && (
          <div className="px-5 pb-3 space-y-2">
            {member.files.map((f) => (
              <FileAttachmentRow key={f.id} file={f} memberId={member.id} />
            ))}
          </div>
        )}

        {showFileForm ? (
          <div className="px-5 pb-5 pt-2 space-y-2 border-t border-slate-100">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-semibold text-slate-600">Add file</p>
              <button onClick={() => setShowFileForm(false)} className="p-0.5 text-slate-400 hover:text-slate-700">
                <X size={13} />
              </button>
            </div>
            <input
              className={cn(inputCls, 'text-xs py-1.5')}
              placeholder="Label (e.g. CV – March 2025)"
              value={fileLabel}
              onChange={(e) => setFileLabel(e.target.value)}
            />
            <select
              className={cn(inputCls, 'text-xs py-1.5')}
              value={fileType}
              onChange={(e) => setFileType(e.target.value as TeamMemberFile['fileType'])}
            >
              {FILE_TYPES.map((t) => (
                <option key={t} value={t}>{FILE_TYPE_LABELS[t]}</option>
              ))}
            </select>
            <input
              className={cn(inputCls, 'text-xs py-1.5')}
              placeholder="File path or URL"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
            />
            <button
              onClick={handleAddFile}
              disabled={isAddingFile || !fileLabel.trim() || !filePath.trim()}
              className="w-full py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors"
            >
              {isAddingFile ? 'Saving…' : 'Add file'}
            </button>
          </div>
        ) : (
          <div className="px-5 pb-5">
            <button
              onClick={() => setShowFileForm(true)}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-violet-600 transition-colors"
            >
              <Plus size={13} weight="bold" />
              Add file
            </button>
          </div>
        )}
      </Card>

      {/* Save */}
      <div className="flex justify-end">
        <button
          onClick={handleSubmit}
          disabled={isSaving}
          className="px-5 py-2 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors"
        >
          {isSaving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  )
}
