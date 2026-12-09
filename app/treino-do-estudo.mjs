const PECA_MIDI = { 35: 'bumbo', 36: 'bumbo', 37: 'caixa', 38: 'caixa', 40: 'caixa', 42: 'chimbal', 44: 'chimbal', 46: 'chimbal' };
const PECAS = new Set(Object.values(PECA_MIDI));

export function treinoDoPacote(pacote, primeiro) {
  const bateria = pacote.pistas.find(pista => pista.id === 'drums');
  if (!bateria) return null;
  const compasso = Math.max(0, Math.min(pacote.compassos - 1, Math.floor(primeiro) || 0));
  const compassos = Math.min(4, pacote.compassos - compasso);
  const pulso = 60 / pacote.bpm;
  const inicio = compasso * 4 * pulso;
  const duracao = compassos * 4 * pulso;
  const golpes = new Map();
  for (const nota of bateria.notas) {
    const peca = nota.peca ? (PECAS.has(nota.peca) ? nota.peca : undefined) : PECA_MIDI[nota.midi];
    if (!peca || nota.inicio < inicio || nota.inicio >= inicio + duracao) continue;
    const tempo = Math.round((nota.inicio - inicio) / pulso);
    if (tempo >= compassos * 4) continue;
    golpes.set(tempo + ':' + peca, { tempo, peca });
  }
  const chave = JSON.stringify([pacote.titulo, pacote.bpm, pacote.compassos, pacote.inicioOriginal]);
  const hash = [...chave].reduce((n, caractere) => (Math.imul(n, 31) + caractere.codePointAt(0)) >>> 0, 0);
  const nome = 'Compasso ' + (compasso + 1);
  return {
    inicio, duracao, compasso, idFaixa: 'estudo-' + hash.toString(36),
    trecho: { id: String(compasso), nome: compassos === 1 ? nome : 'Compassos ' + (compasso + 1) + ' a ' + (compasso + compassos),
      inicio: 0, bpm: pacote.bpm, compassos, golpes: [...golpes.values()].sort((a, b) => a.tempo - b.tempo) }
  };
}

export async function decodificarPista(contexto, pista) {
  const bytes = Uint8Array.from(atob(pista.audio), letra => letra.charCodeAt(0));
  return contexto.decodeAudioData(bytes.buffer);
}

export async function acompanhamentoSemBateria(pistas, inicio, duracao) {
  const amostragem = 44100;
  const render = new OfflineAudioContext(2, Math.ceil(duracao * amostragem), amostragem);
  const audios = await Promise.all(pistas.filter(pista => pista.id !== 'drums').map(pista => decodificarPista(render, pista)));
  // Uma pista solo de bateria produz acompanhamento silencioso, mantendo o metrônomo.
  for (const buffer of audios) {
    if (inicio >= buffer.duration) continue;
    const fonte = render.createBufferSource();
    fonte.buffer = buffer;
    fonte.connect(render.destination);
    fonte.start(0, inicio, duracao);
  }
  const pronto = await render.startRendering();
  return new Blob([codificarWav(pronto)], { type: 'audio/wav' });
}

export function codificarWav(audio) {
  const canais = audio.numberOfChannels;
  const amostras = Array.from({ length: canais }, (_, i) => audio.getChannelData(i));
  const dados = new ArrayBuffer(44 + audio.length * canais * 2);
  const view = new DataView(dados);
  const tag = (inicio, texto) => [...texto].forEach((letra, i) => view.setUint8(inicio + i, letra.charCodeAt(0)));
  tag(0, 'RIFF');
  view.setUint32(4, dados.byteLength - 8, true);
  tag(8, 'WAVE');
  tag(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, canais, true);
  view.setUint32(24, audio.sampleRate, true);
  view.setUint32(28, audio.sampleRate * canais * 2, true);
  view.setUint16(32, canais * 2, true);
  view.setUint16(34, 16, true);
  tag(36, 'data');
  view.setUint32(40, dados.byteLength - 44, true);
  let pico = 1;
  for (const canal of amostras) for (const valor of canal) pico = Math.max(pico, Math.abs(valor));
  for (let i = 0, offset = 44; i < audio.length; i++) {
    for (const canal of amostras) {
      view.setInt16(offset, Math.round(canal[i] * 32767 / pico), true);
      offset += 2;
    }
  }
  return dados;
}
