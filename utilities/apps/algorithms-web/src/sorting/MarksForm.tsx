import { useId, useState } from 'react';
import { MARKS_RULE, parseMarks } from './marks';

interface MarksFormProps {
  initialMarks: readonly number[];
  onMarks: (marks: number[]) => void;
}

/** Lets visitors sort their own marks. */
export function MarksForm({ initialMarks, onMarks }: MarksFormProps) {
  const id = useId();
  const [text, setText] = useState(initialMarks.join(', '));
  const [invalid, setInvalid] = useState(false);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const marks = parseMarks(text);
        setInvalid(!marks);
        if (marks) onMarks(marks);
      }}
    >
      <label htmlFor={`${id}-marks`}>Marks on the papers</label>
      <div className="marks-row">
        <input
          id={`${id}-marks`}
          type="text"
          autoComplete="off"
          value={text}
          aria-invalid={invalid}
          aria-describedby={`${id}-rule`}
          onChange={(event) => {
            setText(event.target.value);
            setInvalid(false);
          }}
        />
        <button type="submit">Use these marks</button>
      </div>
      <p id={`${id}-rule`} className={invalid ? 'rule error' : 'rule'}>
        {MARKS_RULE}
      </p>
      <p className="visually-hidden" role="alert">
        {invalid && `These marks cannot be used. ${MARKS_RULE}`}
      </p>
    </form>
  );
}
