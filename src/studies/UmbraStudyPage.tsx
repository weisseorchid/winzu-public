import { useRef, useState } from 'react'
import { useMessages } from '../i18n/useMessages'
import { routePath } from '../routing/route'
import { studiesCopy } from './copy'
import { galleryExcerpt, studySourceUrl } from './galleryExcerpt'
import { studyById, studyCartelaTitle } from './registry'
import { SpeakerIcon, SpeakerMutedIcon } from './StudyIcons'
import { StudyView } from './StudyView'
import umbraEngineSource from './umbra/engine.ts?raw'
import { UmbraField, type UmbraFieldHandle } from './umbra/UmbraField'
import './UmbraStudyPage.css'

const study = studyById('umbra')
const excerpt = galleryExcerpt(umbraEngineSource)

export function UmbraStudyPage() {
  const { locale } = useMessages()
  const text = studiesCopy(locale)
  const fieldRef = useRef<UmbraFieldHandle>(null)
  const [soundOn, setSoundOn] = useState(false)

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
      soWhat={study.soWhat[locale]}
      excerpt={excerpt}
      viewCodeLabel={text.viewCode}
      sourceHref={studySourceUrl(study.sourcePath)}
      sourceLabel={text.viewSource}
      toolbar={
        <button
          type="button"
          className="study-icon study-sound"
          aria-pressed={soundOn}
          aria-label={text.sound}
          title={text.sound}
          onClick={() => {
            const next = !soundOn
            fieldRef.current?.setSoundEnabled(next)
            setSoundOn(next)
          }}
        >
          {soundOn ? <SpeakerIcon /> : <SpeakerMutedIcon />}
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
