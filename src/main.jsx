import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/base.css'
import App from './App.jsx'
import { loadStudy } from './content/caseStudies'

const root = createRoot(document.getElementById('root'))
const render = () => root.render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// A case study's story is its own chunk. On a direct visit, load it before the first render, so the
// page arrives whole: the prerendered article stays on screen until then, with no "Loading the
// story" step and nothing below it jumping down when the story arrives.
const study = window.location.pathname.match(/^\/(?:case-studies|work)\/([\w-]+)\/?$/)
if (study) loadStudy(study[1]).then(render, render)
else render()
