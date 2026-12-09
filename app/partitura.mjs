import { GLIFOS } from './glifos-musicais.mjs';

export const CLAVES = [
  ['G2', 'Sol', 'G', 2], ['F4', 'Fá', 'F', 4],
  ['C1', 'Dó · soprano', 'C', 1], ['C2', 'Dó · mezzo-soprano', 'C', 2],
  ['C3', 'Dó · contralto', 'C', 3], ['C4', 'Dó · tenor', 'C', 4],
  ['C5', 'Dó · barítono', 'C', 5], ['G1', 'Sol · francesa', 'G', 1],
  ['F3', 'Fá · barítono', 'F', 3], ['F5', 'Fá · subgrave', 'F', 5],
  ['percussion', 'Percussão', 'percussion'], ['TAB', 'Tablatura · guitarra', 'TAB'],
  ['jianpu', 'Jianpu · numérica', 'jianpu'], ['none', 'Sem sinal de clave', 'G', 2]
];
const BATERIA = {
  bumbo: { midi: 36, pos: 0, rotulo: 'Bumbo' }, caixa: { midi: 38, pos: 4, rotulo: 'Caixa' },
  chimbal: { midi: 42, pos: 9, rotulo: 'Chimbal' }, tom: { midi: 47, pos: 6, rotulo: 'Tom' },
  prato: { midi: 49, pos: 10, rotulo: 'Prato' }
};
const CROMATICA = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const DIATONICA = 'CDEFGAB';
const TAMANHOS = [[16, 'whole'], [8, 'half'], [4, 'quarter'], [2, 'eighth'], [1, '16th']];
const AFINACAO = [64, 59, 55, 50, 45, 40];

function altura(midi) {
  const nome = CROMATICA[midi % 12];
  const oitava = Math.floor(midi / 12) - 1;
  const grau = DIATONICA.indexOf(nome[0]);
  return { passo: nome[0], alteracao: nome.length - 1, oitava, diatonica: oitava * 7 + grau, grau };
}

function referencia(sinal) {
  return { G: altura(67).diatonica, F: altura(53).diatonica, C: altura(60).diatonica }[sinal];
}

export function notasDaLicao(licao) {
  return licao.alvos.map(alvo => ({ passo: alvo.tempo * 4, duracao: 4, peca: alvo.peca }));
}

export function quantizar(eventos, bpm, compassos) {
  const unidade = 60 / bpm / 4;
  const limite = compassos * 16;
  return eventos.flatMap(evento => {
    const passo = Math.round(evento.inicio / unidade);
    if (passo < 0 || passo >= limite) return [];
    const duracao = Math.min(limite - passo, Math.max(1, Math.round((evento.fim - evento.inicio) / unidade)));
    return [{ passo, duracao, midi: evento.midi, peca: evento.peca }];
  });
}

export function posicao(midi, clave, oitavas = 0) {
  const [, , sinal, linha] = CLAVES.find(item => item[0] === clave);
  return altura(midi).diatonica - referencia(sinal) + (linha - 1) * 2 - oitavas * 7;
}

function tablatura(notas) {
  const grupos = Map.groupBy(notas, nota => nota.passo);
  const marcadas = new Map();
  for (const grupo of grupos.values()) {
    const usadas = new Set();
    for (const nota of [...grupo].sort((a, b) => b.midi - a.midi)) {
      const corda = AFINACAO.findIndex((aberta, indice) => !usadas.has(indice) && nota.midi >= aberta && nota.midi - aberta <= 24);
      if (corda < 0) continue;
      usadas.add(corda);
      marcadas.set(nota, { corda: corda + 1, casa: nota.midi - AFINACAO[corda] });
    }
  }
  return marcadas;
}

function svg(nome, attrs, texto) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', nome);
  for (const [chave, valor] of Object.entries(attrs)) el.setAttribute(chave, valor);
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function linha(alvo, x1, y1, x2, y2, classe) {
  alvo.append(svg('line', { x1, y1, x2, y2, class: classe }));
}

function porGlifo(alvo, id, x, y, escala) {
  const glifo = GLIFOS[id];
  alvo.append(svg('path', { d: glifo.d, fill: 'currentColor',
    transform: 'translate(' + x + ' ' + y + ') scale(' + escala + ' ' + (-escala) + ') translate(' +
      (-glifo.x) + ' ' + (-glifo.ancora) + ')' }));
}

function clavar(alvo, clave, x, y, linhaClave, oitavas) {
  if (clave === 'none' || clave === 'jianpu') return;
  if (clave === 'percussion') {
    alvo.append(svg('rect', { x: x + 5, y: y - 29, width: 4, height: 19, fill: 'currentColor' }),
      svg('rect', { x: x + 12, y: y - 29, width: 4, height: 19, fill: 'currentColor' }));
  } else if (clave === 'TAB') {
    alvo.append(svg('text', { x, y: y - 20, class: 'clave-tab' }, 'TAB'));
  } else {
    porGlifo(alvo, clave[0], x, y - (linhaClave - 1) * 8, 0.027);
    if (oitavas) alvo.append(svg('text', { x: x + 9, y: oitavas > 0 ? y - 48 : y + 19, class: 'numero-nota' },
      Math.abs(oitavas) === 2 ? '15' : '8'));
  }
}

function cabeca(alvo, x, y, nota, percussao) {
  if (percussao && ['chimbal', 'prato'].includes(nota.peca)) {
    linha(alvo, x - 4, y - 4, x + 4, y + 4, 'traco');
    linha(alvo, x - 4, y + 4, x + 4, y - 4, 'traco');
  } else {
    alvo.append(svg('ellipse', { cx: x, cy: y, rx: 5, ry: 3.4, transform: 'rotate(-18 ' + x + ' ' + y + ')',
      class: nota.duracao >= 8 ? 'cabeca-vazia' : 'cabeca' }));
  }
  const unidade = nota.duracao === 3 ? 2 : nota.duracao === 6 ? 4 : nota.duracao === 12 ? 8 : nota.duracao;
  if ([3, 6, 12].includes(nota.duracao)) alvo.append(svg('circle', { cx: x + 8, cy: y, r: 1.35, fill: 'currentColor' }));
  if (unidade < 16) {
    linha(alvo, x + 4, y, x + 4, y - 23, 'traco');
    for (let i = 0; i < (unidade <= 1 ? 2 : unidade <= 2 ? 1 : 0); i++) {
      alvo.append(svg('path', { d: 'M ' + (x + 4) + ' ' + (y - 23 + i * 5) + ' q 8 3 7 10', class: 'bandeira' }));
    }
  }
}

export function desenharPartitura(destino, notas, { clave = 'percussion', oitavas = 0, compassos = 4 } = {}) {
  destino.replaceChildren();
  const [, nome, , linhaClave] = CLAVES.find(item => item[0] === clave);
  const tab = clave === 'TAB' ? tablatura(notas) : null;
  const grupos = Map.groupBy(notas, nota => Math.floor(nota.passo / 16));
  for (let compasso = 0; compasso < compassos; compasso++) {
    const bloco = svg('svg', { viewBox: '0 0 340 222', role: 'img', 'aria-label': 'Compasso ' + (compasso + 1) + ' · ' + nome });
    const atual = grupos.get(compasso) ?? [];
    const baixo = 116;
    bloco.append(svg('text', { x: 10, y: 18, class: 'numero-nota' }, String(compasso + 1)));
    if (clave !== 'jianpu') {
      for (let i = 0; i < (tab ? 6 : 5); i++) linha(bloco, 8, baixo - i * 8, 331, baixo - i * 8, 'pauta');
      linha(bloco, 331, baixo, 331, baixo - (tab ? 40 : 32), 'pauta');
    }
    clavar(bloco, clave, 12, baixo, linhaClave, oitavas);
    if (compasso === 0 && !tab && clave !== 'jianpu') {
      bloco.append(svg('text', { x: 48, y: baixo - 18, class: 'numero-nota' }, '4'),
        svg('text', { x: 48, y: baixo - 3, class: 'numero-nota' }, '4'));
    }
    if (!tab && clave !== 'jianpu') {
      const preenchidos = new Set();
      for (const nota of notas) {
        if (nota.passo >= (compasso + 1) * 16 || nota.passo + nota.duracao <= compasso * 16) continue;
        for (let i = Math.max(compasso * 16, nota.passo); i < Math.min((compasso + 1) * 16, nota.passo + nota.duracao); i++) {
          preenchidos.add(i - compasso * 16);
        }
      }
      for (let pos = 0; pos < 16;) {
        if (preenchidos.has(pos)) { pos++; continue; }
        let fim = pos + 1;
        while (fim < 16 && !preenchidos.has(fim)) fim++;
        for (const { ticks, tipo } of dividir(fim - pos)) {
          porGlifo(bloco, tipo, ticks === 16 ? 174 : 66 + pos * 16.7, baixo - 16, 0.015);
          pos += ticks;
        }
      }
    }
    for (const nota of atual) {
      const x = 70 + (nota.passo % 16) * 16.7;
      if (tab) {
        const marca = tab.get(nota);
        if (marca) bloco.append(svg('text', { x, y: baixo - (6 - marca.corda) * 8 + 4, class: 'casa-tab' }, marca.casa));
        continue;
      }
      if (clave === 'jianpu') {
        const h = altura(nota.midi);
        const pontos = h.oitava === 4 ? '' : (h.oitava < 4 ? '↓' : '↑').repeat(Math.min(3, Math.abs(h.oitava - 4)));
        bloco.append(svg('text', { x, y: baixo - 8 - atual.filter(item => item.passo === nota.passo && item.midi < nota.midi).length * 14,
          class: 'numero-nota' }, (h.alteracao ? '♯' : '') + (h.grau + 1) + pontos));
        continue;
      }
      const percussao = clave === 'percussion';
      const pos = percussao ? BATERIA[nota.peca]?.pos ?? 4 : posicao(nota.midi, clave, oitavas);
      const y = baixo - pos * 4;
      for (let adicional = 10; adicional <= pos; adicional += 2) linha(bloco, x - 8, baixo - adicional * 4, x + 8, baixo - adicional * 4, 'pauta');
      for (let adicional = -2; adicional >= pos; adicional -= 2) linha(bloco, x - 8, baixo - adicional * 4, x + 8, baixo - adicional * 4, 'pauta');
      if (!percussao && altura(nota.midi).alteracao) bloco.append(svg('text', { x: x - 12, y: y + 5, class: 'numero-nota' }, '♯'));
      cabeca(bloco, x, y, nota, percussao);
    }
    destino.append(bloco);
  }
}

function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, letra => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[letra]);
}
function dividir(quantidade) {
  const partes = [];
  for (const [ticks, tipo] of TAMANHOS) {
    while (quantidade >= ticks) {
      partes.push({ ticks, tipo });
      quantidade -= ticks;
    }
  }
  return partes;
}

export function musicXML(notas, { titulo, clave = 'percussion', oitavas = 0, compassos = 4, bpm = 70 }) {
  const [, , sinal, linhaClave] = CLAVES.find(item => item[0] === clave);
  const percussao = clave === 'percussion';
  const tab = clave === 'TAB' ? tablatura(notas) : null;
  const listaInstrumentos = Object.entries(BATERIA).map(([id, desc]) =>
    '<score-instrument id="P1-' + id + '"><instrument-name>' + desc.rotulo + '</instrument-name></score-instrument>').join('') +
    Object.entries(BATERIA).map(([id, desc]) => '<midi-instrument id="P1-' + id + '"><midi-channel>10</midi-channel><midi-unpitched>' +
      (desc.midi + 1) + '</midi-unpitched></midi-instrument>').join('');
  const atributos = '<attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef' +
    (clave === 'none' ? ' print-object="no"' : '') + '><sign>' + sinal + '</sign>' +
    (linhaClave ? '<line>' + linhaClave + '</line>' : '') +
    (oitavas && linhaClave ? '<clef-octave-change>' + oitavas + '</clef-octave-change>' : '') + '</clef>' +
    (tab ? '<staff-details><staff-lines>6</staff-lines>' + [...AFINACAO].reverse().map((midi, indice) => {
      const h = altura(midi);
      return '<staff-tuning line="' + (indice + 1) + '"><tuning-step>' + h.passo + '</tuning-step><tuning-octave>' + h.oitava + '</tuning-octave></staff-tuning>';
    }).join('') + '</staff-details>' : '') + '</attributes><direction placement="above"><direction-type><metronome>' +
    '<beat-unit>quarter</beat-unit><per-minute>' + bpm + '</per-minute></metronome></direction-type><sound tempo="' + bpm + '"/></direction>';
  let corpo = '';
  for (let c = 0; c < compassos; c++) {
    const inicio = c * 16;
    const linhas = [];
    for (const nota of notas.filter(n => n.passo < inicio + 16 && n.passo + n.duracao > inicio).sort((a, b) => a.passo - b.passo)) {
      const de = Math.max(nota.passo, inicio) - inicio;
      const ate = Math.min(nota.passo + nota.duracao, inicio + 16) - inicio;
      const mesma = linhas.flat().find(evento => evento.de === de && evento.ate === ate);
      if (mesma) mesma.notas.push(nota);
      else {
        const linha = linhas.find(vozes => (vozes.at(-1)?.ate ?? 0) <= de) ?? [];
        if (!linhas.includes(linha)) linhas.push(linha);
        linha.push({ de, ate, notas: [nota] });
      }
    }
    corpo += '<measure number="' + (c + 1) + '">' + (c === 0 ? atributos : '');
    for (const [voz, eventos] of (linhas.length ? linhas : [[]]).entries()) {
      if (voz) corpo += '<backup><duration>16</duration></backup>';
      const complemento = (quantidade) => dividir(quantidade).map(({ ticks, tipo }) =>
        '<note><rest/><duration>' + ticks + '</duration><voice>' + (voz + 1) + '</voice><type>' + tipo + '</type></note>').join('');
      let fim = 0;
      for (const { de, ate, notas: grupo } of eventos) {
        corpo += complemento(de - fim);
        let cursor = inicio + de;
        for (const { ticks, tipo } of dividir(ate - de)) {
          for (const [indice, nota] of grupo.entries()) {
            const h = altura(percussao ? ({ bumbo: 64, caixa: 71, chimbal: 79, tom: 74, prato: 81 }[nota.peca] ?? 71) : nota.midi);
            const parar = cursor > nota.passo && !percussao;
            const seguir = cursor + ticks < nota.passo + nota.duracao && !percussao;
            const indicacoes = (parar ? '<tied type="stop"/>' : '') + (seguir ? '<tied type="start"/>' : '');
            const amarracoes = (parar ? '<tie type="stop"/>' : '') + (seguir ? '<tie type="start"/>' : '');
            const casa = tab?.get(nota);
            const tecnica = casa ? '<technical><string>' + casa.corda + '</string><fret>' + casa.casa + '</fret></technical>' : '';
            corpo += '<note>' + (indice ? '<chord/>' : '') + (percussao ?
              '<unpitched><display-step>' + h.passo + '</display-step><display-octave>' + h.oitava + '</display-octave></unpitched>' :
              '<pitch><step>' + h.passo + '</step>' + (h.alteracao ? '<alter>1</alter>' : '') + '<octave>' + h.oitava + '</octave></pitch>') +
              '<duration>' + ticks + '</duration>' + amarracoes +
              (percussao ? '<instrument id="P1-' + (BATERIA[nota.peca] ? nota.peca : 'caixa') + '"/>' : '') +
              '<voice>' + (voz + 1) + '</voice><type>' + tipo + '</type>' +
              (percussao && ['chimbal', 'prato'].includes(nota.peca) ? '<notehead>x</notehead>' : '') +
              (indicacoes || tecnica ? '<notations>' + indicacoes + tecnica + '</notations>' : '') + '</note>';
          }
          cursor += ticks;
        }
        fim = ate;
      }
      corpo += complemento(16 - fim);
    }
    corpo += '</measure>';
  }
  return '<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><work><work-title>' + escapar(titulo) +
    '</work-title></work><part-list><score-part id="P1"><part-name>' + escapar(titulo) + '</part-name>' +
    (percussao ? listaInstrumentos : '') + '</score-part></part-list><part id="P1">' + corpo + '</part></score-partwise>';
}
