const POKEAPI_URL = 'https://pokeapi.co/api/v2';
let gifAtualUrl = '';
let nomePokemonAtual = '';
let popoverInstance = null;

document.addEventListener('DOMContentLoaded', () => {
  const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
  [...tooltipTriggerList].map(el => new bootstrap.Tooltip(el));

  const popoverEl = document.getElementById('btn-popover');
  popoverInstance = new bootstrap.Popover(popoverEl);

  buscarPokemon('pikachu');
});

document.getElementById('search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const termo = document.getElementById('pokemon-input').value.trim().toLowerCase();
  if (termo) {
    buscarPokemon(termo);
  }
});

document.querySelectorAll('.quick-search').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const pokemon = e.target.getAttribute('data-pokemon');
    document.getElementById('pokemon-input').value = pokemon;
    buscarPokemon(pokemon);
  });
});

function mostrarAlerta(mensagem, tipo = 'danger') {
  const alertContainer = document.getElementById('alert-container');
  const alertBox = document.getElementById('pokedex-alert');
  const alertMessage = document.getElementById('alert-message');

  alertBox.className = `alert alert-${tipo} alert-dismissible fade show`;
  alertMessage.textContent = mensagem;
  alertContainer.classList.remove('d-none');
}

function esconderAlerta() {
  document.getElementById('alert-container').classList.add('d-none');
}

function extrairFamiliaEvolutiva(chain) {
  const evolucoes = [];

  function percorrer(no) {
    if (!no) return;
    const urlParts = no.species.url.split('/').filter(Boolean);
    const id = urlParts[urlParts.length - 1];

    evolucoes.push({
      nome: no.species.name,
      id,
      imagem: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
    });

    if (no.evolves_to && no.evolves_to.length > 0) {
      no.evolves_to.forEach(proximo => percorrer(proximo));
    }
  }

  percorrer(chain);
  return evolucoes;
}

async function buscarPokemon(nomeOuId) {
  esconderAlerta();

  try {
    const pokemonRes = await fetch(`${POKEAPI_URL}/pokemon/${encodeURIComponent(nomeOuId)}`);
    if (!pokemonRes.ok) {
      mostrarAlerta(`Pokémon "${nomeOuId}" não encontrado! Verifique o nome ou número e tente novamente.`);
      return;
    }
    const pokemonData = await pokemonRes.json();

    const speciesRes = await fetch(pokemonData.species.url);
    const speciesData = await speciesRes.json();

    const evolutionRes = await fetch(speciesData.evolution_chain.url);
    const evolutionData = await evolutionRes.json();
    const evolucoes = extrairFamiliaEvolutiva(evolutionData.chain);

    renderizarPokedex(pokemonData, speciesData, evolucoes);
  } catch (error) {
    console.error('Erro ao consultar a PokeAPI:', error);
    mostrarAlerta('Erro de conexão ao consultar a PokeAPI. Verifique sua internet.');
  }
}

function renderizarPokedex(pokemon, species, evolucoes) {
  document.getElementById('pokedex-content').classList.remove('d-none');

  nomePokemonAtual = pokemon.name;

  document.getElementById('pokemon-name').textContent = pokemon.name;
  document.getElementById('pokemon-number').textContent = `#${String(pokemon.id).padStart(3, '0')}`;

  const flavorEntry = species.flavor_text_entries.find(e => e.language.name === 'en');
  const descricao = flavorEntry
    ? flavorEntry.flavor_text.replace(/[\n\f]/g, ' ')
    : 'Sem descrição disponível.';
  document.getElementById('pokemon-bio').textContent = descricao;

  if (popoverInstance) {
    popoverInstance.dispose();
  }
  const btnPopover = document.getElementById('btn-popover');
  const taxaCaptura = species.capture_rate;
  const geracao = species.generation?.name?.replace('generation-', 'Gen ').toUpperCase() || '-';
  btnPopover.setAttribute('data-bs-title', `${pokemon.name.toUpperCase()} (#${pokemon.id})`);
  btnPopover.setAttribute('data-bs-content', `Geração: ${geracao} | Taxa de Captura: ${taxaCaptura} | Felicidade Base: ${species.base_happiness}`);
  popoverInstance = new bootstrap.Popover(btnPopover);

  const typesContainer = document.getElementById('pokemon-types');
  typesContainer.innerHTML = '';
  pokemon.types.forEach(t => {
    const tipo = t.type.name;
    const badge = document.createElement('span');
    badge.className = `badge rounded-pill type-badge type-${tipo}`;
    badge.textContent = tipo;
    typesContainer.appendChild(badge);
  });

  const imagens = [
    { titulo: 'Arte Oficial', url: pokemon.sprites.other?.['official-artwork']?.front_default },
    { titulo: 'Arte Oficial Shiny', url: pokemon.sprites.other?.['official-artwork']?.front_shiny },
    { titulo: 'Home 3D Padrão', url: pokemon.sprites.other?.home?.front_default },
    { titulo: 'Home 3D Shiny', url: pokemon.sprites.other?.home?.front_shiny },
    { titulo: 'Dream World', url: pokemon.sprites.other?.dream_world?.front_default },
    { titulo: 'Sprite Frente', url: pokemon.sprites.front_default },
    { titulo: 'Sprite Costas', url: pokemon.sprites.back_default },
    { titulo: 'Sprite Shiny Frente', url: pokemon.sprites.front_shiny },
    { titulo: 'Sprite Shiny Costas', url: pokemon.sprites.back_shiny }
  ].filter(img => Boolean(img.url));

  const carouselIndicators = document.getElementById('carousel-indicators');
  const carouselInner = document.getElementById('carousel-inner');
  carouselIndicators.innerHTML = '';
  carouselInner.innerHTML = '';

  imagens.forEach((img, index) => {
    const activeClass = index === 0 ? 'active' : '';

    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('data-bs-target', '#pokemonCarousel');
    button.setAttribute('data-bs-slide-to', index);
    if (index === 0) button.className = 'active';
    carouselIndicators.appendChild(button);

    const slide = document.createElement('div');
    slide.className = `carousel-item ${activeClass}`;
    slide.innerHTML = `
      <img src="${img.url}" class="d-block w-100" alt="${img.titulo}">
      <div class="carousel-caption d-none d-md-block pb-0">
        <span class="badge bg-dark bg-opacity-75">${img.titulo}</span>
      </div>
    `;
    carouselInner.appendChild(slide);
  });

  const audioUrl = pokemon.cries?.latest || pokemon.cries?.legacy || '';
  const audioPlayer = document.getElementById('pokemon-audio');
  const btnAudio = document.getElementById('btn-audio');
  if (audioUrl) {
    audioPlayer.src = audioUrl;
    btnAudio.disabled = false;
  } else {
    btnAudio.disabled = true;
  }

  const gifFrente = pokemon.sprites.other?.showdown?.front_default || pokemon.sprites.front_default || '';
  const gifShiny = pokemon.sprites.other?.showdown?.front_shiny || pokemon.sprites.front_shiny || '';
  const gifCostas = pokemon.sprites.other?.showdown?.back_default || pokemon.sprites.back_default || '';

  gifAtualUrl = gifFrente;
  document.getElementById('gif-frente').src = gifFrente;
  document.getElementById('gif-shiny').src = gifShiny;
  document.getElementById('gif-costas').src = gifCostas;

  const statsContainer = document.getElementById('stats-container');
  statsContainer.innerHTML = '';
  pokemon.stats.forEach(s => {
    const valor = s.base_stat;
    const porcentagem = Math.min((valor / 200) * 100, 100);
    let corBarra = 'bg-primary';
    if (valor >= 100) corBarra = 'bg-success';
    else if (valor < 50) corBarra = 'bg-warning';

    statsContainer.innerHTML += `
      <div class="mb-2">
        <div class="d-flex justify-content-between small fw-bold text-uppercase">
          <span>${s.stat.name}</span>
          <span>${valor}</span>
        </div>
        <div class="progress" role="progressbar" aria-valuenow="${valor}" aria-valuemin="0" aria-valuemax="200" style="height: 12px;">
          <div class="progress-bar ${corBarra}" style="width: ${porcentagem}%"></div>
        </div>
      </div>
    `;
  });

  const evolutionsContainer = document.getElementById('evolutions-container');
  evolutionsContainer.innerHTML = '';
  evolucoes.forEach((evo, idx) => {
    const card = document.createElement('div');
    card.className = 'card text-center p-2 evolution-card border';
    card.innerHTML = `
      <img src="${evo.imagem}" class="card-img-top" alt="${evo.nome}">
      <div class="card-body p-1">
        <small class="text-muted d-block">#${String(evo.id).padStart(3, '0')}</small>
        <strong class="text-capitalize small">${evo.nome}</strong>
      </div>
    `;
    card.addEventListener('click', () => {
      document.getElementById('pokemon-input').value = evo.nome;
      buscarPokemon(evo.nome);
    });
    evolutionsContainer.appendChild(card);

    if (idx < evolucoes.length - 1) {
      const arrow = document.createElement('i');
      arrow.className = 'bi bi-arrow-right fs-4 text-muted';
      evolutionsContainer.appendChild(arrow);
    }
  });

  document.getElementById('pokemon-height').textContent = `${pokemon.height / 10} m`;
  document.getElementById('pokemon-weight').textContent = `${pokemon.weight / 10} kg`;
  document.getElementById('pokemon-exp').textContent = pokemon.base_experience ?? '-';
  document.getElementById('pokemon-habitat').textContent = species.habitat?.name || 'Desconhecido';

  const abilitiesContainer = document.getElementById('pokemon-abilities');
  abilitiesContainer.innerHTML = '';
  pokemon.abilities.forEach(a => {
    abilitiesContainer.innerHTML += `
      <span class="badge ${a.is_hidden ? 'bg-secondary' : 'bg-dark'} text-capitalize p-2">
        ${a.ability.name} ${a.is_hidden ? '(Oculta)' : ''}
      </span>
    `;
  });

  const movesContainer = document.getElementById('pokemon-moves');
  movesContainer.innerHTML = '';
  pokemon.moves.slice(0, 20).forEach(m => {
    movesContainer.innerHTML += `<span class="badge bg-light text-dark border text-capitalize">${m.move.name}</span>`;
  });
}

document.getElementById('btn-audio').addEventListener('click', () => {
  const audioPlayer = document.getElementById('pokemon-audio');
  audioPlayer.currentTime = 0;
  audioPlayer.play();
});

document.getElementById('btn-download-gif').addEventListener('click', async () => {
  if (!gifAtualUrl) {
    mostrarAlerta('Este Pokémon não possui GIF disponível para download.', 'warning');
    return;
  }

  try {
    const response = await fetch(gifAtualUrl);
    const blob = await response.blob();
    const urlTemporaria = window.URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = urlTemporaria;
    link.download = `${nomePokemonAtual}.gif`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(urlTemporaria);
  } catch (error) {
    console.error('Erro ao baixar o GIF:', error);
    mostrarAlerta('Não foi possível baixar o GIF automaticamente.', 'warning');
  }
});



