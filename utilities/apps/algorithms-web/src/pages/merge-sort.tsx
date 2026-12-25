import { catalogue, type CatalogueEntry } from '@ki/algorithms/catalogue';
import { AlgorithmFacts } from '../AlgorithmFacts';
import { CodeExample } from '../CodeExample';
import exampleCode from '../sorting/merge-sort.example.ts?raw';
import { MergeSortLesson } from '../sorting/MergeSortLesson';
import { render } from './render';

const algorithm = catalogue.find(({ id }) => id === 'merge-sort') as CatalogueEntry;

render(
  <>
    <MergeSortLesson />
    <AlgorithmFacts algorithm={algorithm} />
    <CodeExample code={exampleCode} />
  </>,
);
