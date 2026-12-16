/* Load speech synthesis and its selected dictionary only when narration needs them. */
(() => {
  const workerUrl = new URL("speech-worker.js", document.currentScript.src);
  let worker;
  let active;
  let nextId = 0;

  function stop() {
    const request = active;
    active = null;
    if (request?.node) {
      request.node.onended = null;
      request.node.stop();
      request.node.disconnect();
    }
  }

  function finish(error) {
    const request = active;
    active = null;
    if (!request) return;
    request.node?.disconnect();
    if (error) request.onError?.(error);
    else request.onEnd?.();
  }

  function receive({ data }) {
    if (active?.id !== data.id) return;
    if (data.error) return finish(new Error(data.error));
    try {
      const { ctx } = active;
      const decoded = ctx.createBuffer(1, data.samples.length, data.sampleRate);
      decoded.copyToChannel(data.samples, 0);
      const node = ctx.createBufferSource();
      node.buffer = decoded;
      node.connect(ctx.destination);
      active.node = node;
      node.onended = () => { if (active?.id === data.id) finish(); };
      node.start();
    } catch (error) {
      finish(error);
    }
  }

  window.stopFallbackSpeech = stop;
  window.fallbackSpeech = async (text, language, options, ctx, onEnd, onError) => {
    stop();
    const id = ++nextId;
    active = { id, ctx, onEnd, onError };
    try {
      if (ctx.state === "suspended") await ctx.resume();
      if (active?.id !== id) return;
      if (!worker) {
        worker = new Worker(workerUrl, { type: "module" });
        worker.onmessage = receive;
        worker.onerror = (event) => {
          worker.terminate();
          worker = null;
          finish(new Error(event.message || "Speech engine unavailable"));
        };
      }
      worker.postMessage({ id, text, language, options });
    } catch (error) {
      if (active?.id === id) finish(error);
    }
  };
})();
