// Entry for the 5c order tests: the real Projects line and board, bundled so the tests can render the markup.
import { renderToStaticMarkup } from 'react-dom/server';
import ProjectsLine from '../../src/roadmap/ProjectsLine';
import ProjectsBoard from '../../src/roadmap/ProjectsBoard';
export const renderLine = (props) => renderToStaticMarkup(<ProjectsLine {...props} />);
export const renderBoard = (props) => renderToStaticMarkup(<ProjectsBoard {...props} />);
