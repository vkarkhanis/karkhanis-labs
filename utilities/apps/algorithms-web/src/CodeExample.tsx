/** Shows how to call the algorithm. */
export function CodeExample({ code }: { code: string }) {
  return (
    <section className="card" aria-labelledby="code-heading">
      <h2 id="code-heading">Use it in your code</h2>
      <p>The library is not on npm yet. This is how you will call it.</p>
      <pre tabIndex={0} role="region" aria-label="Code example">
        <code>{code.trim()}</code>
      </pre>
    </section>
  );
}
