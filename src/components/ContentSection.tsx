import type { Project, Section } from "../content.tsx";

interface ContentSectionProps {
  section: Section;
  align: "start" | "end";
  /** Position in the page (0-based) and how many sections there are, for the "01 / 04" label. */
  index: number;
  total: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function ContentSection({ section, align, index, total }: ContentSectionProps) {
  const titleId = `${section.id}-title`;

  return (
    <section id={section.id} className="section" data-align={align} aria-labelledby={titleId}>
      <div className="panel">
        <header className="panel__header">
          {/* Decorative: the heading order already conveys position. */}
          <span className="panel__index" aria-hidden="true">
            {pad(index + 1)} <span className="panel__index-total">/ {pad(total)}</span>
          </span>
          <h2 id={titleId}>{section.title}</h2>
        </header>
        <SectionBody section={section} />
      </div>
    </section>
  );
}

function SectionBody({ section }: { section: Section }) {
  switch (section.kind) {
    case "prose":
      return section.body;

    case "skills":
      return (
        <dl className="entries entries--skills">
          {section.skills.map(({ category, items }) => (
            <div key={category} className="entry">
              <dt className="entry__title">{category}</dt>
              <dd className="entry__body">
                <ul className="tags">
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      );

    case "projects":
      return (
        <>
          {section.intro}
          <ul className="entries">
            {section.projects.map((project) => (
              <ProjectItem key={project.name} project={project} />
            ))}
          </ul>
        </>
      );
  }
}

function ProjectItem({ project }: { project: Project }) {
  return (
    <li className="entry">
      <h3 className="entry__title project__title">
        <a className="project__link" href={project.url}>
          {project.name}
          <svg className="inline-icon project__arrow" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 17 17 7M9 7h8v8" />
          </svg>
        </a>
        {project.sourceUrl && (
          <a className="project__source" href={project.sourceUrl}>
            <svg className="inline-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
            </svg>
            Source<span className="visually-hidden"> code for {project.name}</span>
          </a>
        )}
      </h3>
      <p className="entry__body">{project.description}</p>
    </li>
  );
}
