import init, { check_web } from "./groundlens.js";

self.onmessage = async ({ data }) => {
  try {
    await init();
    self.postMessage(check_web(data.answer, data.source, data.fields));
  } catch {
    self.postMessage(null);
  }
};
