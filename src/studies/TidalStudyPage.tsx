import { useState, type ReactNode } from 'react'
import { useMessages } from '../i18n/useMessages'
import { routePath } from '../routing/route'
import { studiesCopy } from './copy'
import { resolveHow } from './how'
import { studyById, studyCartelaTitle, studySoWhat } from './registry'
import { FluidIcon, StructuralIcon } from './StudyIcons'
import { StudyView } from './StudyView'
import './TidalStudyPage.css'
import tidalEngine from './tidal/engine.ts?gallery'
import tidalCites from './tidal/engine.ts?cite'
import { tidalHow } from './tidal/how'
import { TidalField } from './tidal/TidalField'
import type { TidalMode } from './tidal/engine'

const study = studyById('tidal')
const tidalCiteFiles = { 'src/studies/tidal/engine.ts': tidalCites }

export function TidalStudyPage() {
  const { locale } = useMessages()
  const text = studiesCopy(locale)
  const [mode, setMode] = useState<TidalMode>('structural')

  return (
    <StudyView
      backHref={routePath('studies', locale)}
      backLabel={text.backToStudies}
      title={studyCartelaTitle(study, locale)}
      numberLabel={text.studyNumber(study.number)}
      numberShort={text.studyNumberShort(study.number)}
      medium={study.medium[locale]}
      dimensions={study.dimensions[locale]}
      compactLine={study.compactLine[locale]}
      aboutLabel={text.about}
      soWhat={studySoWhat(study, locale)}
      howHeading={text.howItWorks}
      how={resolveHow(tidalHow, locale, tidalCiteFiles)}
      locale={locale}
      excerpts={[tidalEngine]}
      viewCodeLabel={text.viewCode}
      sourceLabel={text.viewSource}
      codeFilesLabel={text.codeFiles}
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
          >
            <StructuralIcon />
          </ModeOption>
          <ModeOption
            checked={mode === 'fluid'}
            label={text.fluid}
            onSelect={() => setMode('fluid')}
          >
            <FluidIcon />
          </ModeOption>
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
  children,
}: {
  checked: boolean
  label: string
  onSelect: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className="study-icon"
      role="radio"
      aria-checked={checked}
      aria-label={label}
      title={label}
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
      {children}
    </button>
  )
}
