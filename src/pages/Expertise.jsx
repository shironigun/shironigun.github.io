import { Link, useDocumentTitle } from '../lib/router';
import PageHeader from '../components/PageHeader';
import { ProjectGrid } from '../components/ProjectCard';
import { areaBySlug, areas } from '../content/expertise';
import { projectPages } from '../content/projects';
import NotFound from './NotFound';
import styles from './Expertise.module.css';

// One area of practice: what I do in it, the case studies that prove it, and short answers.
// The copy lives in content/expertise.js; the evidence cards are the case studies themselves.
export default function Expertise({ slug }) {
  const area = areaBySlug[slug];
  useDocumentTitle(area ? area.title : 'Page not found: Mahmood Ahmad');
  if (!area) return <NotFound />;
  const evidence = area.evidence.map((s) => projectPages.find((p) => p.slug === s)).filter(Boolean);
  const others = areas.filter((a) => a.slug !== area.slug);

  return (
    <div style={{ '--area': area.colour }}>
      <PageHeader art={area.art} crumbs={[{ label: area.name }]} kicker="Area of practice" title={area.name} lead={area.lead}>
        <dl className={styles.facts}>
          <div><dt>My title</dt><dd>AI Product Analyst</dd></div>
          <div><dt>Case studies here</dt><dd>{evidence.length}</dd></div>
          <div><dt>Related areas</dt><dd>{others.map((o) => o.short).join(', ')}</dd></div>
        </dl>
      </PageHeader>

      <section className="section" aria-labelledby="practice-title">
        <div className={`container ${styles.intro}`}>
          <div className={styles.prose}>
            {area.intro.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
          </div>
          <div>
            <h2 id="practice-title" className={styles.subhead}>What I do</h2>
            <ol className={styles.practices}>
              {area.practices.map((p, i) => (
                <li key={p.title}>
                  <span className={styles.num} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{p.title}</h3>
                  <p>{p.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="evidence-title">
        <div className="container">
          <h2 id="evidence-title" className={styles.subhead}>The evidence</h2>
          <p className={styles.sublead}>Each case study separates what I decided, what AI built and what the team delivered.</p>
          <ProjectGrid projects={evidence} dense />
        </div>
      </section>

      <section className="section" aria-labelledby="answers-title">
        <div className={`container ${styles.answersWrap}`}>
          <h2 id="answers-title" className={styles.subhead}>Quick answers</h2>
          <dl className={styles.answers}>
            {area.questions.map((x) => (
              <div key={x.q}>
                <dt>{x.q}</dt>
                <dd>{x.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section" aria-labelledby="related-title" data-reveal="off">
        <div className="container">
          <h2 id="related-title" className={styles.subhead}>Other areas of practice</h2>
          <ul className={styles.related}>
            {others.map((o) => (
              <li key={o.slug} style={{ '--area': o.colour }}>
                <Link to={`/${o.slug}`}>
                  <span className={styles.relName}>{o.name}</span>
                  <span className={styles.relLead}>{o.description}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className={styles.more}>
            Or read <Link to="/case-studies">every case study</Link>, <Link to="/writing">my writing and talks</Link>, or <Link to="/about">about me</Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
