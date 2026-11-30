/*
 * DINO BRASIL — Corrida das Capitais
 * ----------------------------------
 * Arquivo principal com as regras do jogo, perguntas de Geografia
 * e a comunicação obrigatória com o portal.
 */
(function () {
  "use strict";

  // 1. Configurações gerais do jogo
  var CONFIG = {
    rounds: 8,
    maxLives: 3,
    slug: "dino-brasil",
  };

  // Banco de desafios organizado em 3 níveis de dificuldade (fácil -> médio -> difícil)
  var DESAFIOS = {
    facil: [
      {
        estado: "São Paulo",
        capital: "São Paulo",
        opcoes: ["São Paulo", "Campinas", "Santos"],
        dica: "São Paulo é o único estado do Sudeste que tem o mesmo nome da sua capital.",
      },
      {
        estado: "Rio de Janeiro",
        capital: "Rio de Janeiro",
        opcoes: ["Rio de Janeiro", "Niterói", "Petrópolis"],
        dica: "A cidade do Rio de Janeiro é a capital do estado do Rio de Janeiro.",
      },
      {
        estado: "Paraná",
        capital: "Curitiba",
        opcoes: ["Curitiba", "Londrina", "Maringá"],
        dica: "Curitiba é a capital do Paraná, na Região Sul do Brasil.",
      },
      {
        estado: "Minas Gerais",
        capital: "Belo Horizonte",
        opcoes: ["Belo Horizonte", "Uberlândia", "Ouro Preto"],
        dica: "Belo Horizonte foi planejada para ser a capital de Minas Gerais.",
      },
      {
        estado: "Bahia",
        capital: "Salvador",
        opcoes: ["Salvador", "Feira de Santana", "Ilhéus"],
        dica: "Salvador foi a primeira capital do Brasil e é a capital da Bahia.",
      },
    ],
    medio: [
      {
        estado: "Amazonas",
        capital: "Manaus",
        opcoes: ["Manaus", "Belém", "Porto Velho"],
        dica: "Manaus fica no encontro dos rios Negro e Solimões e é a capital do Amazonas.",
      },
      {
        estado: "Rio Grande do Sul",
        capital: "Porto Alegre",
        opcoes: ["Porto Alegre", "Caxias do Sul", "Pelotas"],
        dica: "Porto Alegre fica às margens do Lago Guaíba e é a capital gaúcha.",
      },
      {
        estado: "Pernambuco",
        capital: "Recife",
        opcoes: ["Recife", "Olinda", "Caruaru"],
        dica: "Recife é a capital de Pernambuco, conhecida por suas pontes e rios.",
      },
      {
        estado: "Ceará",
        capital: "Fortaleza",
        opcoes: ["Fortaleza", "Juazeiro do Norte", "Sobral"],
        dica: "Fortaleza é a capital do Ceará, no litoral do Nordeste.",
      },
      {
        estado: "Goiás",
        capital: "Goiânia",
        opcoes: ["Goiânia", "Anápolis", "Brasília"],
        dica: "Goiânia é a capital de Goiás; Brasília fica no Distrito Federal.",
      },
    ],
    dificil: [
      {
        estado: "Santa Catarina",
        capital: "Florianópolis",
        opcoes: ["Florianópolis", "Joinville", "Blumenau"],
        dica: "Apesar de Joinville ser a maior cidade, Florianópolis é a capital de Santa Catarina.",
      },
      {
        estado: "Mato Grosso",
        capital: "Cuiabá",
        opcoes: ["Cuiabá", "Campo Grande", "Sinop"],
        dica: "Cuiabá é a capital de Mato Grosso; Campo Grande é de Mato Grosso do Sul.",
      },
      {
        estado: "Tocantins",
        capital: "Palmas",
        opcoes: ["Palmas", "Araguaína", "Gurupi"],
        dica: "Palmas é a capital mais jovem do Brasil, fundada para ser capital do Tocantins.",
      },
      {
        estado: "Rondônia",
        capital: "Porto Velho",
        opcoes: ["Porto Velho", "Rio Branco", "Boa Vista"],
        dica: "Porto Velho é a capital de Rondônia; Rio Branco é do Acre e Boa Vista de Roraima.",
      },
      {
        estado: "Sergipe",
        capital: "Aracaju",
        opcoes: ["Aracaju", "Maceió", "João Pessoa"],
        dica: "Aracaju é a capital de Sergipe, o menor estado brasileiro em área.",
      },
    ],
  };

  // Estado atual da partida
  var estadoJogo = {
    rodadaAtual: 0,
    pontos: 0,
    chances: CONFIG.maxLives,
    listaRodadas: [],
    inicioTempo: null,
    timerId: null,
    bloqueado: false,
    terminou: false,
    iniciado: false,
  };

  // Elementos da tela
  var els = {
    board: document.getElementById("board"),
    scenery: document.getElementById("scenery"),
    dino: document.getElementById("dino"),
    obstacle: document.getElementById("obstacle"),
    stateName: document.getElementById("state-name"),
    promptState: document.getElementById("prompt-state"),
    options: document.getElementById("options"),
    feedback: document.getElementById("feedback"),
    round: document.getElementById("round"),
    total: document.getElementById("total"),
    score: document.getElementById("score"),
    lives: document.getElementById("lives"),
    biome: document.getElementById("biome"),
    timer: document.getElementById("timer"),
    startOverlay: document.getElementById("start-overlay"),
    startBtn: document.getElementById("start-btn"),
    restart: document.getElementById("restart"),
    result: document.getElementById("result"),
    resultIcon: document.getElementById("result-icon"),
    resultTitle: document.getElementById("result-title"),
    resultText: document.getElementById("result-text"),
    playAgain: document.getElementById("play-again"),
  };

  // 2. Contrato com o portal: avisa que o jogo carregou
  window.parent.postMessage({ type: "vrgame:ready" }, "*");

  // Embaralha uma lista sem alterar a original
  function embaralhar(lista) {
    var copia = lista.slice();
    for (var i = copia.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = copia[i];
      copia[i] = copia[j];
      copia[j] = temp;
    }
    return copia;
  }

  // Monta as 8 rodadas aumentando a dificuldade aos poucos
  function montarRodadas() {
    var faceis = embaralhar(DESAFIOS.facil).slice(0, 3);
    var medios = embaralhar(DESAFIOS.medio).slice(0, 3);
    var dificeis = embaralhar(DESAFIOS.dificil).slice(0, 2);
    return faceis.concat(medios, dificeis);
  }

  function formatarTempo(ms) {
    return (ms / 1000).toFixed(1).replace(".", ",") + "s";
  }

  function iniciarCronometro() {
    if (estadoJogo.inicioTempo) return;
    estadoJogo.inicioTempo = Date.now();
    estadoJogo.timerId = window.setInterval(function () {
      els.timer.textContent = formatarTempo(Date.now() - estadoJogo.inicioTempo);
    }, 100);
  }

  function pararCronometro() {
    if (estadoJogo.timerId) {
      window.clearInterval(estadoJogo.timerId);
      estadoJogo.timerId = null;
    }
  }

  // Atualiza os corações de chances na tela
  function atualizarChances() {
    var texto = "";
    for (var i = 0; i < CONFIG.maxLives; i++) {
      texto += i < estadoJogo.chances ? "❤️" : "🖤";
    }
    els.lives.textContent = texto;
  }

  // Desenha árvores (Floresta) ou cactos (Deserto) no fundo da pista
  function desenharCenario(tipoMapa) {
    els.scenery.innerHTML = "";
    var posicoes = ["14%", "36%", "62%", "84%"];

    posicoes.forEach(function (pos) {
      var item = document.createElement("div");
      item.className = "prop";
      item.style.left = pos;

      if (tipoMapa === "floresta") {
        item.innerHTML =
          '<svg width="42" height="64" viewBox="0 0 42 64" aria-hidden="true">' +
          '<rect x="17" y="42" width="8" height="22" fill="#78350f"/>' +
          '<polygon points="21,4 4,34 38,34" fill="#15803d"/>' +
          '<polygon points="21,18 2,46 40,46" fill="#166534"/>' +
          "</svg>";
      } else {
        item.innerHTML =
          '<svg width="36" height="58" viewBox="0 0 36 58" aria-hidden="true">' +
          '<rect x="14" y="10" width="8" height="48" rx="4" fill="#15803d"/>' +
          '<path d="M14 28 H6 V18 H10 V24 H14 Z" fill="#15803d"/>' +
          '<path d="M22 22 H30 V13 H26 V18 H22 Z" fill="#15803d"/>' +
          "</svg>";
      }

      els.scenery.appendChild(item);
    });
  }

  // Alterna automaticamente entre Floresta (rodadas 1 a 4) e Deserto (rodadas 5 a 8)
  function atualizarMapa() {
    if (estadoJogo.rodadaAtual < 4) {
      els.board.classList.remove("biome-deserto");
      els.board.classList.add("biome-floresta");
      els.biome.textContent = "Floresta";
      desenharCenario("floresta");
    } else {
      els.board.classList.remove("biome-floresta");
      els.board.classList.add("biome-deserto");
      els.biome.textContent = "Deserto";
      desenharCenario("deserto");
    }
  }

  // Mostra o obstáculo e os botões da rodada atual
  function carregarRodada() {
    estadoJogo.bloqueado = false;
    var desafio = estadoJogo.listaRodadas[estadoJogo.rodadaAtual];

    els.round.textContent = String(estadoJogo.rodadaAtual + 1);
    els.stateName.textContent = desafio.estado;
    els.promptState.textContent = desafio.estado;
    els.obstacle.classList.remove("passed");
    els.dino.classList.remove("jumping", "stumbling");

    atualizarMapa();

    els.options.innerHTML = "";
    var opcoesEmbaralhadas = embaralhar(desafio.opcoes);

    opcoesEmbaralhadas.forEach(function (cidade) {
      var botao = document.createElement("button");
      botao.type = "button";
      botao.className = "option-btn";
      botao.textContent = cidade;
      botao.disabled = !estadoJogo.iniciado;
      botao.addEventListener("click", function () {
        verificarResposta(cidade, botao);
      });
      els.options.appendChild(botao);
    });
  }

  // Confere a escolha do jogador, anima o dino e explica o porquê
  function verificarResposta(cidadeEscolhida, botaoClicado) {
    if (estadoJogo.bloqueado || estadoJogo.terminou || !estadoJogo.iniciado) {
      return;
    }

    estadoJogo.bloqueado = true;
    iniciarCronometro();

    var desafio = estadoJogo.listaRodadas[estadoJogo.rodadaAtual];
    var acertou = cidadeEscolhida === desafio.capital;
    var botoes = els.options.querySelectorAll(".option-btn");

    botoes.forEach(function (btn) {
      btn.disabled = true;
      if (btn.textContent === desafio.capital) {
        btn.classList.add("is-correct");
      }
    });

    if (acertou) {
      estadoJogo.pontos += 1;
      els.score.textContent = String(estadoJogo.pontos);
      els.dino.classList.add("jumping");
      els.obstacle.classList.add("passed");
      els.feedback.className = "feedback ok";
      els.feedback.textContent = "Pulo perfeito! " + desafio.dica;
    } else {
      botaoClicado.classList.add("is-wrong");
      estadoJogo.chances -= 1;
      atualizarChances();
      els.dino.classList.add("stumbling");
      els.feedback.className = "feedback err";
      els.feedback.textContent =
        "Ops, tropeçou! A capital de " +
        desafio.estado +
        " é " +
        desafio.capital +
        ". " +
        desafio.dica;
    }

    // Dá tempo para o jogador ler a explicação e ver o pulo antes de avançar
    window.setTimeout(function () {
      if (estadoJogo.chances <= 0) {
        finalizarJogo(false);
        return;
      }

      estadoJogo.rodadaAtual += 1;

      if (estadoJogo.rodadaAtual >= CONFIG.rounds) {
        finalizarJogo(true);
        return;
      }

      els.feedback.className = "feedback";
      els.feedback.textContent =
        estadoJogo.rodadaAtual === 4
          ? "Novo mapa desbloqueado: Deserto pré-histórico! Continue pulando!"
          : "Próximo obstáculo à frente! Escolha a capital certa.";
      carregarRodada();
    }, 2200);
  }

  function finalizarJogo(venceu) {
    estadoJogo.terminou = true;
    pararCronometro();

    var tempoMs = estadoJogo.inicioTempo
      ? Date.now() - estadoJogo.inicioTempo
      : 0;

    els.result.hidden = false;

    if (venceu) {
      els.resultIcon.textContent = "🏆";
      els.resultTitle.textContent = "Você cruzou o Brasil!";
      els.resultText.textContent =
        "Parabéns! Você acertou " +
        estadoJogo.pontos +
        " de " +
        CONFIG.rounds +
        " capitais em " +
        formatarTempo(tempoMs) +
        ".";
    } else {
      els.resultIcon.textContent = "🦕";
      els.resultTitle.textContent = "Acabaram as 3 chances!";
      els.resultText.textContent =
        "O dino tropeçou 3 vezes e voltou para o início. Você fez " +
        estadoJogo.pontos +
        " pontos. Tente novamente!";
    }

    // 3. Contrato com o portal: envia o placar final
    window.parent.postMessage(
      {
        type: "vrgame:finish",
        score: estadoJogo.pontos,
        maxScore: CONFIG.rounds,
        timeMs: tempoMs,
        detail: { jogo: CONFIG.slug, venceu: venceu },
      },
      "*"
    );
  }

  function iniciarCorrida() {
    estadoJogo.iniciado = true;
    els.startOverlay.hidden = true;
    els.feedback.className = "feedback";
    els.feedback.textContent = "Corrida iniciada! Clique na capital certa para pular.";

    var botoes = els.options.querySelectorAll(".option-btn");
    botoes.forEach(function (btn) {
      btn.disabled = false;
    });

    iniciarCronometro();
  }

  function reiniciarJogo() {
    pararCronometro();
    estadoJogo.rodadaAtual = 0;
    estadoJogo.pontos = 0;
    estadoJogo.chances = CONFIG.maxLives;
    estadoJogo.listaRodadas = montarRodadas();
    estadoJogo.inicioTempo = null;
    estadoJogo.bloqueado = false;
    estadoJogo.terminou = false;
    estadoJogo.iniciado = false;

    els.score.textContent = "0";
    els.total.textContent = String(CONFIG.rounds);
    els.timer.textContent = "0,0s";
    els.result.hidden = true;
    els.startOverlay.hidden = false;
    els.feedback.className = "feedback";
    els.feedback.textContent = "Toque em começar para iniciar a corrida!";

    atualizarChances();
    carregarRodada();
    reportHeight();
  }

  // 4. Tema claro/escuro e redimensionamento para o portal
  function applyTheme(theme) {
    if (theme === "dark" || theme === "light") {
      document.documentElement.dataset.theme = theme;
    }
  }

  function preferredTheme() {
    try {
      var fromQuery = new URLSearchParams(window.location.search).get("theme");
      if (fromQuery === "dark" || fromQuery === "light") return fromQuery;
    } catch (error) {
      // ignora erro se URLSearchParams não estiver disponível
    }

    try {
      var saved = window.localStorage.getItem("theme");
      if (saved === "dark" || saved === "light") return saved;
    } catch (error) {
      // ignora erro se o armazenamento estiver bloqueado
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  var lastHeight = 0;

  function reportHeight() {
    var height = Math.ceil(document.body.getBoundingClientRect().height);
    if (Math.abs(height - lastHeight) < 4) return;
    lastHeight = height;
    window.parent.postMessage({ type: "vrgame:resize", height: height }, "*");
  }

  window.addEventListener("message", function (event) {
    if (!event.data) return;

    if (event.data.type === "vrgame:theme") {
      applyTheme(event.data.theme);
    }

    if (event.data.type === "vrgame:fullscreen") {
      document.documentElement.classList.toggle(
        "is-fullscreen",
        Boolean(event.data.fullscreen)
      );
      reportHeight();
    }
  });

  els.startBtn.addEventListener("click", iniciarCorrida);
  els.restart.addEventListener("click", reiniciarJogo);
  els.playAgain.addEventListener("click", reiniciarJogo);

  applyTheme(preferredTheme());

  if (window.self === window.top) {
    document.documentElement.classList.add("is-standalone");
  }

  window.addEventListener("storage", function (event) {
    if (event.key === "theme") applyTheme(event.newValue);
  });

  window.addEventListener("resize", reportHeight);
  if ("ResizeObserver" in window) {
    new ResizeObserver(reportHeight).observe(document.body);
  }
  window.requestAnimationFrame(reportHeight);

  reiniciarJogo();
})();