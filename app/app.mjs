import { LICOES, PECAS, montarLicao, avaliar, interpretarMidi, compararCapturas } from './pulso.mjs';

import { CHAVE_PROGRESSO, baixarJSON, licaoTrecho, validarTrecho } from './biblioteca.mjs';
import { configurarCatalogo } from './catalogo.mjs';
import { desenharPartitura, notasDaLicao } from './partitura.mjs';
import { baixarPartitura, configurarEstudo } from './estudo.mjs';
import { configurarInicio, mostrarUnidade, unidadeDaTrilha } from './inicio.mjs';
import { animarPista } from './pista-horizontal.mjs';
import { ETAPAS, orientarTentativa, trechosDaLicao, voltaDaLicao } from './licoes-guiadas.mjs';

const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(elemento => [elemento.id, elemento]));
const instrucoes = {
  mic: 'Amplifique a bateria e aproxime o celular da caixa de som. Use fones para ouvir a faixa do app.',
  direto: 'Conecte a saída de áudio da bateria a uma interface reconhecida pelo aparelho.',
  midi: 'Conecte o módulo por USB. Toque cada peça para conferir a nota recebida.',
  teclado: 'Use F para bumbo, J para caixa e K para chimbal. J e K juntos simulam duas peças.',
  toque: 'Toque nos pads com um ou mais dedos. Toque dois juntos para praticar a coordenação.'
};
const notas = new Map([[36, 'bumbo'], [38, 'caixa'], [37, 'caixa'], [49, 'chimbal']]);
const pads = new Map();
const botoesEtapa = [...document.querySelectorAll('[data-etapa]')];
let etapa = 'ouvir', trechosPratica = [];
let geracaoSessao = 0;
let audio, barramento, ruido, escuta, fonte, fluxo, acessoMidi, portaMidi;
const chaveProgresso = CHAVE_PROGRESSO;
const buffers = new WeakMap();
let calibracao;
let progresso = {};
try {
  const salvo = JSON.parse(localStorage.getItem(chaveProgresso));
  if (salvo && typeof salvo === 'object' && !Array.isArray(salvo)) progresso = salvo;
} catch { /* armazenamento indisponível */ }
let selecionada = LICOES.find(licao => licao.id === progresso.licao) ?? LICOES[0];
let conexao = 0, audioConectado = false, testeGolpes = 0, sessao, ultimo, revisao;

for (const peca of [...PECAS].reverse()) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'pad';
  botao.style.setProperty('--cor', peca.cor);
  const nome = document.createTextNode(peca.label);
  botao.append(nome);
  const tecla = document.createElement('span');
  tecla.textContent = peca.tecla;
  botao.append(tecla);
  botao.addEventListener('pointerdown', evento => {
    if (ui.entrada.value !== 'toque') return;
    evento.preventDefault();
    toqueVirtual(peca.id);
  });
  botao.addEventListener('click', evento => {
    if (evento.detail === 0 && ui.entrada.value === 'toque') toqueVirtual(peca.id);
  });
  botao.nomePeca = nome;
  pads.set(peca.id, botao);
  ui.pads.append(botao);
  ui.mapear.add(new Option(peca.label, peca.id));
}

function guardarProgresso() {
  try { localStorage.setItem(chaveProgresso, JSON.stringify(progresso)); } catch { /* treino continua sem armazenamento */ }
}

function atualizarTrilha() {
  atualizarInicio(progresso);
}

function trocarLicao(licao) {
  if (calibracao) cancelarCalibracao('Calibração interrompida.');
  parar();
  selecionada = licao;
  progresso.licao = licao.id;
  guardarProgresso();
  atualizarTrilha();
  ui['titulo-licao'].textContent = licao.titulo;
  const voltar = document.querySelector('.voltar-licao');
  voltar.dataset.tela = licao.faixa ? 'musicas' : 'trilha';
  voltar.href = '#' + voltar.dataset.tela;
  voltar.textContent = licao.faixa ? 'Minhas músicas' : 'Trilha de bateria';
  ui['explicacao-licao'].textContent = licao.explicacao;
  ui.resultado.hidden = true;
  ui.fase.textContent = 'Pronto para começar';
  for (const [id, pad] of pads) pad.hidden = Boolean(licao.simples && id !== 'bumbo');
  pads.get('bumbo').nomePeca.textContent = licao.simples ? 'Pulso' : 'Bumbo';
  atualizarInstrucao();
  for (const opcao of ui.bpm.querySelectorAll('option[data-faixa]')) opcao.remove();
  if (licao.trecho) {
    for (const percentual of [60, 75, 90]) {
      const valor = Math.round(licao.trecho.bpm * percentual / 10) / 10;
      if (valor < 20) continue;
      const maisLento = new Option(valor.toFixed(1) + ' BPM · ' + percentual + '%', valor);
      maisLento.dataset.faixa = '';
      ui.bpm.append(maisLento);
    }
    const original = new Option(licao.trecho.bpm + ' BPM · faixa', licao.trecho.bpm, true, true);
    original.dataset.faixa = '';
    ui.bpm.append(original);
  }
  trechosPratica = trechosDaLicao(licao.trecho?.compassos ?? 4);
  ui['trecho-pratica'].replaceChildren(...trechosPratica.map((trecho, i) => new Option(trecho.nome, i)));
  escolherEtapa('ouvir');
}

function selecionarBpm(bpm) {
  if (![...ui.bpm.options].some(opcao => Number(opcao.value) === bpm)) {
    const opcao = new Option(bpm + ' BPM', bpm);
    opcao.dataset.faixa = '';
    ui.bpm.append(opcao);
  }
  ui.bpm.value = String(bpm);
}

function trechoDaEtapa() {
  const total = selecionada.trecho?.compassos ?? 4;
  if (etapa === 'ouvir') return { indice: 0, compassos: Math.min(2, total), voltas: 1 };
  if (etapa === 'praticar') return { ...trechosPratica[Number(ui['trecho-pratica'].value)], voltas: 2 };
  return null;
}

function prepararGrade() {
  const trecho = trechoDaEtapa();
  const bpm = Number(ui.bpm.value);
  const indice = trecho?.indice ?? 0;
  const compassos = trecho?.compassos ?? selecionada.trecho?.compassos ?? 4;
  const licao = selecionada.trecho ? licaoTrecho(selecionada.trecho, bpm, indice, compassos) :
    montarLicao(bpm, compassos, selecionada.id, indice);
  desenhar(licao, compassos, indice);
}

function escolherEtapa(nova, alvo = null) {
  if (sessao || !ETAPAS[nova]) return;
  etapa = nova;
  const info = ETAPAS[etapa];
  for (const botao of botoesEtapa) botao.setAttribute('aria-pressed', String(botao.dataset.etapa === etapa));
  ui['licao-titulo'].textContent = info.titulo;
  ui['licao-dica'].textContent = ({
    ouvir: 'Acompanhe a marcação. O Pulse toca o exemplo.',
    praticar: 'Você toca o trecho duas vezes. Cada volta começa com uma contagem.',
    tocar: 'Toque do início ao fim para registrar seu resultado.'
  })[etapa];
  ui['campo-trecho'].hidden = etapa !== 'praticar';
  ui['avancar-etapa'].hidden = !info.proxima;
  ui['avancar-etapa'].textContent = info.acao ?? '';
  ui.ouvir.hidden = etapa !== 'ouvir';
  ui.comecar.hidden = etapa === 'ouvir';
  ui.comecar.textContent = etapa === 'praticar' ? 'Começar prática' : 'Tocar junto';
  atualizarPads();
  if (alvo) {
    const indice = trechosPratica.findIndex(trecho => trecho.indice === alvo.indice && trecho.compassos === 1);
    if (indice >= 0) ui['trecho-pratica'].value = String(indice);
  }
  const original = selecionada.trecho?.bpm ?? 70;
  selecionarBpm(alvo?.bpm ?? (etapa === 'praticar' ?
    (selecionada.trecho ? Math.max(24, Math.round(original * 0.75)) : 55) : original));
  ui.resultado.hidden = true;
  ui.fase.textContent = etapa === 'praticar' ? 'Duas voltas com contagem' : 'Pronto para começar';
  prepararGrade();
}

function abrirEtapa(nova, alvo) {
  escolherEtapa(nova, alvo);
  const titulo = ui['licao-titulo'];
  titulo.tabIndex = -1;
  titulo.focus();
}

function atualizarPads() {
  ui.pads.hidden = etapa === 'ouvir' || !['toque', 'teclado'].includes(ui.entrada.value);
}

function atualizarInstrucao() {
  const modo = ui.entrada.value;
  ui['modo-licao'].textContent = ui.entrada.selectedOptions[0].textContent;
  atualizarPads();
  if (selecionada.simples && modo === 'mic') {
    ui.instrucao.textContent = 'Use fones para ouvir o clique e bata palmas perto do microfone, uma palma por marca.';
  } else if (selecionada.simples && modo === 'teclado') {
    ui.instrucao.textContent = 'Use a tecla F em cada marca. Solte a tecla entre os toques.';
  } else if (selecionada.simples && modo === 'toque') {
    ui.instrucao.textContent = 'Use o pad Pulso em cada marca da grade.';
  } else ui.instrucao.textContent = instrucoes[modo];
}

function status(mensagem) {
  ui.status.textContent = mensagem;
}

function captandoAudio() {
  return ['mic', 'direto'].includes(ui.entrada.value);
}

async function abrirAudio() {
  if (!audio) {
    audio = new AudioContext({ latencyHint: 'interactive' });
    barramento = audio.createGain();
    barramento.gain.value = 0.7;
    barramento.connect(audio.destination);
    ruido = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
    const dados = ruido.getChannelData(0);
    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
  }
  await audio.resume();
}

function horarioAudivel() {
  const relogio = audio.getOutputTimestamp?.();
  if (!relogio?.performanceTime) return audio.currentTime;
  return relogio.contextTime + (performance.now() - relogio.performanceTime) / 1000;
}

function soltarAudio() {
  cancelarCalibracao();
  ui.calibracao.hidden = true;
  conexao++;
  audioConectado = false;
  if (escuta) {
    escuta.port.onmessage = null;
    escuta.disconnect();
  }
  fonte?.disconnect();
  fluxo?.getTracks().forEach(trilha => trilha.stop());
  escuta = fonte = fluxo = null;
  ui.medidor.hidden = true;
  ui.desligar.hidden = true;
  ui.nivel.value = 0;
}

async function abrirCaptura(id) {
  soltarAudio();
  const pedido = conexao;
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('O microfone exige HTTPS ou localhost.');
  await abrirAudio();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: {
    deviceId: id ? { exact: id } : undefined,
    echoCancellation: false, noiseSuppression: false, autoGainControl: false
  } });
  if (pedido !== conexao) {
    stream.getTracks().forEach(trilha => trilha.stop());
    return;
  }
  fluxo = stream;
  try {
    await audio.audioWorklet.addModule('./escuta.js');
    if (pedido !== conexao) return;
    fonte = audio.createMediaStreamSource(stream);
    escuta = new AudioWorkletNode(audio, 'escuta', { numberOfOutputs: 0, channelCount: 1 });
    fonte.connect(escuta);
    escuta.port.onmessage = ({ data }) => {
      ui.nivel.value = Math.min(1, data.nivel * 3);
      if (calibracao) {
        if (calibracao.silencio) calibracao.ruido.push(data.nivel);
        else if (Number.isFinite(data.golpe)) calibracao.palmas.push(data.nivel);
        return;
      }
      if (Number.isFinite(data.golpe)) registrar('audio', data.golpe);
    };
    ajustarLimiar();
    audioConectado = true;
    ui.medidor.hidden = false;
    ui.calibracao.hidden = false;
    ui.desligar.hidden = false;
    const dispositivos = await navigator.mediaDevices.enumerateDevices();
    if (pedido !== conexao) return;
    ui.dispositivo.replaceChildren(...dispositivos.filter(item => item.kind === 'audioinput')
      .map((item, i) => new Option(item.label || 'Entrada ' + (i + 1), item.deviceId)));
    const ativo = stream.getAudioTracks()[0];
    ui.dispositivo.value = ativo.getSettings().deviceId || id || ui.dispositivo.options[0]?.value;
    ui.dispositivos.hidden = ui.dispositivo.options.length === 0;
    ativo.addEventListener('ended', () => {
      if (fluxo !== stream) return;
      soltarAudio();
      parar();
      status('A entrada de áudio foi desconectada.');
    });
    status('Áudio ativo · toque uma peça e observe o medidor.');
  } catch (erro) {
    if (pedido === conexao) soltarAudio();
    throw erro;
  }
}

function ajustarLimiar() {
  escuta?.port.postMessage({ limiar: Number(ui.limiar.max) + Number(ui.limiar.min) - Number(ui.limiar.value) });
}

function cancelarCalibracao(texto = '') {
  if (!calibracao) return;
  clearTimeout(calibracao.timer);
  calibracao = undefined;
  ajustarLimiar();
  ui.calibrar.disabled = false;
  controles(false);
  ui['calibracao-status'].textContent = texto;
}

function calibrar() {
  if (!audioConectado || calibracao || sessao) return;
  controles(true);
  ui.parar.disabled = true;
  ui.calibrar.disabled = true;
  calibracao = { silencio: true, ruido: [], palmas: [] };
  const atual = calibracao;
  ui['calibracao-status'].textContent = 'Fique em silêncio por dois segundos.';
  atual.timer = setTimeout(() => {
    atual.silencio = false;
    escuta?.port.postMessage({ limiar: 0.008 });
    ui['calibracao-status'].textContent = 'Bata quatro palmas espaçadas nos próximos cinco segundos.';
    atual.timer = setTimeout(() => {
      if (atual.palmas.length < 3) {
        cancelarCalibracao('Poucas palmas detectadas. Aproxime o celular e tente novamente.');
        return;
      }
      const ruido = atual.ruido.sort((a, b) => a - b)[Math.floor(atual.ruido.length * 0.9)] ?? 0;
      const palmas = atual.palmas.sort((a, b) => a - b);
      const palma = palmas[Math.floor(palmas.length / 2)];
      if (palma < ruido * 3) {
        cancelarCalibracao('O ruído e as palmas ficaram próximos. Tente em um lugar mais silencioso.');
        return;
      }
      const limiar = Math.min(0.15, Math.max(0.005, ruido * 2, palma * 0.3));
      ui.limiar.value = (0.155 - limiar).toFixed(3);
      cancelarCalibracao('Sensibilidade ajustada com ' + palmas.length + ' ataques. Toque junto para conferir o ritmo.');
    }, 5000);
  }, 2000);
}

function atualizarPortas() {
  const anterior = ui.dispositivo.value;
  const portas = [...acessoMidi.inputs.values()].filter(porta => porta.state === 'connected');
  portaMidi = portas.find(porta => porta.id === anterior) ?? portas[0];
  if (ui.entrada.value === 'midi') {
    ui.dispositivo.replaceChildren(...portas.map(porta => new Option(porta.name || 'Entrada MIDI', porta.id)));
    if (portaMidi) ui.dispositivo.value = portaMidi.id;
    ui.dispositivos.hidden = !portas.length;
  }
  status(portaMidi ? 'MIDI ativo · ' + (portaMidi.name || 'entrada USB') : 'Nenhuma entrada MIDI conectada.');
}

async function abrirMidi() {
  if (!navigator.requestMIDIAccess) throw new Error('Web MIDI indisponível neste navegador. Tente Chrome no computador.');
  await abrirAudio();
  acessoMidi ??= await navigator.requestMIDIAccess({ sysex: false });
  atualizarPortas();
  acessoMidi.onstatechange = () => {
    if (ui.entrada.value !== 'midi' && !ui.referencia.checked) return;
    atualizarPortas();
    ouvirMidi();
  };
  ouvirMidi();
}

function ouvirMidi() {
  for (const porta of acessoMidi.inputs.values()) porta.onmidimessage = null;
  if (!portaMidi) return;
  portaMidi.onmidimessage = evento => {
    const golpe = interpretarMidi(evento.data);
    if (!golpe) return;
    if (ui.entrada.value === 'midi' && ui.mapear.value && !sessao) {
      notas.set(golpe.nota, ui.mapear.value);
      ui.mapear.value = '';
    }
    const peca = notas.get(golpe.nota);
    const t = horarioAudivel() + (evento.timeStamp - performance.now()) / 1000;
    registrar('midi', t, peca, golpe);
  };
}

async function conectar() {
  ui.conectar.disabled = true;
  try {
    if (captandoAudio()) await abrirCaptura(ui.dispositivo.value);
    else if (ui.entrada.value === 'midi') await abrirMidi();
    else {
      await abrirAudio();
      status('Entrada pronta · experimente tocar um pad.');
    }
  } catch (erro) {
    status(erro.name === 'NotAllowedError' ? 'Permissão recusada pelo navegador. Libere a entrada e tente de novo.' : erro.message);
  } finally {
    ui.conectar.disabled = Boolean(sessao);
  }
}

function trocarEntrada() {
  parar();
  soltarAudio();
  ui.referencia.checked = false;
  portaMidi = null;
  if (acessoMidi) for (const porta of acessoMidi.inputs.values()) porta.onmidimessage = null;
  ui.dispositivos.hidden = true;
  ui.dispositivo.replaceChildren();
  ui.comparacao.hidden = !captandoAudio();
  ui.mapeamento.hidden = ui.entrada.value !== 'midi';
  atualizarInstrucao();
  ui.limiar.value = 0.13;
  testeGolpes = 0;
  ui.teste.textContent = 'Nenhum golpe recebido';
  status('');
}

function sinalizar(peca) {
  const pad = pads.get(peca);
  if (!pad) return;
  pad.classList.add('acionado');
  clearTimeout(pad.timer);
  pad.timer = setTimeout(() => pad.classList.remove('acionado'), 105);
}

function registrar(origem, hora, peca, dados = {}) {
  const modo = ui.entrada.value;
  const principal = captandoAudio() ? 'audio' : modo;
  const comparacao = origem === 'midi' && captandoAudio() && ui.referencia.checked;
  if (origem !== principal && !comparacao) return;
  sinalizar(peca);
  if (!comparacao || !sessao) {
    testeGolpes++;
    const nome = selecionada.simples && peca ? 'Pulso' : PECAS.find(item => item.id === peca)?.label;
    const detalhe = dados.nota !== undefined ? ' · MIDI ' + dados.nota + ' · força ' + dados.forca : '';
    ui.teste.textContent = testeGolpes + ' golpes · ' + (nome || (origem === 'midi' ? 'peça sem mapa' : 'ataque detectado')) + detalhe;
  }
  if (!sessao || sessao.exemplo) return;
  const compensacao = comparacao ? 0 : sessao.atraso / 1000;
  const { indice, tempo: t } = voltaDaLicao(hora - sessao.inicio - compensacao,
    sessao.licao.pulso, sessao.licao.duracao, sessao.voltas);
  if (t < -0.15 || t > sessao.licao.duracao + 0.15) return;
  const registro = sessao.registros[indice];
  registro[comparacao ? 'referencia' : 'golpes'].push({ t, peca, ...dados });
  if (!comparacao) {
    const resultado = avaliar(sessao.licao.alvos, registro.golpes, sessao);
    const golpe = registro.golpes.at(-1);
    const evento = resultado.eventos.find(item => item.desvio !== undefined &&
      Math.abs(item.t + item.desvio - golpe.t) < 0.000001 && (!sessao.porPeca || item.peca === golpe.peca));
    const retorno = ui['retorno-licao'];
    retorno.textContent = evento ? ({ 'no tempo': 'No tempo', adiantou: 'Adiantou', atrasou: 'Atrasou' })[evento.estado] : 'Toque extra';
    retorno.dataset.estado = evento?.estado ?? 'extra';
    if (evento && indice === sessao.voltaVisivel) {
      const celula = ui.grade.querySelector('[data-tempo="' + evento.tempo + '"]');
      const alvo = sessao.porPeca ? celula?.querySelector('[data-peca="' + evento.peca + '"]') : celula;
      if (alvo) alvo.dataset.golpe = evento.estado;
    }
  }
}

async function toqueVirtual(peca) {
  const entrada = ui.entrada.value;
  const instante = performance.now();
  try {
    await abrirAudio();
    if (ui.entrada.value !== entrada) return;
    registrar(entrada, horarioAudivel() + (instante - performance.now()) / 1000, peca);
    bateria(peca, audio.currentTime, barramento, 0.65);
  } catch (erro) {
    status(erro.message);
  }
}

function sintetizar({ t, freq, fim, duracao, volume, tipo = 'sine', destino, barulho = false, filtro }) {
  const voz = barulho ? audio.createBufferSource() : audio.createOscillator();
  if (barulho) voz.buffer = ruido;
  else {
    voz.type = tipo;
    voz.frequency.setValueAtTime(freq, t);
    if (fim) voz.frequency.exponentialRampToValueAtTime(fim, t + duracao * 0.8);
  }
  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(0.001, t);
  envelope.gain.exponentialRampToValueAtTime(volume, t + 0.005);
  envelope.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
  if (filtro) {
    const passa = audio.createBiquadFilter();
    passa.type = 'highpass';
    passa.frequency.value = filtro;
    voz.connect(passa).connect(envelope);
  } else voz.connect(envelope);
  envelope.connect(destino);
  voz.start(t);
  voz.stop(t + duracao);
}

function bateria(peca, t, destino, ganho = 1) {
  if (peca === 'bumbo') sintetizar({ t, freq: 155, fim: 43, duracao: 0.18, volume: 0.42 * ganho, destino });
  if (peca === 'caixa') sintetizar({ t, duracao: 0.12, volume: 0.29 * ganho, barulho: true, filtro: 900, destino });
  if (peca === 'chimbal') sintetizar({ t, duracao: 0.06, volume: 0.10 * ganho, barulho: true, filtro: 6200, destino });
}

function faixa(t, tempo, pulso, destino) {
  const riff = [110, 110, 130.81, 98, 110, 146.83, 130.81, 98];
  const freq = riff[tempo % riff.length];
  sintetizar({ t, freq, duracao: pulso * 0.78, volume: 0.12, tipo: 'triangle', destino });
  sintetizar({ t: t + pulso * 0.5, freq: freq * 2, duracao: pulso * 0.32, volume: 0.055, tipo: 'triangle', destino });
}

function desenhar(licao, compassos = 4, primeiro = 0) {
  const mostradas = selecionada.simples ? PECAS.filter(item => item.id === 'bumbo') : PECAS;
  const nomesSimples = { caixa: 'Caixa', bumbo: 'Bumbo', chimbal: 'Chimbal' };
  ui['pista-horizontal'].style.setProperty('--faixas', mostradas.length);
  ui['pista-faixas'].replaceChildren();
  const rotulo = document.createElement('strong');
  rotulo.textContent = 'Peças';
  ui['pista-faixas'].append(rotulo);
  for (const item of mostradas) {
    const faixa = document.createElement('span');
    faixa.style.setProperty('--cor', selecionada.simples ? 'var(--gelo)' : item.cor);
    faixa.textContent = selecionada.simples ? nomesSimples[selecionada.id] ?? 'Pulso' : item.label;
    ui['pista-faixas'].append(faixa);
  }
  ui.grade.replaceChildren();
  ui['janela-grade'].scrollLeft = 0;
  ui['cursor-pista'].hidden = true;
  for (let compasso = 0; compasso < compassos; compasso++) {
    const bloco = document.createElement('section');
    bloco.className = 'compasso';
    const titulo = document.createElement('p');
    titulo.textContent = 'Compasso ' + (primeiro + compasso + 1);
    const tempos = document.createElement('div');
    tempos.className = 'tempos';
    for (let tempo = 0; tempo < 4; tempo++) {
      const celula = document.createElement('div');
      celula.className = 'tempo';
      celula.dataset.tempo = String(compasso * 4 + tempo);
      const numero = document.createElement('strong');
      numero.textContent = String(tempo + 1);
      celula.append(numero);
      const marcadas = licao.alvos.filter(alvo => alvo.tempo === compasso * 4 + tempo).map(alvo => alvo.peca);
      const nomes = !marcadas.length ? 'pausa' : selecionada.simples ? 'toque' :
        PECAS.filter(item => marcadas.includes(item.id)).map(item => item.label.toLowerCase()).join(' e ');
      celula.setAttribute('aria-label', 'Tempo ' + (tempo + 1) + ': ' + nomes);
      for (const item of mostradas) {
        const nota = document.createElement('span');
        nota.className = 'nota';
        nota.dataset.peca = item.id;
        nota.dataset.forma = selecionada.simples && nomesSimples[selecionada.id] ? selecionada.id : item.id;
        nota.setAttribute('aria-hidden', 'true');
        nota.style.setProperty('--cor', selecionada.simples ? 'var(--menta)' : item.cor);
        if (marcadas.includes(item.id)) {
          nota.dataset.presente = '';
          nota.append(document.createElement('i'));
        } else if (selecionada.simples) nota.textContent = '·';
        if (selecionada.simples) nota.dataset[marcadas.length ? 'pulso' : 'pausa'] = '';
        celula.append(nota);
      }
      tempos.append(celula);
    }
    bloco.append(titulo, tempos);
    ui.grade.append(bloco);
  }
  const partitura = { clave: 'percussion', titulo: selecionada.titulo, compassos, bpm: 60 / licao.pulso };
  const notas = notasDaLicao(licao);
  desenharPartitura(ui['partitura-licao'], notas, partitura);
  ui['xml-licao'].onclick = () => baixarPartitura(notas, partitura);
  ui.andamento.textContent = '4/4 · ' + (compassos === 1 ? '1 compasso' : compassos + ' compassos');
}

function controles(rodando) {
  for (const controle of [ui.entrada, ui.bpm, ui.dispositivo, ui.mapear, ui.referencia, ui.conectar,
    ui.ouvir, ui.comecar, ui.repetir, ui.atraso, ui.clique, ui.base, ui.desligar]) controle.disabled = rodando;
  for (const botao of botoesEtapa) botao.disabled = rodando;
  ui['trecho-pratica'].disabled = rodando;
  ui['avancar-etapa'].disabled = rodando;
  ui.parar.hidden = !rodando;
  ui.parar.disabled = !rodando;
  ui.calibrar.disabled = rodando;
}

async function iniciar(exemplo, trecho = trechoDaEtapa()) {
  if (sessao || ui.comecar.disabled) return;
  if (!exemplo && selecionada.trecho && !selecionada.trecho.golpes.length) {
    status('Marque pelo menos um golpe na grade do trecho antes de jogar.');
    return;
  }
  if (!exemplo && ((captandoAudio() && !audioConectado) || (ui.entrada.value === 'midi' && !portaMidi))) {
    status('Teste e conecte a entrada antes de tocar.');
    ui['config-licao'].open = true;
    ui.conectar.focus();
    return;
  }
  controles(true);
  const geracao = ++geracaoSessao;
  try {
    await abrirAudio();
    const bpm = trecho?.bpm ?? Number(ui.bpm.value);
    const compasso = trecho?.indice ?? 0;
    const parte = selecionada.trecho;
    const compassos = trecho?.compassos ?? parte?.compassos ?? 4;
    const licao = parte ? licaoTrecho(parte, bpm, compasso, compassos) : montarLicao(bpm, compassos, selecionada.id, compasso);
    let buffer;
    if (parte && selecionada.faixa.arquivo && ui.base.checked) {
      const arquivo = selecionada.faixa.arquivo;
      buffer = buffers.get(arquivo);
      if (!buffer) {
        buffer = await audio.decodeAudioData(await arquivo.arrayBuffer()).catch(() => {
          throw new Error('Não foi possível ler o arquivo de áudio. Tente outro MP3 ou WAV.');
        });
        buffers.set(arquivo, buffer);
      }
      validarTrecho(parte, buffer.duration);
    }
    if (geracao !== geracaoSessao) return;
    const saida = audio.createGain();
    saida.connect(barramento);
    const contagem = audio.currentTime + 0.2;
    const inicio = contagem + licao.pulso * 4;
    const voltas = trecho?.voltas ?? 1;
    const registros = Array.from({ length: voltas }, () => ({ golpes: [], referencia: [] }));
    const atual = { bpm, compasso, compassos, licao, saida, inicio, exemplo, voltas, registros,
      completa: !trecho, modo: ui.entrada.value, idLicao: selecionada.id,
      porPeca: !selecionada.simples && !captandoAudio(), atraso: Number(ui.atraso.value) || 0,
      comparar: captandoAudio() && ui.referencia.checked };
    sessao = atual;
    document.body.dataset.executando = '';
    ui['licao-titulo'].textContent = selecionada.titulo;
    ui.treino.scrollIntoView({ block: 'start', behavior: 'instant' });
    ui.parar.focus({ preventScroll: true });
    ui.resultado.hidden = true;
    desenhar(licao, compassos, compasso);
    const ciclo = licao.pulso * 4 + licao.duracao;
    for (let volta = 0; volta < voltas; volta++) {
      const inicioVolta = inicio + ciclo * volta;
      if (buffer) {
        const fonteFaixa = audio.createBufferSource();
        fonteFaixa.buffer = buffer;
        fonteFaixa.playbackRate.value = bpm / parte.bpm;
        fonteFaixa.connect(saida);
        fonteFaixa.start(inicioVolta, parte.inicio + compasso * 240 / parte.bpm, compassos * 240 / parte.bpm);
      }
      for (let tempo = -4; tempo < compassos * 4; tempo++) {
        const t = inicioVolta + tempo * licao.pulso;
        const silenciar = ['constante', 'desafio-pulso'].includes(selecionada.id) && !exemplo && tempo + compasso * 4 >= 8;
        if (tempo < 0 || (ui.clique.checked && !silenciar)) {
          sintetizar({ t, freq: tempo % 4 === 0 ? 1400 : 900, duracao: 0.045, volume: 0.18, destino: saida });
        }
        if (tempo < 0) continue;
        if (ui.base.checked && !buffer && !silenciar) faixa(t, tempo + compasso * 4, licao.pulso, saida);
        if (exemplo) {
          for (const alvo of licao.alvos) if (alvo.tempo === tempo) bateria(alvo.peca, t, saida, 0.7);
        }
      }
    }
    const celulas = [...ui.grade.querySelectorAll('.tempo')];
    const moverCursor = animarPista(ui['janela-grade'], ui['cursor-pista'], celulas);
    let pulsoAnterior, voltaAnterior;
    function atualizar() {
      if (sessao !== atual) return;
      const agora = horarioAudivel() - inicio;
      if (agora >= (voltas - 1) * ciclo + licao.duracao + 0.18 + Math.max(0, atual.atraso / 1000)) {
        finalizar({ ...atual, ...registros.at(-1) });
        return;
      }
      const volta = voltaDaLicao(agora, licao.pulso, licao.duracao, voltas);
      const fasePulso = volta.tempo / licao.pulso;
      const pulso = Math.floor(fasePulso);
      moverCursor(fasePulso);
      if (volta.indice !== voltaAnterior) {
        for (const alvo of ui.grade.querySelectorAll('[data-golpe]')) delete alvo.dataset.golpe;
        atual.voltaVisivel = volta.indice;
      }
      if (pulso !== pulsoAnterior || volta.indice !== voltaAnterior) {
        if (pulso < 0) ui['retorno-licao'].textContent = '';
        celulas[pulsoAnterior]?.classList.remove('atual');
        celulas[pulso]?.classList.add('atual');
        if (pulso >= -4 && pulso < 0) {
          ui.fase.textContent = (voltas > 1 ? 'Volta ' + (volta.indice + 1) + ' de ' + voltas + ' · ' : '') + 'Entrada ' + (pulso + 5);
        } else if (pulso === 0) ui.fase.textContent = exemplo ? 'Demonstração' :
          (voltas > 1 ? 'Volta ' + (volta.indice + 1) + ' de ' + voltas + ' · Sua vez' : 'Sua vez');
        pulsoAnterior = pulso;
        voltaAnterior = volta.indice;
      }
      requestAnimationFrame(atualizar);
    }
    ui.fase.textContent = 'Preparando contagem';
    requestAnimationFrame(atualizar);
  } catch (erro) {
    if (geracao !== geracaoSessao) return;
    parar();
    status(erro.message);
  }
}

function parar() {
  delete document.body.dataset.executando;
  ui['licao-titulo'].textContent = ETAPAS[etapa].titulo;
  ui['retorno-licao'].textContent = '';
  geracaoSessao++;
  ui['cursor-pista'].hidden = true;
  ui['janela-grade'].scrollLeft = 0;
  sessao?.saida.disconnect();
  sessao = null;
  controles(false);
  ui.grade.querySelector('.atual')?.classList.remove('atual');
  ui.fase.textContent = 'Pronto para começar';
}

function finalizar(atual) {
  parar();
  ui.fase.textContent = atual.exemplo ? 'Demonstração concluída' : atual.voltas > 1 ? 'Prática concluída' : 'Tentativa concluída';
  if (atual.exemplo) return;
  const resultado = avaliar(atual.licao.alvos, atual.golpes, atual);
  const acertos = resultado.eventos.filter(evento => evento.estado === 'no tempo').length;
  if (atual.completa) {
    const total = resultado.eventos.length + resultado.extras.length;
    const taxa = total ? Math.round(100 * acertos / total) : 0;
    const anterior = progresso[atual.idLicao];
    progresso[atual.idLicao] = { melhor: Math.max(taxa, anterior?.melhor ?? 0), tentativas: (anterior?.tentativas ?? 0) + 1 };
    guardarProgresso();
    atualizarTrilha();
  }
  ultimo = { ...atual, resultado, comparacao: atual.comparar ? compararCapturas(atual.golpes, atual.referencia) : null };
  ui.resumo.textContent = (atual.voltas > 1 ? 'Última volta · ' : '') + acertos + ' de ' + resultado.eventos.length + ' ' +
    (atual.porPeca ? 'golpes' : 'tempos') + ' no tempo · ' + resultado.extras.length + ' extras';
  ui.placar.replaceChildren();
  let pior = -1;
  for (let compasso = 0; compasso < atual.compassos; compasso++) {
    const erros = resultado.eventos.filter(evento => Math.floor(evento.tempo / 4) === compasso && evento.estado !== 'no tempo');
    const pulso = atual.licao.pulso;
    const toquesExtras = resultado.extras.filter(golpe =>
      Math.min(atual.compassos - 1, Math.floor(Math.max(0, golpe.t) / (pulso * 4))) === compasso
    );
    const totalErros = erros.length + toquesExtras.length;
    if (totalErros > pior) {
      pior = totalErros;
      revisao = { indice: atual.compasso + compasso, bpm: Math.max(30, atual.bpm - 10) };
    }
    const bloco = document.createElement('section');
    const titulo = document.createElement('h3');
    titulo.textContent = 'Compasso ' + (atual.compasso + compasso + 1);
    const linha = document.createElement('ul');
    if (!totalErros) {
      const item = document.createElement('li');
      item.textContent = 'Todos os alvos no tempo';
      linha.append(item);
    }
    for (const evento of erros) {
      const item = document.createElement('li');
      const peca = atual.porPeca ? ' · ' + PECAS.find(item => item.id === evento.peca).label : '';
      const desvio = evento.desvio === undefined ? '' : ' (' + Math.abs(Math.round(evento.desvio * 1000)) + ' ms)';
      item.textContent = 'Tempo ' + (evento.tempo % 4 + 1) + peca + ' · ' + evento.estado + desvio;
      linha.append(item);
    }
    for (const golpe of toquesExtras) {
      const item = document.createElement('li');
      const tempo = Math.floor(Math.max(0, golpe.t) / atual.licao.pulso) % 4 + 1;
      item.textContent = 'Tempo ' + tempo + ' · toque extra';
      linha.append(item);
    }
    const regua = document.createElement('div');
    regua.className = 'regua-resultado';
    regua.setAttribute('aria-label', 'Linha do tempo de alvos e toques');
    const inicio = compasso * 4 * pulso;
    const fim = inicio + 4 * pulso;
    function ponto(t, classe) {
      const marca = document.createElement('i');
      marca.className = classe;
      marca.style.left = Math.max(1, Math.min(99, (t - inicio) * 100 / (fim - inicio))) + '%';
      regua.append(marca);
    }
    for (const alvo of resultado.eventos.filter(evento => Math.floor(evento.tempo / 4) === compasso)) ponto(alvo.t, 'alvo');
    for (const golpe of atual.golpes.filter(evento =>
      Math.min(atual.compassos - 1, Math.floor(Math.max(0, evento.t) / (pulso * 4))) === compasso)) ponto(golpe.t, 'toque');
    const repetirCompasso = document.createElement('button');
    repetirCompasso.type = 'button';
    repetirCompasso.className = 'botao-contorno';
    repetirCompasso.textContent = 'Repetir este compasso';
    repetirCompasso.addEventListener('click', () => abrirEtapa('praticar', {
      indice: atual.compasso + compasso, bpm: Math.max(30, atual.bpm - 10)
    }));
    bloco.append(titulo, regua, linha, repetirCompasso);
    ui.placar.append(bloco);
  }
  const c = ultimo.comparacao;
  ui.comparado.textContent = c ? 'Referência MIDI · ' + c.pareados + ' de ' + c.esperados +
    ' ataques pareados, ' + c.dentroDe60Ms + ' dentro de ±60 ms e ' + c.extras + ' extras na escuta.' : '';
  const houveErros = acertos !== resultado.eventos.length || resultado.extras.length > 0;
  ui.repetir.textContent = houveErros ? 'Treinar esse compasso' : 'Repetir compasso ' + (revisao.indice + 1);
  const nomeDaPeca = id => atual.porPeca ? PECAS.find(item => item.id === id)?.label ?? '' : '';
  ui['conselho-licao'].textContent = orientarTentativa(
    resultado, revisao.indice - atual.compasso, atual.licao.pulso, nomeDaPeca, revisao.bpm, atual.compasso
  );
  ui['detalhes-resultado'].open = false;
  const indice = LICOES.findIndex(licao => licao.id === atual.idLicao);
  const proxima = indice >= 0 ? LICOES[indice + 1] : undefined;
  const proseguir = ui['proseguir-licao'];
  proseguir.hidden = atual.completa && !proxima;
  proseguir.textContent = atual.completa ? 'Próxima lição' : 'Tocar com a faixa';
  proseguir.onclick = () => {
    if (atual.completa && proxima) {
      trocarLicao(proxima);
      ui['titulo-licao'].focus();
    } else abrirEtapa('tocar');
  };
  ui.resultado.hidden = false;
  ui['resultado-titulo'].tabIndex = -1;
  ui['resultado-titulo'].focus();
}

function exportar() {
  if (!ultimo) return;
  const { modo, idLicao, bpm, compasso, compassos, atraso, golpes, referencia, comparacao, resultado, porPeca } = ultimo;
  const diagnostico = { versao: 1, data: new Date().toISOString(), modo, idLicao, bpm, compasso: compasso + 1,
    compassos, atrasoMs: atraso, porPeca, golpes, referencia, comparacao, resultado };
  baixarJSON(diagnostico, 'pulso-diagnostico.json');
}

function praticarFaixa(faixa, trecho, acao = 'demonstrar') {
  trocarLicao({ id: 'faixa:' + faixa.id + ':' + trecho.id, titulo: trecho.nome, faixa, trecho,
    explicacao: [faixa.titulo, faixa.artista, faixa.descricao || (faixa.arquivo ? '' : 'Treino com base sintetizada')].filter(Boolean).join(' · ') });
  navegar('treino');
  if (acao === 'ouvir') iniciar(true);
  if (acao === 'praticar') abrirEtapa('praticar');
}

const catalogo = configurarCatalogo(ui, {
  parar,
  obterProgresso: () => progresso,
  unirProgresso: registros => {
    for (const [id, registro] of Object.entries(registros)) {
      const local = progresso[id];
      progresso[id] = { melhor: Math.max(registro.melhor, local?.melhor ?? 0),
        tentativas: Math.max(registro.tentativas, local?.tentativas ?? 0) };
    }
    guardarProgresso();
    atualizarTrilha();
  },
  praticar: (faixa, trecho, ouvir) => praticarFaixa(faixa, trecho, ouvir ? 'ouvir' : 'demonstrar')
});
const estudo = configurarEstudo(ui, {
  aoAbrir: parar,
  aoPraticar: (faixa, trecho) => {
    ui.base.checked = true;
    praticarFaixa(faixa, trecho, 'praticar');
  }
});
const atualizarInicio = configurarInicio(ui, LICOES, licao => {
  trocarLicao(licao);
  navegar('treino');
});

const telas = new Set(['inicio', 'trilha', 'trilha-pulso', 'trilha-pecas', 'trilha-batida', 'treino', 'musicas', 'partituras']);
let telaAtual;

function navegar(destino, registrar = true) {
  const tela = telas.has(destino) ? destino : 'inicio';
  const aba = tela.startsWith('trilha') || tela === 'treino' ? 'trilha' : tela;
  const anterior = telaAtual;
  telaAtual = tela;
  if (anterior === 'treino' && tela !== 'treino') {
    if (document.fullscreenElement === ui.treino) document.exitFullscreen().catch(() => {});
    parar();
    soltarAudio();
    status('');
  }
  ui.inicio.hidden = tela !== 'inicio';
  ui.caminho.hidden = !tela.startsWith('trilha');
  ui.treino.hidden = tela !== 'treino';
  if (anterior !== 'musicas' || tela !== 'musicas') catalogo.mostrar(tela === 'musicas');
  if (anterior !== 'partituras' || tela !== 'partituras') estudo.mostrar(tela === 'partituras');
  for (const link of document.querySelectorAll('.nav-pulse [data-tela]')) {
    if (link.dataset.tela === aba) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (registrar && location.hash !== '#' + tela) history.pushState(null, '', '#' + tela);
  if (tela.startsWith('trilha')) {
    mostrarUnidade(ui, unidadeDaTrilha(tela));
    const selecionada = ui['caminho-escolhas'].querySelector('[aria-current]');
    const faixa = ui['caminho-escolhas'];
    if (selecionada) faixa.scrollLeft = selecionada.offsetLeft - faixa.offsetLeft;
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (registrar) {
    const titulo = { inicio: 'inicio-titulo', trilha: 'caminho-titulo', treino: 'titulo-licao',
      musicas: 'biblioteca-titulo', partituras: 'estudo-titulo' }[tela] || 'caminho-titulo';
    ui[titulo].tabIndex = -1;
    ui[titulo].focus({ preventScroll: true });
  }
}

document.addEventListener('click', evento => {
  const link = evento.target.closest('a[data-tela]');
  if (!link || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey || evento.button !== 0) return;
  evento.preventDefault();
  navegar(link.dataset.tela);
});
window.addEventListener('popstate', () => navegar(location.hash.slice(1), false));
ui.calibrar.addEventListener('click', calibrar);
ui.entrada.addEventListener('change', trocarEntrada);
ui.conectar.addEventListener('click', conectar);
ui.desligar.addEventListener('click', () => {
  soltarAudio();
  status('Captação de áudio encerrada.');
});
ui.dispositivo.addEventListener('change', () => {
  if (captandoAudio()) conectar();
  else {
    portaMidi = acessoMidi.inputs.get(ui.dispositivo.value);
    ouvirMidi();
  }
});
ui.limiar.addEventListener('input', ajustarLimiar);
ui.referencia.addEventListener('change', async () => {
  if (!ui.referencia.checked) return;
  try {
    await abrirMidi();
    if (!portaMidi) status('Conecte o módulo USB MIDI para comparar as entradas.');
  } catch (erro) {
    ui.referencia.checked = false;
    status(erro.message);
  }
});
for (const botao of botoesEtapa) botao.addEventListener('click', () => escolherEtapa(botao.dataset.etapa));
ui['avancar-etapa'].addEventListener('click', () => abrirEtapa(ETAPAS[etapa].proxima));
ui['trecho-pratica'].addEventListener('change', prepararGrade);
ui.bpm.addEventListener('change', prepararGrade);
ui.comecar.addEventListener('click', () => iniciar(false));
ui.ouvir.addEventListener('click', () => iniciar(true));
ui.parar.addEventListener('click', () => {
  parar();
  (etapa === 'ouvir' ? ui.ouvir : ui.comecar).focus();
});
ui['tela-cheia'].hidden = !document.fullscreenEnabled || !ui.treino.requestFullscreen;
ui['tela-cheia'].addEventListener('click', async () => {
  try {
    if (document.fullscreenElement === ui.treino) await document.exitFullscreen();
    else await ui.treino.requestFullscreen();
  } catch {
    status('A tela cheia não está disponível nesta janela.');
  }
});
document.addEventListener('fullscreenchange', () => {
  ui['tela-cheia'].textContent = document.fullscreenElement === ui.treino ? 'Sair da tela cheia' : 'Tela cheia';
});
ui.repetir.addEventListener('click', () => abrirEtapa('praticar', revisao));
ui.exportar.addEventListener('click', exportar);
document.addEventListener('keydown', evento => {
  if (ui.treino.hidden || etapa === 'ouvir' || evento.repeat || ui.entrada.value !== 'teclado' || evento.target.closest('input, select, textarea, [contenteditable]')) return;
  const peca = PECAS.find(item => item.tecla.toLowerCase() === evento.key.toLowerCase());
  if (peca && (!selecionada.simples || peca.id === 'bumbo')) toqueVirtual(peca.id);
});
window.addEventListener('pagehide', () => { parar(); soltarAudio(); });

trocarLicao(selecionada);
trocarEntrada();
navegar(location.hash.slice(1), false);
