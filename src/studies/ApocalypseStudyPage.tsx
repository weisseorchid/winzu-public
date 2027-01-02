import { useMessages } from '../i18n/useMessages'
import { routePath } from '../routing/route'
import { studiesCopy } from './copy'
import { resolveHow } from './how'
import { studyById, studyCartelaTitle, studyPoem } from './registry'
import { StudyView } from './StudyView'
import './ApocalypseStudyPage.css'
import apocalypseEngine from './apocalypse/engine.ts?gallery'
import apocalypseCites from './apocalypse/engine.ts?cite'
import { apocalypseHow } from './apocalypse/how'
import { ApocalypseField } from './apocalypse/ApocalypseField'

const study = studyById('apocalypse')
const apocalypseCiteFiles = {
  'src/studies/apocalypse/engine.ts': apocalypseCites,
}

export function ApocalypseStudyPage() {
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
      how={resolveHow(apocalypseHow, locale, apocalypseCiteFiles)}
      locale={locale}
      excerpts={[apocalypseEngine]}
      viewCodeLabel={text.viewCode}
      sourceLabel={text.viewSource}
      codeFilesLabel={text.codeFiles}
    >
      <ApocalypseField
        label={text.apocalypseLive}
        stillLabel={text.apocalypseStill}
      />
    </StudyView>
  )
}
