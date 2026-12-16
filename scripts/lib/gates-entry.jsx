// Entry for the Batch 8b gate tests: every view that the roadmap shows, bundled so a test can render its markup (grid Map, not the canvas).
import { renderToStaticMarkup } from 'react-dom/server';
import TodayView from '../../src/roadmap/TodayView';
import MapView from '../../src/roadmap/MapView';
import LadderView from '../../src/roadmap/LadderView';
import ProjectsView from '../../src/roadmap/ProjectsView';
import ResourcesView from '../../src/roadmap/ResourcesView';
import MethodView from '../../src/roadmap/MethodView';
import CompetencyDetail from '../../src/roadmap/CompetencyDetail';
import ProjectDetail from '../../src/roadmap/ProjectDetail';
import ResourceDetail from '../../src/roadmap/ResourceDetail';
import TopicDetail from '../../src/roadmap/TopicDetail';
import Onboarding from '../../src/roadmap/Onboarding';
export { renderToStaticMarkup };
const r = (el) => renderToStaticMarkup(el);
export const views = {
  today: (ctx) => r(<TodayView ctx={ctx} />),
  map: (ctx) => r(<MapView ctx={ctx} selected={null} />),
  ladder: (ctx, props = {}) => r(<LadderView ctx={ctx} states={{}} currentPhase={1} {...props} />),
  projects: (ctx) => r(<ProjectsView ctx={ctx} selectedProject={null} selectedChallenge={null} />),
  resources: (ctx) => r(<ResourcesView ctx={ctx} states={{}} />),
  method: (ctx) => r(<MethodView ctx={ctx} anchor={null} />),
  competency: (ctx, id, props = {}) => r(<CompetencyDetail ctx={ctx} id={id} {...props} />),
  project: (ctx, id) => r(<ProjectDetail ctx={ctx} id={id} />),
  resource: (ctx, id) => r(<ResourceDetail ctx={ctx} id={id} />),
  topic: (ctx, id) => r(<TopicDetail ctx={ctx} id={id} />),
  help: (ctx) => r(<Onboarding ctx={ctx} onDone={() => {}} />),
};
