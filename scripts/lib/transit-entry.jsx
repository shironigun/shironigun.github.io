// Entry for the transit-line tests: bundled by esbuild (React and the line's own components together) so a test can render
// the real markup with react-dom/server and call the item components directly. Not part of the app.
import { renderToStaticMarkup } from 'react-dom/server';
import ProjectsLine, { Halt, Mark, Station } from '../../src/roadmap/ProjectsLine';
export { renderToStaticMarkup, ProjectsLine, Halt, Mark, Station };
export const renderLine = (props) => renderToStaticMarkup(<ProjectsLine {...props} />);
