import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Outlet, useLocation } from 'react-router-dom'

function AuthRouteFrame() {
  const location = useLocation()
  const reduceMotion = useReducedMotion()

  return (
    <AnimatePresence initial={false} mode="wait">
      <motion.div
        key={location.pathname}
        animate={{ opacity: 1, x: 0 }}
        className="min-h-screen"
        exit={reduceMotion ? undefined : { opacity: 0, x: -12 }}
        initial={reduceMotion ? false : { opacity: 0, x: 12 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
      >
        <Outlet />
      </motion.div>
    </AnimatePresence>
  )
}

export default AuthRouteFrame
