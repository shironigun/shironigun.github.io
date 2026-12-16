// Entry for the 7a tests: the real Today, Ladder and Topic screens, bundled so a test can render their markup.
import { renderToStaticMarkup } from 'react-dom/server';
import TodayView from '../../src/roadmap/TodayView';
import LadderView from '../../src/roadmap/LadderView';
import TopicDetail from '../../src/roadmap/TopicDetail';
export { renderToStaticMarkup };
export const renderToday = (ctx) => renderToStaticMarkup(<TodayView ctx={ctx} />);
export const renderLadder = (ctx, props = {}) => renderToStaticMarkup(<LadderView ctx={ctx} states={{}} currentPhase={1} {...props} />);
export const renderTopic = (ctx, id) => renderToStaticMarkup(<TopicDetail ctx={ctx} id={id} />);
