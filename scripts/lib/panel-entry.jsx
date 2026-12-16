// Entry for the 7b tests: the real competency panel, bundled so a test can render its markup (any tab, long texts open or closed).
import { renderToStaticMarkup } from 'react-dom/server';
import CompetencyDetail from '../../src/roadmap/CompetencyDetail';
import { Excerpt } from '../../src/roadmap/Excerpt';
export { renderToStaticMarkup };
export const renderCompetency = (ctx, id, props = {}) => renderToStaticMarkup(<CompetencyDetail ctx={ctx} id={id} {...props} />);
export const renderExcerpt = (props) => renderToStaticMarkup(<Excerpt {...props} />);
