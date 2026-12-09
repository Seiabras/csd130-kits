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
