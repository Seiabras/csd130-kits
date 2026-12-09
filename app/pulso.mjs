export const PECAS = [
  { id: 'chimbal', label: 'Chimbal', tecla: 'K', cor: '#5ce2d4' },
  { id: 'caixa', label: 'Caixa', tecla: 'J', cor: '#c4a8ff' },
  { id: 'bumbo', label: 'Bumbo', tecla: 'F', cor: '#ffbb76' }
];

export const LICOES = [
  { id: 'pulso', titulo: 'Ache o pulso', explicacao: 'Toque uma vez a cada batida. Vale usar um dedo, a tecla F ou bater palmas.', simples: true },
  { id: 'constante', titulo: 'Mantenha o pulso', explicacao: 'Mantenha o mesmo ritmo quando o clique some nos dois últimos compassos.', simples: true },
  { id: 'pausas', titulo: 'Toque e deixe espaço', explicacao: 'Toque nos tempos marcados e deixe os espaços passarem em silêncio. A contagem continua nas pausas.', simples: true },
  { id: 'desafio-pulso', titulo: 'Mantenha o tempo nas pausas', explicacao: 'Siga o pulso nos primeiros compassos e preserve a contagem quando surgirem pausas.', simples: true, desafio: true },
  { id: 'caixa', titulo: 'Caixa no 2 e no 4', explicacao: 'Toque só no segundo e no quarto tempo de cada compasso.', simples: true },
  { id: 'bumbo', titulo: 'Bumbo no 1 e no 3', explicacao: 'Toque nos tempos 1 e 3. Na bateria, use o pedal do bumbo.', simples: true },
  { id: 'chimbal', titulo: 'Chimbal constante', explicacao: 'Mantenha quatro toques regulares em cada compasso. Na bateria, pratique com o chimbal fechado.', simples: true },
  { id: 'desafio-pecas', titulo: 'Coordene mãos e pé', explicacao: 'Alterne bumbo e caixa. Nos dois últimos compassos, acrescente o chimbal.', desafio: true },
  { id: 'batida', titulo: 'Primeira batida', explicacao: 'Toque quatro compassos com bumbo, caixa e chimbal. Ouça a batida e depois acompanhe a faixa.' },
  { id: 'desafio-batida', titulo: 'Feche a frase', explicacao: 'Segure a batida por quatro compassos e feche o último com bumbo e chimbal juntos.', desafio: true }
];

const PADRAO_PAUSAS = [[0, 2], [0, 1, 3], [1, 2], [0, 3]];

export function montarLicao(bpm, compassos = 4, tipo = 'batida', primeiro = 0) {
  const pulso = 60 / bpm;
  const alvos = [];
  for (let tempo = 0; tempo < compassos * 4; tempo++) {
    const pulsoGlobal = primeiro * 4 + tempo;
    const passo = tempo % 4;
    const compasso = Math.floor(pulsoGlobal / 4);
    if (['batida', 'desafio-pecas', 'desafio-batida'].includes(tipo)) {
      const final = tipo === 'desafio-batida' && pulsoGlobal % 16 === 15;
      const peca = passo % 2 === 0 || final ? 'bumbo' : 'caixa';
      if (tipo !== 'desafio-pecas' || compasso % 4 >= 2) alvos.push({ tempo, t: tempo * pulso, peca: 'chimbal' });
      alvos.push({ tempo, t: tempo * pulso, peca });
    } else {
      const temPausas = tipo === 'pausas' || (tipo === 'desafio-pulso' && compasso % 4 >= 2);
      const ataques = temPausas ? PADRAO_PAUSAS[compasso % 4] :
        tipo === 'bumbo' ? [0, 2] : tipo === 'caixa' ? [1, 3] : [0, 1, 2, 3];
      if (ataques.includes(passo)) alvos.push({ tempo, t: tempo * pulso, peca: 'bumbo' });
    }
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
