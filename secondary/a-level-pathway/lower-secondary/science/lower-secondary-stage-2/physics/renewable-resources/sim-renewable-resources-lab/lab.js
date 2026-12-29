/* Lesson 9: the existing renewables page shown unchanged inside the quiz and PDF wrapper. */
export function simulation(host, api) {
  const f = document.createElement("iframe"); f.src = "lab.html"; f.title = "Renewable Resources Lab"; f.style.cssText = "width:100%;height:80vh;min-height:520px;border:0;border-radius:18px;display:block";
  f.addEventListener("load", () => { api.state.explored = api.state.explored || {}; api.state.explored.opened = true; api.save(); });
  host.append(f);
}
