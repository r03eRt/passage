export function runControllers(controllers, invoke, signal) {
  const queue = [...controllers].values();

  function advance() {
    if (signal.aborted) return;
    const step = queue.next();
    if (step.done) return;

    let resume = advance;
    invoke(step.value, () => {
      const continuation = resume;
      resume = undefined;
      continuation?.();
    });
  }

  advance();
}
