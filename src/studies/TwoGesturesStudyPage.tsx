import { TwoGestures } from '../components/TwoGestures/TwoGestures'
import { useMessages } from '../i18n/useMessages'
import { routePath } from '../routing/route'
import { studiesCopy } from './copy'
import { studyById, studyCaption, studyTitle } from './registry'
import { StudyView } from './StudyView'
import './TwoGesturesStudyPage.css'

const study = studyById('two-gestures')

export function TwoGesturesStudyPage() {
  const { locale } = useMessages()
  const text = studiesCopy(locale)

  return (
    <StudyView
      backHref={routePath('studies', locale)}
      backLabel={text.back}
      numberLabel={text.studyNumber(study.number)}
      title={studyTitle(study, locale)}
      caption={studyCaption(study, locale)}
    >
      <TwoGestures />
    </StudyView>
  )
}
