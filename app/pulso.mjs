export const PECAS = [
  { id: 'chimbal', label: 'Chimbal', tecla: 'K', cor: '#5ce2d4' },
  { id: 'caixa', label: 'Caixa', tecla: 'J', cor: '#c4a8ff' },
  { id: 'bumbo', label: 'Bumbo', tecla: 'F', cor: '#ffbb76' }
];

export function montarLicao(bpm, compassos = 4) {
  const pulso = 60 / bpm;
  const alvos = [];
  for (let tempo = 0; tempo < compassos * 4; tempo++) {
    alvos.push({ tempo, t: tempo * pulso, peca: 'chimbal' });
    alvos.push({ tempo, t: tempo * pulso, peca: tempo % 2 === 0 ? 'bumbo' : 'caixa' });
  }
  return { pulso, alvos, duracao: pulso * compassos * 4 };
}

export function avaliar(alvos, golpes, { porPeca, pulso }) {
  const esperados = porPeca ? alvos : [...new Map(alvos.map(alvo => [alvo.tempo, alvo])).values()];
  const usados = new Set();
  const alcance = Math.min(0.15, pulso * 0.42);
  const margem = Math.min(0.075, alcance / 2);
  const eventos = esperados.map(alvo => {
    let melhor = -1;
    let distancia = alcance;
    golpes.forEach((golpe, indice) => {
      if (usados.has(indice) || (porPeca && golpe.peca !== alvo.peca)) return;
      const erro = Math.abs(golpe.t - alvo.t);
      if (erro > distancia) return;
      distancia = erro;
      melhor = indice;
    });
    if (melhor < 0) return { ...alvo, estado: 'faltou' };
    usados.add(melhor);
    const desvio = golpes[melhor].t - alvo.t;
    const estado = Math.abs(desvio) <= margem ? 'no tempo' : desvio < 0 ? 'adiantou' : 'atrasou';
    return { ...alvo, estado, desvio };
  });
  return { eventos, extras: golpes.filter((_, indice) => !usados.has(indice)) };
}

export function interpretarMidi(dados) {
  if ((dados[0] & 0xf0) !== 0x90 || !dados[2]) return null;
  return { nota: dados[1], forca: dados[2] };
}

export function compararCapturas(mic, midi) {
  // Dois pads tocados quase juntos representam um só ataque no microfone.
  const referencia = [...midi].sort((a, b) => a.t - b.t).reduce((lista, golpe) => {
    if (!lista.length || golpe.t - lista.at(-1) > 0.03) lista.push(golpe.t);
    return lista;
  }, []);
  const usados = new Set();
  const desvios = [];
  for (const t of referencia) {
    let melhor = -1;
    let distancia = 0.15;
    mic.forEach((golpe, indice) => {
      const erro = Math.abs(golpe.t - t);
      if (usados.has(indice) || erro > distancia) return;
      melhor = indice;
      distancia = erro;
    });
    if (melhor < 0) continue;
    usados.add(melhor);
    desvios.push(Math.round((mic[melhor].t - t) * 1000));
  }
  return {
    esperados: referencia.length, pareados: desvios.length, extras: mic.length - desvios.length,
    dentroDe60Ms: desvios.filter(valor => Math.abs(valor) <= 60).length, desvios
  };
}
