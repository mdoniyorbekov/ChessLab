import { createEspeak, toFloat32 } from "./dist/browser.js";

const dataUrl = new URL("./espeak-ng-data/", import.meta.url);
let engine;
let current;

self.onmessage = async ({ data }) => {
  const { id, text, language, options = {} } = data;
  current = id;
  try {
    const lang = String(language).toLowerCase().split("-")[0];
    if (!["en", "ru", "uz"].includes(lang)) throw Error("Unsupported speech language");
    engine ??= createEspeak({ dataUrl }).catch(error => { engine = null; throw error; });
    const voice = await engine;
    await voice.loadLanguages([lang]);
    if (current !== id) return;
    const { samples, sampleRate } = voice.synthesize(text, {
      voice: lang,
      pitch: Math.round(Math.min(99, Math.max(0, 50 * (options.pitch ?? 1)))),
      rate: Math.round(Math.min(400, Math.max(80, 165 * (options.rate ?? 1)))),
      volume: Math.round(Math.min(100, Math.max(0, 100 * (options.volume ?? 1)))),
    });
    if (!samples.length) throw Error("Empty speech sample");
    const output = toFloat32(samples);
    self.postMessage({ id, samples: output, sampleRate }, [output.buffer]);
  } catch (error) {
    if (current === id) self.postMessage({ id, error: String(error) });
  }
};
