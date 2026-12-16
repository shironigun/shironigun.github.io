// Entry for the 6a evidence tests: the real "Why?" panels and the method page, bundled so a test can render the markup.
import { renderToStaticMarkup } from 'react-dom/server';
import { PhaseWhy, PrereqWhy, ResourceWhy } from '../../src/roadmap/EvidencePanel';
import MethodView from '../../src/roadmap/MethodView';
export { renderToStaticMarkup, PhaseWhy, PrereqWhy, ResourceWhy, MethodView };
export const renderMethod = (props) => renderToStaticMarkup(<MethodView {...props} />);
