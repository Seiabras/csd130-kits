import { baixarJSON } from './biblioteca.mjs';
import { CLAVES, desenharPartitura, musicXML, notasDaLicao, quantizar } from './partitura.mjs';
import { montarLicao } from './pulso.mjs';
import { acompanhamentoSemBateria, decodificarPista, treinoDoPacote } from './treino-do-estudo.mjs';

const EXEMPLO = [60, 62, 64, 67, 69, 67, 64, 62]
  .map((midi, indice) => ({ passo: indice * 4, duracao: 4, midi }));
const PERCUSSAO = notasDaLicao(montarLicao(70, 2));

export function lerPacote(pacote) {
  if (pacote?.formato !== 'pulso-partitura-1' || typeof pacote.titulo !== 'string' ||
    !Number.isFinite(pacote.bpm) || pacote.bpm < 30 || pacote.bpm > 260 ||
    !Number.isInteger(pacote.compassos) || pacote.compassos < 1 || pacote.compassos > 128 ||
    !Number.isFinite(pacote.duracao) || pacote.duracao <= 0 || !Array.isArray(pacote.pistas) ||
    !pacote.pistas.length || pacote.pistas.length > 6 || new Set(pacote.pistas.map(p => p?.id)).size !== pacote.pistas.length) {
    throw new Error('Escolha um pacote de partitura e pistas gerado pelo Pulso.');
  }
  for (const pista of pacote.pistas) {
    if (!pista || typeof pista.id !== 'string' || typeof pista.nome !== 'string' ||
      !CLAVES.some(item => item[0] === pista.clave) || typeof pista.audio !== 'string' || !pista.audio ||
      !Array.isArray(pista.notas) || pista.notas.length > 40000 || pista.notas.some(nota =>
        !nota || !Number.isFinite(nota.inicio) || nota.inicio < 0 || !Number.isFinite(nota.fim) ||
        nota.fim <= nota.inicio || !Number.isInteger(nota.midi) || nota.midi < 0 || nota.midi > 127)) {
      throw new Error('O pacote contém uma pista inválida.');
    }
  }
  return pacote;
}

export function baixarPartitura(notas, opcoes) {
  const arquivo = new Blob([musicXML(notas, opcoes)], { type: 'application/vnd.recordare.musicxml+xml' });
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement('a');
  link.href = url;
  link.download = (opcoes.titulo || 'partitura').replace(/[\\/:*?"<>|]/g, '-').slice(0, 100) + '.musicxml';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function configurarEstudo(ui, { aoAbrir, aoPraticar } = {}) {
  let escolhida, arquivo, motorLocal = false, pacote, contexto, tocando, pausa = 0, pesquisa;
  let pistas = [];
  const alvo = ui['estudo-status'];
  const informar = msg => { alvo.textContent = msg; };

  function botao(texto, executar) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'botao-contorno';
    item.textContent = texto;
    item.addEventListener('click', executar);
    return item;
  }

  for (const [id, nome] of CLAVES) ui['clave-estudo'].add(new Option(nome, id));

  function estadoPartitura() {
    const clave = ui['clave-estudo'].value;
    const oitavas = Number(ui['oitava-estudo'].value);
    const notas = escolhida ? escolhida.grade : (clave === 'percussion' ? PERCUSSAO : EXEMPLO);
    return { notas, clave, oitavas, compassos: pacote?.compassos ?? 2, bpm: pacote?.bpm ?? 70,
      titulo: pacote ? pacote.titulo + ' · ' + escolhida.nome : 'Exemplo Pulso' };
  }

  function exibirPartitura() {
    const { notas, ...opcoes } = estadoPartitura();
    ui['oitava-estudo'].disabled = !/^[GFC][1-5]$/.test(opcoes.clave);
    desenharPartitura(ui['partitura-estudo'], notas, opcoes);
    marcarCompasso();
  }

  function escolher(pista) {
    escolhida = pista;
    // A pista de bateria usa cabeças de percussão, sem reinterpretar as notas MIDI como suas alturas.
    const seletor = ui['clave-estudo'];
    for (const opcao of seletor.options) {
      opcao.disabled = pista?.clave === 'percussion' ? opcao.value !== 'percussion' : Boolean(pista) && opcao.value === 'percussion';
    }
    if (pista) seletor.value = pista.clave;
    ui['oitava-estudo'].value = '0';
    exibirPartitura();
    for (const item of pistas) item.partitura.setAttribute('aria-pressed', String(item === pista));
  }

  function tempoAtual() {
    return tocando ? Math.min(pacote.duracao, Math.max(0, contexto.currentTime - tocando.inicio) *
      tocando.velocidade + tocando.posicao) : pausa;
  }

  function marcarCompasso() {
    if (!pacote) return;
    const indice = Math.min(pacote.compassos - 1, Math.floor(tempoAtual() * pacote.bpm / 240));
    const anterior = ui['partitura-estudo'].querySelector('.compasso-em-estudo');
    const atual = ui['partitura-estudo'].children[indice];
    if (anterior === atual) return;
    anterior?.classList.remove('compasso-em-estudo');
    atual?.classList.add('compasso-em-estudo');
    const treino = treinoDoPacote(pacote, indice);
    ui['trecho-treino-estudo'].hidden = !treino;
    ui['trecho-treino-estudo'].textContent = treino ? 'Prática de bateria · ' + treino.trecho.nome + ' · grade simplificada' : '';
  }

  function atualizarGanhos() {
    const temSolo = pistas.some(item => item.solo);
    for (const pista of pistas) {
      pista.botaoSolo.setAttribute('aria-pressed', String(pista.solo));
      pista.botaoMudo.setAttribute('aria-pressed', String(pista.mudo));
      if (pista.ganho) pista.ganho.gain.value = !pista.mudo && (!temSolo || pista.solo) ? 1 : 0;
    }
  }

  function pararMix() {
    if (!tocando) return;
    pausa = tempoAtual();
    for (const pista of pistas) {
      pista.fonte?.stop();
      pista.ganho?.disconnect();
      pista.fonte = pista.ganho = null;
    }
    tocando = null;
    ui['parar-mix'].disabled = true;
    ui['posicao-mix'].value = pausa;
  }

  async function tocarMix() {
    if (!pacote || tocando) return;
    const atual = pacote;
    ui['tocar-mix'].disabled = true;
    try {
      contexto ??= new AudioContext();
      await contexto.resume();
      await Promise.all(pistas.map(async pista => {
        if (pista.buffer) return;
        pista.buffer = await decodificarPista(contexto, pista);
      }));
      if (pacote !== atual || ui.estudo.hidden) return;
      if (pausa > pacote.duracao - 0.07) pausa = 0;
      const inicio = contexto.currentTime + 0.08;
      const velocidade = Number(ui['velocidade-mix'].value);
      for (const pista of pistas) {
        if (pausa >= pista.buffer.duration) continue;
        pista.fonte = contexto.createBufferSource();
        pista.ganho = contexto.createGain();
        pista.fonte.buffer = pista.buffer;
        pista.fonte.playbackRate.value = velocidade;
        pista.fonte.connect(pista.ganho).connect(contexto.destination);
        pista.fonte.start(inicio, pausa);
      }
      atualizarGanhos();
      const execucao = { inicio, posicao: pausa, velocidade };
      tocando = execucao;
      ui['parar-mix'].disabled = false;
      function tick() {
        if (tocando !== execucao) return;
        const t = tempoAtual();
        ui['posicao-mix'].value = t;
        marcarCompasso();
        if (t >= atual.duracao) pararMix();
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    } catch (erro) {
      informar('O navegador não conseguiu tocar o pacote: ' + erro.message);
    } finally {
      ui['tocar-mix'].disabled = false;
    }
  }

  function abrirPacote(dados) {
    const novo = lerPacote(dados);
    pararMix();
    pacote = novo;
    pausa = 0;
    ui['titulo-pacote'].textContent = pacote.titulo + ' · ' + pacote.bpm + ' BPM';
    ui['salvar-pacote'].hidden = false;
    ui.mixer.hidden = false;
    ui['praticar-bateria-estudo'].hidden = !aoPraticar || !pacote.pistas.some(pista => pista.id === 'drums' && pista.notas.length);
    ui['posicao-mix'].max = pacote.duracao;
    ui['posicao-mix'].value = 0;
    ui['pistas-mix'].replaceChildren();
    pistas = pacote.pistas.map(dadosPista => {
      const pista = { ...dadosPista, grade: quantizar(dadosPista.notas, pacote.bpm, pacote.compassos) };
      const linha = document.createElement('div');
      linha.className = 'pista-mix';
      const etiqueta = document.createElement('span');
      etiqueta.textContent = pista.nome + ' · ' + pista.grade.length + ' notas';
      pista.partitura = botao('Ver partitura de ' + pista.nome, () => escolher(pista));
      pista.botaoSolo = botao('Solo', () => {
        pista.solo = !pista.solo;
        if (pista.solo) pista.mudo = false;
        atualizarGanhos();
      });
      pista.botaoMudo = botao('Silenciar', () => { pista.mudo = !pista.mudo; atualizarGanhos(); });
      linha.append(etiqueta, pista.partitura, pista.botaoSolo, pista.botaoMudo);
      ui['pistas-mix'].append(linha);
      return pista;
    });
    escolher(pistas[0]);
    atualizarGanhos();
    informar('Estimativa automática. Confira os ataques e as notas ouvindo a pista isolada.');
  }

  async function buscar(consulta) {
    pesquisa?.abort();
    const atual = new AbortController();
    pesquisa = atual;
    const params = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: 'filetype:audio ' + consulta,
      gsrnamespace: '6', gsrlimit: '8', prop: 'imageinfo', iiprop: 'url|mime|extmetadata',
      iiextmetadatafilter: 'LicenseShortName', format: 'json', origin: '*' });
    ui['resultados-faixa'].replaceChildren();
    informar('Buscando no Wikimedia Commons…');
    try {
      const resposta = await fetch('https://commons.wikimedia.org/w/api.php?' + params, { signal: atual.signal });
      if (!resposta.ok) throw new Error('O Wikimedia Commons não respondeu.');
      const dados = await resposta.json();
      if (atual.signal.aborted) return;
      const audios = Object.values(dados.query?.pages ?? {}).sort((a, b) => a.index - b.index)
        .filter(item => item.imageinfo?.[0]?.mime.startsWith('audio/'));
      for (const resultado of audios) {
        const info = resultado.imageinfo[0];
        const linha = document.createElement('div');
        linha.className = 'pista-mix';
        const link = document.createElement('a');
        link.href = info.descriptionurl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = resultado.title.replace(/^File:/, '');
        const detalhe = document.createElement('span');
        detalhe.textContent = info.extmetadata?.LicenseShortName?.value?.replace(/<[^>]*>/g, '') || 'Licença na página da faixa';
        linha.append(link, detalhe, botao('Usar este áudio', async () => {
          try {
            informar('Carregando áudio do Wikimedia Commons…');
            const conexao = await fetch(info.url);
            if (!conexao.ok) throw new Error('Abra o link da faixa e escolha o arquivo baixado.');
            arquivo = new File([await conexao.blob()], link.textContent, { type: info.mime });
            ui['audio-selecionado'].textContent = arquivo.name;
            informar(motorLocal ? 'Ajuste o trecho e inicie a análise.' : 'Para separar a faixa, abra o Pulso local no computador.');
          } catch (erro) { informar(erro.message); }
        }));
        ui['resultados-faixa'].append(linha);
      }
      informar(audios.length ? audios.length + ' resultados de áudio aberto.' : 'Nenhum áudio encontrado no Commons. Tente outra busca ou abra o YouTube.');
    } catch (erro) {
      if (!atual.signal.aborted) informar('A busca no Commons falhou. Você ainda pode usar a busca no YouTube.');
    }
  }

  function mostrar(aberto) {
    ui.estudo.hidden = !aberto;
    if (aberto) {
      aoAbrir?.();
      exibirPartitura();
    } else pararMix();
  }

  ui['buscar-faixa'].addEventListener('submit', evento => {
    evento.preventDefault();
    const consulta = ui['consulta-faixa'].value.trim();
    if (!consulta) return;
    ui['buscar-yt'].href = 'https://www.youtube.com/results?' + new URLSearchParams({ search_query: consulta });
    ui['buscar-yt'].hidden = false;
    buscar(consulta);
  });
  ui['audio-analise'].addEventListener('change', evento => {
    arquivo = evento.target.files[0] ?? arquivo;
    ui['audio-selecionado'].textContent = arquivo?.name ?? '';
  });
  ui['analisar-faixa'].addEventListener('submit', async evento => {
    evento.preventDefault();
    if (!motorLocal || !arquivo) {
      informar('Escolha o arquivo de áudio para analisar.');
      return;
    }
    ui['rodar-analise'].disabled = true;
    const modo = ui['analise-modelo'].value;
    const params = new URLSearchParams({ titulo: arquivo.name.replace(/\.[^.]+$/, ''), bpm: ui['analise-bpm'].value,
      inicio: ui['analise-inicio'].value, compassos: ui['analise-compassos'].value,
      modelo: modo.startsWith('solo-') ? 'htdemucs' : modo, solo: modo.startsWith('solo-') ? modo.slice(5) : '' });
    informar('Analisando neste computador. A primeira execução pode baixar os modelos.');
    try {
      const resposta = await fetch('/api/pulso/analisar?' + params, { method: 'POST', body: arquivo });
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.erro);
      abrirPacote(dados);
    } catch (erro) { informar(erro.message); }
    finally { ui['rodar-analise'].disabled = false; }
  });
  ui['abrir-pacote'].addEventListener('change', async evento => {
    const entrada = evento.target.files[0];
    evento.target.value = '';
    if (!entrada) return;
    try { abrirPacote(JSON.parse(await entrada.text())); }
    catch (erro) { informar(erro.message); }
  });
  ui['salvar-pacote'].addEventListener('click', () => baixarJSON(pacote, 'estudo.pulso.json'));
  ui['clave-estudo'].addEventListener('change', () => {
    if (['percussion', 'TAB', 'jianpu', 'none'].includes(ui['clave-estudo'].value)) ui['oitava-estudo'].value = '0';
    exibirPartitura();
  });
  ui['oitava-estudo'].addEventListener('change', exibirPartitura);
  ui['xml-estudo'].addEventListener('click', () => {
    const { notas, ...opcoes } = estadoPartitura();
    baixarPartitura(notas, opcoes);
  });
  ui['praticar-bateria-estudo'].addEventListener('click', async () => {
    if (!pacote || !aoPraticar) return;
    const atual = pacote;
    const treino = treinoDoPacote(atual, Math.floor(tempoAtual() * atual.bpm / 240));
    if (!treino?.trecho.golpes.length) {
      informar('Este trecho não tem golpes de bumbo, caixa ou chimbal detectados. Experimente outra posição na faixa.');
      return;
    }
    pararMix();
    ui['praticar-bateria-estudo'].disabled = true;
    informar('Preparando o acompanhamento sem a pista de bateria…');
    try {
      const arquivo = await acompanhamentoSemBateria(atual.pistas, treino.inicio, treino.duracao);
      if (pacote !== atual || ui.estudo.hidden) {
        if (pacote === atual) informar('Trecho pronto para preparar novamente.');
        return;
      }
      informar('Trecho pronto para praticar.');
      aoPraticar({ id: treino.idFaixa, titulo: atual.titulo, arquivo, descricao: 'Grade de bateria simplificada' }, treino.trecho);
    } catch (erro) {
      informar('Não foi possível preparar o acompanhamento: ' + erro.message);
    } finally {
      ui['praticar-bateria-estudo'].disabled = false;
    }
  });
  ui['tocar-mix'].addEventListener('click', tocarMix);
  ui['parar-mix'].addEventListener('click', pararMix);
  ui['voltar-mix'].addEventListener('click', () => {
    const executando = Boolean(tocando);
    pararMix();
    pausa = ui['posicao-mix'].value = 0;
    if (executando) tocarMix();
  });
  ui['posicao-mix'].addEventListener('change', evento => {
    const posicao = Number(evento.target.value);
    const executando = Boolean(tocando);
    pararMix();
    pausa = posicao;
    evento.target.value = pausa;
    marcarCompasso();
    if (executando) tocarMix();
  });
  ui['velocidade-mix'].addEventListener('change', () => {
    if (!tocando) return;
    pararMix();
    tocarMix();
  });
  window.addEventListener('pagehide', pararMix);
  function modoInativo() {
    ui['modo-analise'].textContent = 'Separe e transcreva no Pulso local do computador. Aqui, procure a música, abra o pacote gerado e pratique com as pistas.';
    const guia = document.createElement('a');
    guia.href = 'https://github.com/Seiabras/csd130-kits/tree/main/app#separar-e-transcrever-no-computador';
    guia.target = '_blank';
    guia.rel = 'noopener noreferrer';
    guia.textContent = ' Abrir instruções do motor local';
    ui['modo-analise'].append(guia);
    ui['rotulo-audio'].hidden = true;
    ui['rodar-analise'].hidden = true;
  }
  modoInativo();
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    fetch('/api/pulso/status').then(resposta => resposta.ok ? resposta.json() : null).then(dados => {
      if (!dados?.local) return;
      motorLocal = true;
      ui['modo-analise'].textContent = 'O áudio será processado neste computador. Marque o início e o tamanho do trecho. Deixe o BPM em branco para estimar o andamento.';
      ui['rotulo-audio'].hidden = ui['rodar-analise'].hidden = ui['parametros-analise'].hidden = false;
      ui['rodar-analise'].disabled = false;
    }).catch(() => {});
  }
  return { mostrar };
}
