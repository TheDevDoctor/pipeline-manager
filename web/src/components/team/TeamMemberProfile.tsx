import Link from 'next/link'
import { ArrowLeft, PencilSimple, LinkedinLogo, Envelope, MapPin, CalendarBlank } from '@phosphor-icons/react/dist/ssr'
import { MemberLevelBadge } from './MemberLevelBadge'
import { MemberStatusBadge } from './MemberStatusBadge'
import type { TeamMemberDetail } from '@/lib/types/team'
import { safeReturnUrl } from '@/lib/utils/cn'

interface Props {
  member: TeamMemberDetail
  returnTo?: string
}

export function TeamMemberProfile({ member, returnTo }: Props) {
  const initials = member.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const startYear = member.startDate ? new Date(member.startDate).getFullYear() : null

  const hasMeta = !!(member.email || member.baseMarket || startYear || member.linkedinUrl)

  return (
    <>
      {/* ── Bare header row (matches pipeline detail page pattern) ── */}
      <div className="flex items-center gap-3">
        <Link
          href={safeReturnUrl(returnTo, '/team')}
          className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white border border-slate-200/60 transition-colors"
        >
          <ArrowLeft size={16} />
        </Link>

        {/* Avatar */}
        <div className="shrink-0">
          {member.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={member.photoUrl}
              alt={member.name}
              className="w-10 h-10 rounded-xl object-cover bg-slate-100"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
              <span className="text-sm font-bold">{initials}</span>
            </div>
          )}
        </div>

        {/* Name + subtitle */}
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold text-slate-900 leading-tight truncate">{member.name}</h1>
          {member.additionalTitle && (
            <p className="text-sm text-slate-500">{member.additionalTitle}</p>
          )}
        </div>

        {/* Badges + edit */}
        <div className="flex items-center gap-2 shrink-0">
          <MemberLevelBadge level={member.level} />
          <MemberStatusBadge status={member.utilisationStatus} />
          <Link
            href={`/team/${member.id}/edit`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors"
          >
            <PencilSimple size={14} />
            Edit
          </Link>
        </div>
      </div>

      {/* ── Bio + meta card (only shown when there's content) ── */}
      {(member.bio || hasMeta) && (
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-5">
          {member.bio ? (
            <p className="text-sm text-slate-600 leading-relaxed">{member.bio}</p>
          ) : (
            <p className="text-sm text-slate-300 italic">No bio added yet.</p>
          )}

          {hasMeta && (
            <div className="flex items-center gap-5 mt-3 flex-wrap">
              {member.email && (
                <a
                  href={`mailto:${member.email}`}
                  className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-violet-600 transition-colors"
                >
                  <Envelope size={13} className="text-slate-400" />
                  {member.email}
                </a>
              )}
              {member.baseMarket && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin size={13} className="text-slate-400" />
                  {member.baseMarket}
                </div>
              )}
              {startYear && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <CalendarBlank size={13} className="text-slate-400" />
                  Joined {startYear}
                </div>
              )}
              {member.linkedinUrl && (
                <a
                  href={member.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-violet-600 transition-colors"
                >
                  <LinkedinLogo size={13} className="text-slate-400" />
                  LinkedIn
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </>
  )
}
