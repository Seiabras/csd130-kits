import { PECAS, montarLicao } from './pulso.mjs';

export const PECAS_IDS = PECAS.map(peca => peca.id);
export const CHAVE_PROGRESSO = 'pulso-progresso-v1';

export function novoTrecho() {
  return { id: crypto.randomUUID(), nome: 'Primeiro trecho', inicio: 0, bpm: 80, compassos: 4, golpes: [] };
}

export function validarTrecho(trecho, duracao = Infinity) {
  if (!trecho || typeof trecho.id !== 'string' || !trecho.id || typeof trecho.nome !== 'string' ||
    !trecho.nome.trim() || !Number.isFinite(trecho.inicio) || trecho.inicio < 0 ||
    !Number.isFinite(trecho.bpm) || trecho.bpm < 30 || trecho.bpm > 260 ||
    !Number.isInteger(trecho.compassos) || trecho.compassos < 1 || trecho.compassos > 8 ||
    !Array.isArray(trecho.golpes) || trecho.golpes.length > trecho.compassos * 12 ||
    trecho.golpes.some(item => !item || !Number.isInteger(item.tempo) || item.tempo < 0 ||
      item.tempo >= trecho.compassos * 4 || !PECAS_IDS.includes(item.peca))) {
    throw new Error('Confira o nome, o andamento, o número de compassos e a grade.');
  }
  const fim = trecho.inicio + trecho.compassos * 4 * 60 / trecho.bpm;
  if (fim > duracao + 0.02) throw new Error('O trecho passa do fim do áudio. Reduza os compassos ou marque um início anterior.');
  const golpes = [...new Map(trecho.golpes.map(item => [item.tempo + ':' + item.peca,
    { tempo: item.tempo, peca: item.peca }])).values()];
  return { id: trecho.id, nome: trecho.nome.trim(), inicio: trecho.inicio, bpm: trecho.bpm, compassos: trecho.compassos, golpes };
}

export function andamentoPorPulso(marcas) {
  const intervalos = marcas.slice(1).map((tempo, indice) => tempo - marcas[indice])
    .filter(intervalo => intervalo >= 60 / 260 && intervalo <= 2).sort((a, b) => a - b);
  if (intervalos.length < 2) return null;
  const meio = Math.floor(intervalos.length / 2);
  const mediana = intervalos.length % 2 ? intervalos[meio] : (intervalos[meio - 1] + intervalos[meio]) / 2;
  return Math.round(60 / mediana * 10) / 10;
}

export function licaoTrecho(trecho, bpm, primeiro = 0, compassos = trecho.compassos) {
  const pulso = 60 / bpm;
  const origem = primeiro * 4;
  const alvos = trecho.golpes.filter(item => item.tempo >= origem && item.tempo < origem + compassos * 4)
    .map(item => ({ tempo: item.tempo - origem, peca: item.peca, t: (item.tempo - origem) * pulso }))
    .sort((a, b) => a.tempo - b.tempo);
  return { pulso, alvos, duracao: compassos * 4 * pulso };
}

let banco;
function abrirBanco() {
  banco ??= new Promise((resolve, reject) => {
    const pedido = indexedDB.open('pulso-biblioteca', 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore('faixas', { keyPath: 'id' });
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
  return banco;
}

async function operacao(modo, executar) {
  const db = await abrirBanco();
  return new Promise((resolve, reject) => {
    const transacao = db.transaction('faixas', modo);
    const pedido = executar(transacao.objectStore('faixas'));
    transacao.oncomplete = () => resolve(pedido?.result);
    transacao.onabort = () => reject(transacao.error);
    transacao.onerror = () => reject(transacao.error);
  });
}

export function listarFaixas() {
  return operacao('readonly', tabela => tabela.getAll());
}

export function gravarFaixa(faixa) {
  return operacao('readwrite', tabela => tabela.put(faixa));
}

export function restaurarFaixas(faixas) {
  return operacao('readwrite', tabela => {
    for (const faixa of faixas) tabela.put(faixa);
  });
}

export function lerBackup(dados) {
  if (dados?.versao !== 1 || !Array.isArray(dados.faixas)) throw new Error('Escolha um backup JSON do Pulso.');
  const faixas = dados.faixas.map(item => {
    if (!item || typeof item.id !== 'string' || !item.id || typeof item.titulo !== 'string' ||
      !item.titulo.trim() || !Array.isArray(item.trechos)) throw new Error('O backup contém uma faixa inválida.');
    return { id: item.id, titulo: item.titulo.trim(), artista: String(item.artista ?? ''),
      genero: String(item.genero ?? ''), trechos: item.trechos.map(trecho => validarTrecho(trecho)) };
  });
  const progresso = Object.fromEntries(Object.entries(dados.progresso ?? {}).filter(([id, registro]) =>
    /^[-\w:]+$/.test(id) && registro && Number.isFinite(registro.melhor) && Number.isFinite(registro.tentativas)
  ).map(([id, registro]) => [id, { melhor: Math.min(100, Math.max(0, registro.melhor)), tentativas: Math.max(0, registro.tentativas) }]));
  return { faixas, progresso };
}

export function batidaInicial(trecho) {
  return montarLicao(trecho.bpm, trecho.compassos).alvos.map(({ tempo, peca }) => ({ tempo, peca }));
}

export function baixarJSON(dados, nome) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
