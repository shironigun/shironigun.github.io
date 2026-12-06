import { Link, useDocumentTitle } from '../lib/router';
import PageHeader from '../components/PageHeader';
import { DocButton } from '../components/DocumentViewer';
import { articles } from '../content/writing';
import { events } from '../content/achievements';
import styles from './Expertise.module.css';
import w from './Writing.module.css';

// Everything written or presented, in one place: the articles, the talks and workshops, the
// courses and handbooks, and the public documents. Each item links to where it lives.
const group = (name) => events.find((g) => g.group === name)?.items ?? [];
const talks = [...group('Talks'), ...group('Workshops and sessions')].sort((a, b) => b.date.localeCompare(a.date));
const courses = group('Courses I wrote');
const documents = [
  { title: 'Working with Claude: The Eleven Building Blocks', meta: 'Handbook, 183 pages, August 2026', href: '/documents/working-with-claude-eleven-building-blocks.pdf' },
  { title: 'How-to guide standard', meta: 'Standard, 8 pages, November 2026', href: '/documents/how-to-guide-standard.pdf' },
  { title: 'Postman API testing evaluation', meta: 'Evaluation, 10 pages, 2025', href: '/documents/postman-api-testing-evaluation.pdf' },
  { title: 'Postman proof of concept', meta: 'Presentation, 35 slides, May 2025', href: '/documents/postman-poc-presentation.pdf' },
  { title: 'Selenium WebDriver notes in C#', meta: 'Guide, 13 pages, December 2023', href: '/documents/selenium-csharp-notes.pdf' },
];

function Item({ title, when, detail, to }) {
  return (
    <li className={w.item}>
      <p className={w.when}>{when}</p>
      <div>
        <h3 className={w.title}>{to ? <Link to={to}>{title}</Link> : title}</h3>
        {detail && <p className={w.detail}>{detail}</p>}
      </div>
    </li>
  );
}

export default function Writing() {
  useDocumentTitle('Writing and talks: Mahmood Ahmad');
  return (
    <>
      <PageHeader
        art="casefiles"
        crumbs={[{ label: 'Writing and talks' }]}
        title="Writing and talks"
        lead="Articles, talks, courses and documents on product work, quality and AI. Each one comes out of the work itself."
      />

      <section className="section" aria-labelledby="articles-title">
        <div className="container">
          <h2 id="articles-title" className={styles.subhead}>Articles</h2>
          <ul className={w.articles}>
            {articles.map((a) => (
              <li key={a.slug}>
                <Link to={`/writing/${a.slug}`} className={w.article}>
                  <span className={w.meta}>{a.date} · {a.readTime}</span>
                  <span className={w.articleTitle}>{a.title}</span>
                  <span className={w.excerpt}>{a.excerpt}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="talks-title">
        <div className="container">
          <h2 id="talks-title" className={styles.subhead}>Talks and workshops</h2>
          <ul className={w.list}>{talks.map((t) => <Item key={t.title} {...t} />)}</ul>
        </div>
      </section>

      <section className="section" aria-labelledby="courses-title">
        <div className={`container ${w.two}`}>
          <div>
            <h2 id="courses-title" className={styles.subhead}>Courses and handbooks</h2>
            <ul className={w.list}>{courses.map((c) => <Item key={c.title} {...c} />)}</ul>
          </div>
          <div>
            <h2 className={styles.subhead}>Documents</h2>
            <ul className={w.list}>
              {documents.map((d) => (
                <li key={d.href} className={w.item}>
                  <p className={w.when}>PDF</p>
                  <div>
                    <h3 className={w.title}><DocButton src={d.href} title={d.title} className={w.docLink}>{d.title}</DocButton></h3>
                    <p className={w.detail}>{d.meta}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
