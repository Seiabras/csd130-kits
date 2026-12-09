import { PECAS, montarLicao, avaliar, interpretarMidi, compararCapturas } from './pulso.mjs';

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
let audio, barramento, ruido, escuta, fonte, fluxo, acessoMidi, portaMidi;
let conexao = 0, audioConectado = false, testeGolpes = 0, sessao, ultimo, revisao;

for (const peca of [...PECAS].reverse()) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'pad';
  botao.style.setProperty('--cor', peca.cor);
  botao.textContent = peca.label;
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
  pads.set(peca.id, botao);
  ui.pads.append(botao);
  ui.mapear.add(new Option(peca.label, peca.id));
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
      if (Number.isFinite(data.golpe)) registrar('audio', data.golpe);
    };
    ajustarLimiar();
    audioConectado = true;
    ui.medidor.hidden = false;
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
  ui.instrucao.textContent = instrucoes[ui.entrada.value];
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
    const nome = PECAS.find(item => item.id === peca)?.label;
    const detalhe = dados.nota !== undefined ? ' · MIDI ' + dados.nota + ' · força ' + dados.forca : '';
    ui.teste.textContent = testeGolpes + ' golpes · ' + (nome || (origem === 'midi' ? 'peça sem mapa' : 'ataque detectado')) + detalhe;
  }
  if (!sessao || sessao.exemplo) return;
  const compensacao = comparacao ? 0 : sessao.atraso / 1000;
  const t = hora - sessao.inicio - compensacao;
  if (t < -0.15 || t > sessao.licao.duracao + 0.15) return;
  const lista = comparacao ? sessao.referencia : sessao.golpes;
  lista.push({ t, peca, ...dados });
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

function desenhar(compassos = 4, primeiro = 0) {
  ui.grade.replaceChildren();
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
      celula.append(String(tempo + 1));
      const peca = tempo % 2 === 0 ? 'bumbo' : 'caixa';
      celula.setAttribute('aria-label', 'Tempo ' + (tempo + 1) + ': chimbal e ' + peca);
      for (const item of PECAS) {
        const nota = document.createElement('span');
        nota.className = 'nota';
        nota.style.setProperty('--cor', item.cor);
        if (item.id === 'chimbal' || item.id === peca) nota.dataset.presente = '';
        celula.append(nota);
      }
      tempos.append(celula);
    }
    bloco.append(titulo, tempos);
    ui.grade.append(bloco);
  }
  ui.andamento.textContent = '4/4 · ' + (compassos === 1 ? '1 compasso' : compassos + ' compassos');
}

function controles(rodando) {
  for (const controle of [ui.entrada, ui.bpm, ui.dispositivo, ui.mapear, ui.referencia, ui.conectar,
    ui.ouvir, ui.comecar, ui.repetir, ui.atraso, ui.clique, ui.base, ui.desligar]) controle.disabled = rodando;
  ui.parar.disabled = !rodando;
}

async function iniciar(exemplo, trecho = null) {
  if (sessao || ui.comecar.disabled) return;
  if (!exemplo && ((captandoAudio() && !audioConectado) || (ui.entrada.value === 'midi' && !portaMidi))) {
    status('Teste e conecte a entrada antes de tocar.');
    ui.conectar.focus();
    return;
  }
  controles(true);
  try {
    await abrirAudio();
    const bpm = trecho?.bpm ?? Number(ui.bpm.value);
    const compasso = trecho?.indice ?? 0;
    const compassos = trecho ? 1 : 4;
    const licao = montarLicao(bpm, compassos);
    const saida = audio.createGain();
    saida.connect(barramento);
    const contagem = audio.currentTime + 0.2;
    const inicio = contagem + licao.pulso * 4;
    const atual = { bpm, compasso, compassos, licao, saida, inicio, exemplo, golpes: [], referencia: [],
      modo: ui.entrada.value, porPeca: !captandoAudio(), atraso: Number(ui.atraso.value) || 0,
      comparar: captandoAudio() && ui.referencia.checked };
    sessao = atual;
    ui.resultado.hidden = true;
    desenhar(compassos, compasso);
    for (let tempo = -4; tempo < compassos * 4; tempo++) {
      const t = inicio + tempo * licao.pulso;
      if (tempo < 0 || ui.clique.checked) {
        sintetizar({ t, freq: tempo % 4 === 0 ? 1400 : 900, duracao: 0.045, volume: 0.18, destino: saida });
      }
      if (tempo < 0) continue;
      if (ui.base.checked) faixa(t, tempo + compasso * 4, licao.pulso, saida);
      if (exemplo) {
        bateria('chimbal', t, saida, 0.7);
        bateria(tempo % 2 ? 'caixa' : 'bumbo', t, saida, 0.7);
      }
    }
    const celulas = [...ui.grade.querySelectorAll('.tempo')];
    let anterior;
    function atualizar() {
      if (sessao !== atual) return;
      const agora = horarioAudivel() - inicio;
      if (agora >= licao.duracao + 0.18 + Math.max(0, atual.atraso / 1000)) {
        finalizar(atual);
        return;
      }
      const tempo = Math.floor(agora / licao.pulso);
      if (tempo !== anterior) {
        celulas[anterior]?.classList.remove('atual');
        celulas[tempo]?.classList.add('atual');
        if (tempo >= -4 && tempo < 0) ui.fase.textContent = 'Entrada · ' + (tempo + 5);
        else if (tempo === 0) ui.fase.textContent = exemplo ? 'Demonstração' : 'Sua vez';
        anterior = tempo;
      }
      requestAnimationFrame(atualizar);
    }
    ui.fase.textContent = 'Preparando contagem';
    requestAnimationFrame(atualizar);
  } catch (erro) {
    parar();
    status(erro.message);
  }
}

function parar() {
  sessao?.saida.disconnect();
  sessao = null;
  controles(false);
  ui.grade.querySelector('.atual')?.classList.remove('atual');
  ui.fase.textContent = 'Pronto para começar';
}

function finalizar(atual) {
  parar();
  ui.fase.textContent = atual.exemplo ? 'Demonstração concluída' : 'Tentativa concluída';
  if (atual.exemplo) return;
  const resultado = avaliar(atual.licao.alvos, atual.golpes, atual);
  const acertos = resultado.eventos.filter(evento => evento.estado === 'no tempo').length;
  ultimo = { ...atual, resultado, comparacao: atual.comparar ? compararCapturas(atual.golpes, atual.referencia) : null };
  ui.resumo.textContent = acertos + ' de ' + resultado.eventos.length + ' ' +
    (atual.porPeca ? 'golpes' : 'tempos') + ' no tempo · ' + resultado.extras.length + ' extras';
  ui.placar.replaceChildren();
  let pior = -1;
  for (let compasso = 0; compasso < atual.compassos; compasso++) {
    const erros = resultado.eventos.filter(evento => Math.floor(evento.tempo / 4) === compasso && evento.estado !== 'no tempo');
    if (erros.length > pior) {
      pior = erros.length;
      revisao = { indice: atual.compasso + compasso, bpm: Math.max(40, atual.bpm - 10) };
    }
    const bloco = document.createElement('section');
    const titulo = document.createElement('h3');
    titulo.textContent = 'Compasso ' + (atual.compasso + compasso + 1);
    const linha = document.createElement('ul');
    if (!erros.length) {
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
    bloco.append(titulo, linha);
    ui.placar.append(bloco);
  }
  const c = ultimo.comparacao;
  ui.comparado.textContent = c ? 'Referência MIDI · ' + c.pareados + ' de ' + c.esperados +
    ' ataques pareados, ' + c.dentroDe60Ms + ' dentro de ±60 ms e ' + c.extras + ' extras na escuta.' : '';
  ui.repetir.textContent = 'Repetir compasso ' + (revisao.indice + 1) + ' a ' + revisao.bpm + ' BPM';
  ui.resultado.hidden = false;
  ui['resultado-titulo'].tabIndex = -1;
  ui['resultado-titulo'].focus();
}

function exportar() {
  if (!ultimo) return;
  const { modo, bpm, compasso, compassos, atraso, golpes, referencia, comparacao, resultado, porPeca } = ultimo;
  const diagnostico = { versao: 1, data: new Date().toISOString(), modo, bpm, compasso: compasso + 1,
    compassos, atrasoMs: atraso, porPeca, golpes, referencia, comparacao, resultado };
  const url = URL.createObjectURL(new Blob([JSON.stringify(diagnostico, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'pulso-diagnostico.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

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
ui.comecar.addEventListener('click', () => iniciar(false));
ui.ouvir.addEventListener('click', () => iniciar(true));
ui.parar.addEventListener('click', parar);
ui.repetir.addEventListener('click', () => iniciar(false, revisao));
ui.exportar.addEventListener('click', exportar);
document.addEventListener('keydown', evento => {
  if (evento.repeat || ui.entrada.value !== 'teclado' || evento.target.closest('input, select, textarea, [contenteditable]')) return;
  const peca = PECAS.find(item => item.tecla.toLowerCase() === evento.key.toLowerCase());
  if (peca) toqueVirtual(peca.id);
});
window.addEventListener('pagehide', () => { parar(); soltarAudio(); });

desenhar();
trocarEntrada();
