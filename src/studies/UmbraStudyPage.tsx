import { useRef, useState } from 'react'
import { useMessages } from '../i18n/useMessages'
import { routePath } from '../routing/route'
import { studiesCopy } from './copy'
import { studyById, studyCaption, studyTitle } from './registry'
import { StudyView } from './StudyView'
import { UmbraField, type UmbraFieldHandle } from './umbra/UmbraField'
import './UmbraStudyPage.css'

const study = studyById('umbra')

export function UmbraStudyPage() {
  const { locale } = useMessages()
  const text = studiesCopy(locale)
  const fieldRef = useRef<UmbraFieldHandle>(null)
  const [soundOn, setSoundOn] = useState(false)

  return (
    <StudyView
      backHref={routePath('studies', locale)}
      backLabel={text.back}
      numberLabel={text.studyNumber(study.number)}
      title={studyTitle(study, locale)}
      caption={studyCaption(study, locale)}
      toolbar={
        <button
          type="button"
          className="study-sound"
          aria-pressed={soundOn}
          onClick={() => {
            const next = !soundOn
            fieldRef.current?.setSoundEnabled(next)
            setSoundOn(next)
          }}
        >
          {text.sound}
        </button>
      }
    >
      <UmbraField
        ref={fieldRef}
        label={text.umbraLive}
        stillLabel={text.umbraStill}
      />
    </StudyView>
  )
}
