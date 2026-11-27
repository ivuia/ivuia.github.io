async function renderAbout(container) {
  container.innerHTML = `<div class="journal-loading">carregando...</div>`;

  let data;
  try {
    const res = await fetch("about/about.json");
    data = await res.json();
  } catch (e) {
    container.innerHTML = `<div class="journal-empty">erro ao carregar.</div>`;
    return;
  }

  container.innerHTML = `
    <div class="about-wrapper">

      <div class="about-top">
        <img src="${data.avatar}" alt="avatar" class="about-avatar" />
        <div class="about-top-text">
          <h2 class="about-nome">${data.nome}</h2>
          ${data.ocupacao ? `<p class="about-ocupacao">${data.ocupacao}</p>` : ""}
          <p class="about-bio">${data.bio}</p>
        </div>
      </div>

      <div class="about-body">

        <div class="about-row">
          ${
            data.informacoes
              ? `
            <div class="about-block">
              <span class="about-block-title">informações</span>
              <ul class="about-simple-list">
                ${data.informacoes.idade ? `<li>${data.informacoes.idade}</li>` : ""}
                ${data.informacoes.localizacao ? `<li>${data.informacoes.localizacao}</li>` : ""}
                ${data.informacoes.ocupacao ? `<li>${data.informacoes.ocupacao}</li>` : ""}
              </ul>
            </div>`
              : ""
          }

          ${
            data.atualmente
              ? `
            <div class="about-block">
              <span class="about-block-title">atualmente</span>
              <div class="about-now">
                ${[["lendo", data.atualmente.lendo], ["assistindo", data.atualmente.assistindo], ["jogando", data.atualmente.jogando]]
                  .filter(([, v]) => v && v.length)
                  .map(([k, v]) => `
                    <div class="about-now-row">
                      <span class="about-now-key">${k}</span>
                      <span class="about-now-val">${[].concat(v).join(" · ")}</span>
                    </div>`)
                  .join("")}
              </div>
            </div>`
              : ""
          }
        </div>

        ${
          data.favoritos
            ? `
          <div class="about-block">
            <span class="about-block-title">favoritos</span>
            <div class="about-favs-grid">
              ${[["artistas", data.favoritos.artistas], ["jogos", data.favoritos.jogos], ["animes", data.favoritos.animes]]
                .filter(([, v]) => v && v.length)
                .map(([k, v]) => `
                  <div class="about-fav-col">
                    <span class="about-fav-label">${k}</span>
                    <ul class="about-fav-list">
                      ${v.map((i) => `<li>${i}</li>`).join("")}
                    </ul>
                  </div>`)
                .join("")}
            </div>
          </div>`
            : ""
        }

      </div>
    </div>
  `;
}
