import type { CatalogueEntry } from '@ki/algorithms/catalogue';

export function LessonList({ algorithms }: { algorithms: readonly CatalogueEntry[] }) {
  return (
    <ul className="lesson-list">
      {algorithms.map(({ id, name, summary, lessonExample }) => (
        <li key={id} className="card">
          <h2>
            <a href={`/algorithms/${id}`}>{name}</a>
          </h2>
          <p>{summary}</p>
          <p className="example">Example: {lessonExample}</p>
        </li>
      ))}
    </ul>
  );
}
