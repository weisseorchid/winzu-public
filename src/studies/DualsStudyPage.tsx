import { Duals } from './duals/Duals'
import dualsEngine from './duals/engine.ts?gallery'
import { useMessages } from '../i18n/useMessages'
import { routePath } from '../routing/route'
import { studiesCopy } from './copy'
import { studyById, studyCartelaTitle, studyPoem } from './registry'
import { StudyView } from './StudyView'
import './DualsStudyPage.css'

const study = studyById('duals')

export function DualsStudyPage() {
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
      poem={studyPoem(study, locale)}
      excerpts={[dualsEngine]}
      viewCodeLabel={text.viewCode}
      sourceLabel={text.viewSource}
      codeFilesLabel={text.codeFiles}
    >
      <Duals />
    </StudyView>
  )
}
