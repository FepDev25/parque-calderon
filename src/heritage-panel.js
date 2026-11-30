import { categories, filterPlaces, placesById } from "./heritage-catalog.js";

export function heritagePanel(panel, { icon, inspect, frame, followFlowers, followingFlowers, followBus, followingBus }) {
  let category = "todas";
  let query = "";
  let lastPlace = null;

  function button(label, className, glyph) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = className;
    element.textContent = label;
    if (glyph)
      element.insertAdjacentHTML(
        "beforeend",
        '<span aria-hidden="true">' + icon(glyph) + "</span>",
      );
    return element;
  }

  function catalog(returning = false) {
    panel.classList.remove("heritage-detail");
    panel.classList.add("heritage", "heritage-catalog");
    panel.innerHTML = `
      <h2 id="heritage-heading" tabindex="-1">Patrimonio</h2>
      <label class="heritage-search">
        <span aria-hidden="true">${icon("search")}</span>
        <input type="search" placeholder="Buscar un lugar" aria-label="Buscar en Patrimonio"
          aria-controls="heritage-results" autocomplete="off" spellcheck="false">
      </label>
      <div class="heritage-filters" role="group" aria-label="Tipo de lugar"></div>
      <p class="heritage-count" aria-live="polite"></p>
      <div class="heritage-results" id="heritage-results"></div>`;
    panel.setAttribute("aria-labelledby", "heritage-heading");
    const input = panel.querySelector("input");
    const filters = panel.querySelector(".heritage-filters");
    const status = panel.querySelector(".heritage-count");
    const results = panel.querySelector(".heritage-results");
    const filterButtons = new Map();
    input.value = query;

    function render() {
      const matches = filterPlaces(query, category);
      status.textContent =
        matches.length === 1 ? "1 lugar" : matches.length + " lugares";
      filterButtons.forEach((control, value) => {
        control.setAttribute("aria-pressed", String(value === category));
      });
      results.replaceChildren();
      results.scrollTop = 0;
      if (matches.length === 0) {
        const empty = document.createElement("p");
        empty.className = "heritage-empty";
        empty.textContent = "No hay coincidencias.";
        results.append(empty);
      }
      for (const [key, label] of categories) {
        const entries = matches.filter((place) => place.category === key);
        if (!entries.length) continue;
        if (category === "todas") {
          const heading = document.createElement("h3");
          heading.textContent = label;
          results.append(heading);
        }
        const list = document.createElement("ul");
        for (const place of entries) {
          const row = document.createElement("li");
          const item = button(place.name, "heritage-row", "chevron-right");
          item.dataset.id = place.id;
          item.onclick = () => {
            lastPlace = place.id;
            inspect(place.id);
          };
          row.append(item);
          list.append(row);
        }
        results.append(list);
      }
    }

    for (const [value, label] of [["todas", "Todos"], ...categories]) {
      const control = button(label, "heritage-filter");
      control.onclick = () => {
        category = value;
        render();
      };
      filterButtons.set(value, control);
      filters.append(control);
    }
    input.oninput = () => {
      query = input.value;
      render();
    };
    render();
    const target =
      returning &&
      lastPlace &&
      results.querySelector(`[data-id="${lastPlace}"]`);
    if (target) target.focus();
    else panel.querySelector("h2").focus({ preventScroll: true });
  }

  function detail(place, active, showCatalog) {
    panel.classList.remove("heritage-catalog");
    panel.classList.add("heritage", "heritage-detail");
    panel.innerHTML = `
      <div class="heritage-detail-head"></div>
      <div class="heritage-detail-body">
        <small></small>
        <h2 id="heritage-heading" tabindex="-1"></h2>
        <p></p>
      </div>`;
    panel.setAttribute("aria-labelledby", "heritage-heading");
    const heading = panel.querySelector("h2");
    const body = panel.querySelector(".heritage-detail-body");
    const back = button("Volver a Patrimonio", "heritage-back", "arrow-left");
    back.onclick = showCatalog;
    panel.querySelector(".heritage-detail-head").append(back);
    body.querySelector("small").textContent = place.type;
    heading.textContent = place.name;
    body.querySelector("p").textContent = place.info;
    if (place.views?.length) {
      const list = document.createElement("div");
      list.className = "heritage-views";
      list.setAttribute("role", "group");
      list.setAttribute("aria-label", "Encuadres");
      const controls = [
        place.viewLabel,
        ...place.views.map(({ label }) => label),
      ].map((label, i) => {
        const control = button(label, "heritage-view");
        control.setAttribute("aria-pressed", String(i === active));
        control.onclick = () => {
          controls.forEach((item, index) =>
            item.setAttribute("aria-pressed", String(index === i)),
          );
          frame(place, i);
        };
        list.append(control);
        return control;
      });
      body.append(list);
    }
    if (place.id === "parque" || place.id === "flores") {
      const follow = button("Seguir recorrido a Flores", "heritage-view flower-follow");
      follow.setAttribute("aria-pressed", String(followingFlowers()));
      follow.onclick = followFlowers;
      body.append(follow);
    }
    if (place.id === "cordero") {
      const follow = button("Seguir bus turístico", "heritage-view bus-follow");
      follow.setAttribute("aria-pressed", String(followingBus()));
      follow.onclick = followBus;
      body.append(follow);
    }
    if (place.related?.length) {
      const title = document.createElement("h3");
      title.textContent = "En el entorno";
      const list = document.createElement("ul");
      list.className = "heritage-related";
      for (const id of place.related) {
        const linked = placesById.get(id);
        const item = button(linked.name, "heritage-row", "chevron-right");
        item.onclick = () => inspect(id);
        const row = document.createElement("li");
        row.append(item);
        list.append(row);
      }
      body.append(title, list);
    }
    heading.focus({ preventScroll: true });
  }

  return { catalog, detail };
}
