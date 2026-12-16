// Entry for the G-7B-VISUAL test: the real Topic panel and competency panel, bundled so a test can render their markup.
import { renderToStaticMarkup } from 'react-dom/server';
import CompetencyDetail from '../../src/roadmap/CompetencyDetail';
import TopicDetail from '../../src/roadmap/TopicDetail';
export const renderCompetency = (ctx, id) => renderToStaticMarkup(<CompetencyDetail ctx={ctx} id={id} initialTab="learn" expanded={false} />);
export const renderTopic = (ctx, id) => renderToStaticMarkup(<TopicDetail ctx={ctx} id={id} />);
