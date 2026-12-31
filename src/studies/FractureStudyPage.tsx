import { useMessages } from '../i18n/useMessages'
import { routePath } from '../routing/route'
import { studiesCopy } from './copy'
import { resolveHow } from './how'
import { studyById, studyCartelaTitle, studyPoem } from './registry'
import { StudyView } from './StudyView'
import './FractureStudyPage.css'
import fractureEngine from './fracture/engine.ts?gallery'
import fractureCites from './fracture/engine.ts?cite'
import { fractureHow } from './fracture/how'
import { FractureField } from './fracture/FractureField'

const study = studyById('fracture')
const fractureCiteFiles = { 'src/studies/fracture/engine.ts': fractureCites }

export function FractureStudyPage() {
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
      howHeading={text.howItWorks}
      how={resolveHow(fractureHow, locale, fractureCiteFiles)}
      locale={locale}
      excerpts={[fractureEngine]}
      viewCodeLabel={text.viewCode}
      sourceLabel={text.viewSource}
      codeFilesLabel={text.codeFiles}
    >
      <FractureField
        label={text.fractureLive}
        stillLabel={text.fractureStill}
      />
    </StudyView>
  )
}
