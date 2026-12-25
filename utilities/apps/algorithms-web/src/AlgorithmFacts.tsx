import type { CatalogueEntry } from '@ki/algorithms/catalogue';

/** Speed, memory and advice for one algorithm, from the library's catalogue. */
export function AlgorithmFacts({ algorithm }: { algorithm: CatalogueEntry }) {
  const { time, extraSpace, stable, useWhen, avoidWhen } = algorithm;
  const facts = [
    ['Fastest', time.best],
    ['Usual', time.average],
    ['Slowest', time.worst],
    ['Extra memory', extraSpace],
    ...(stable === undefined ? [] : [['Keeps equal items in order', stable ? 'Yes' : 'No']]),
  ];

  return (
    <section className="card" aria-labelledby="facts-heading">
      <h2 id="facts-heading">Speed and memory</h2>
      <dl className="facts">
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p>
        Here, <em>n</em> is the number of items. These show how the work and memory grow as the list
        gets longer.
      </p>
      <h3>Use it when</h3>
      <AdviceList advice={useWhen} />
      <h3>Choose something else when</h3>
      <AdviceList advice={avoidWhen} />
    </section>
  );
}

function AdviceList({ advice }: { advice: readonly string[] }) {
  return (
    <ul>
      {advice.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
