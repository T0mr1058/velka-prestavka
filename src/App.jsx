import { useEffect, useState } from 'react'
import { Home } from './components/Home.jsx'
import { TeacherApp } from './components/TeacherApp.jsx'
import { StudentApp } from './components/StudentApp.jsx'

export default function App() {
  const [path, setPath] = useState(location.pathname)
  useEffect(() => {
    const f = () => setPath(location.pathname)
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])
  const go = (p) => { history.pushState(null, '', p); setPath(p.split('?')[0]) }
  if (path.startsWith('/ucitel')) return <TeacherApp onHome={() => go('/')} />
  if (path.startsWith('/hra')) return <StudentApp onHome={() => go('/')} />
  return <Home onStudent={() => go('/hra')} onTeacher={() => go('/ucitel')} />
}
