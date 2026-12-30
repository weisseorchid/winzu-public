import { TwoGestures } from '../components/TwoGestures/TwoGestures'
import gesturesEngineSource from '../components/TwoGestures/engine.ts?raw'
import { useMessages } from '../i18n/useMessages'
import { routePath } from '../routing/route'
import { studiesCopy } from './copy'
import { galleryExcerpt, studySourceUrl } from './galleryExcerpt'
import { studyById, studyCartelaTitle } from './registry'
import { StudyView } from './StudyView'
import './TwoGesturesStudyPage.css'

const study = studyById('two-gestures')
const excerpt = galleryExcerpt(gesturesEngineSource)

export function TwoGesturesStudyPage() {
  const { locale } = useMessages()
  const text = studiesCopy(locale)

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
    >
      <TwoGestures />
    </StudyView>
  )
}
