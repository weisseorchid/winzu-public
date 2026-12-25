import { useState } from 'react'
import { useMessages } from '../i18n/useMessages'
import { routePath } from '../routing/route'
import { studiesCopy } from './copy'
import { studyById, studyCaption, studyTitle } from './registry'
import { StudyView } from './StudyView'
import './TidalStudyPage.css'
import { TidalField } from './tidal/TidalField'
import type { TidalMode } from './tidal/engine'

const study = studyById('tidal')

export function TidalStudyPage() {
  const { locale } = useMessages()
  const text = studiesCopy(locale)
  const [mode, setMode] = useState<TidalMode>('structural')

  return (
    <StudyView
      backHref={routePath('studies', locale)}
      backLabel={text.back}
      numberLabel={text.studyNumber(study.number)}
      title={studyTitle(study, locale)}
      caption={studyCaption(study, locale)}
      toolbar={
        <div
          className="study-mode"
          role="radiogroup"
          aria-label={text.modeLabel}
        >
          <ModeOption
            checked={mode === 'structural'}
            label={text.structural}
            onSelect={() => setMode('structural')}
          />
          <ModeOption
            checked={mode === 'fluid'}
            label={text.fluid}
            onSelect={() => setMode('fluid')}
          />
        </div>
      }
    >
      <TidalField
        mode={mode}
        label={text.tidalLive}
        stillLabel={text.tidalStill}
      />
    </StudyView>
  )
}

function ModeOption({
  checked,
  label,
  onSelect,
}: {
  checked: boolean
  label: string
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      className="study-mode__option"
      role="radio"
      aria-checked={checked}
      tabIndex={checked ? 0 : -1}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (
          event.key !== 'ArrowRight' &&
          event.key !== 'ArrowLeft' &&
          event.key !== 'ArrowDown' &&
          event.key !== 'ArrowUp'
        ) {
          return
        }
        event.preventDefault()
        const group = event.currentTarget.parentElement
        if (!group) return
        const options = [
          ...group.querySelectorAll<HTMLButtonElement>('[role="radio"]'),
        ]
        const index = options.indexOf(event.currentTarget)
        const delta =
          event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1
        const next = options[(index + delta + options.length) % options.length]
        next?.focus()
        next?.click()
      }}
    >
      {label}
    </button>
  )
}
