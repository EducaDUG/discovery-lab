/* "Ask Mr Guevara" now lives inside the single "First time here?" button (first-time.js, CLAUDE.md §28).
   Kept so engine.js and external-activity.js keep their call. */
import { addFirstTimeButton } from "./first-time.js?v=10";
export { glow } from "./first-time.js?v=10";
export function addAskButton(host, config, type) {
  if (host && config) addFirstTimeButton(host, type, config);
}
