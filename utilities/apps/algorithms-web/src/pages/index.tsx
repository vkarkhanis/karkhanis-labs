import { catalogue } from '@ki/algorithms/catalogue';
import { LessonList } from '../LessonList';
import { render } from './render';

render(<LessonList algorithms={catalogue} />);
