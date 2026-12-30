import { Duals } from '../studies/duals/Duals'
import { useMessages } from '../i18n/useMessages'
import './HomePage.css'

export function HomePage() {
  const { t } = useMessages()

  return (
    <div className="home">
      <h1 id="page-title" className="sr-only" tabIndex={-1}>
        {t('home.title')}
      </h1>
      <Duals />
    </div>
  )
}
