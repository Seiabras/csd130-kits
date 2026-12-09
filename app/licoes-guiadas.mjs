export const ETAPAS = {
  ouvir: { titulo: 'Ouça a demonstração', proxima: 'praticar', acao: 'Ir para prática' },
  praticar: { titulo: 'Pratique um trecho', proxima: 'tocar', acao: 'Tocar com a faixa' },
  tocar: { titulo: 'Toque com a faixa', proxima: null }
};

export function trechosDaLicao(total) {
  const trechos = [];
  for (let indice = 0; indice < total; indice++) {
    trechos.push({ indice, compassos: 1, nome: 'Compasso ' + (indice + 1) });
    if (indice + 1 < total) trechos.push({ indice, compassos: 2, nome: 'Compassos ' + (indice + 1) + ' e ' + (indice + 2) });
  }
  return trechos;
}

export function voltaDaLicao(tempo, pulso, duracao, voltas) {
  const contagem = pulso * 4;
  const ciclo = contagem + duracao;
  const indice = Math.max(0, Math.min(voltas - 1, Math.floor((tempo + contagem) / ciclo)));
  return { indice, tempo: tempo - indice * ciclo, ciclo };
}

export function orientarTentativa(resultado, compasso, pulso, nomeDaPeca = () => '', bpm = 55, primeiro = 0) {
  const desde = compasso * 4;
  const erros = resultado.eventos.filter(evento => evento.tempo >= desde && evento.tempo < desde + 4 && evento.estado !== 'no tempo');
  const evento = erros.find(item => item.estado === 'adiantou' || item.estado === 'atrasou') ?? erros[0];
  if (evento) {
    const nome = nomeDaPeca(evento.peca).toLowerCase();
    const tempo = 'no tempo ' + (evento.tempo % 4 + 1) + ' do compasso ' + (compasso + primeiro + 1);
    if (evento.estado === 'faltou') return 'Faltou ' + (nome || 'um golpe') + ' ' + tempo + '. Repita a ' + bpm + ' BPM.';
    const direcao = evento.estado === 'adiantou' ? 'cedo' : 'tarde';
    return (nome ? 'Toque de ' + nome : 'Seu golpe') + ' ' + direcao + ' ' + tempo + '. Repita a ' + bpm + ' BPM.';
  }
  if (resultado.extras.length) {
    const local = resultado.extras.find(golpe => golpe.t >= desde * pulso && golpe.t < (desde + 4) * pulso);
    if (local) return 'Houve um toque extra no compasso ' + (compasso + primeiro + 1) + '. Repita a ' + bpm + ' BPM.';
    return 'Houve um toque extra perto da entrada ou do fim. Repita com a contagem.';
  }
  return 'Você acertou os alvos. Pode avançar ou voltar ao trecho.';
}
