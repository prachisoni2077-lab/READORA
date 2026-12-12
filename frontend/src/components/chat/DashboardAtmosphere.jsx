import { lazy, Suspense } from 'react'

const AiOrb = lazy(() => import('./AiOrb.jsx'))

function DashboardAtmosphere() {
  return (
    <div aria-hidden="true" className="dashboard-atmosphere">
      <span className="dashboard-light dashboard-light-one" />
      <span className="dashboard-light dashboard-light-two" />
      <span className="dashboard-light dashboard-light-three" />
      <span className="dashboard-particle dashboard-particle-one" />
      <span className="dashboard-particle dashboard-particle-two" />
      <span className="dashboard-particle dashboard-particle-three" />
      <span className="dashboard-particle dashboard-particle-four" />
      <span className="dashboard-particle dashboard-particle-five" />
      <span className="dashboard-particle dashboard-particle-six" />
      <span className="dashboard-particle dashboard-particle-seven" />
      <span className="dashboard-particle dashboard-particle-eight" />
      <div className="dashboard-orb-stage">
        <Suspense fallback={null}>
          <AiOrb className="dashboard-orb-background" />
        </Suspense>
      </div>
    </div>
  )
}

export default DashboardAtmosphere
