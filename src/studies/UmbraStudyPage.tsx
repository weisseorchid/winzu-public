import { useRef, useState } from 'react'
import { useMessages } from '../i18n/useMessages'
import { routePath } from '../routing/route'
import { studiesCopy } from './copy'
import { resolveHow } from './how'
import { studyById, studyCartelaTitle, studySoWhat } from './registry'
import { SpeakerIcon, SpeakerMutedIcon } from './StudyIcons'
import { StudyView } from './StudyView'
import umbraEngine from './umbra/engine.ts?gallery'
import umbraCites from './umbra/engine.ts?cite'
import umbraSoundCites from './umbra/sound.ts?cite'
import { umbraHow } from './umbra/how'
import umbraCss from './UmbraStudyPage.css?gallery'
import { UmbraField, type UmbraFieldHandle } from './umbra/UmbraField'
import './UmbraStudyPage.css'

const study = studyById('umbra')
const umbraCiteFiles = {
  'src/studies/umbra/engine.ts': umbraCites,
  'src/studies/umbra/sound.ts': umbraSoundCites,
}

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
      soWhat={studySoWhat(study, locale)}
      howHeading={text.howItWorks}
      how={resolveHow(umbraHow, locale, umbraCiteFiles)}
      locale={locale}
      excerpts={[umbraEngine, umbraCss]}
      viewCodeLabel={text.viewCode}
      sourceLabel={text.viewSource}
      codeFilesLabel={text.codeFiles}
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
