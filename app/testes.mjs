import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { avaliar, compararCapturas, interpretarMidi, montarLicao } from './pulso.mjs';

test('quatro compassos avaliam 16 ataques no áudio e 32 alvos por peça', () => {
  const licao = montarLicao(70);
  const golpes = licao.alvos.filter(alvo => alvo.peca === 'chimbal');
  const audio = avaliar(licao.alvos, golpes, { porPeca: false, pulso: licao.pulso });
  assert.equal(audio.eventos.length, 16);
  assert.ok(audio.eventos.every(evento => evento.estado === 'no tempo'));
  const midi = avaliar(licao.alvos, licao.alvos, { porPeca: true, pulso: licao.pulso });
  assert.equal(midi.eventos.length, 32);
  assert.ok(midi.eventos.every(evento => evento.estado === 'no tempo'));
});

test('um golpe só preenche a peça correspondente e distingue desvios e extras', () => {
  const { alvos, pulso } = montarLicao(70, 1);
  const golpes = [{ t: -0.1, peca: 'chimbal' }, { t: pulso + 0.12, peca: 'caixa' }, { t: 0, peca: 'tom' }];
  const { eventos, extras } = avaliar(alvos, golpes, { porPeca: true, pulso });
  assert.deepEqual(eventos.slice(0, 4).map(evento => evento.estado), ['adiantou', 'faltou', 'faltou', 'atrasou']);
  assert.equal(extras.length, 1);
});

test('MIDI ignora note off e mantém nota e força dos golpes', () => {
  assert.deepEqual(interpretarMidi([0x99, 38, 104]), { nota: 38, forca: 104 });
  assert.equal(interpretarMidi([0x99, 38, 0]), null);
  assert.equal(interpretarMidi([0x89, 38, 104]), null);
});

test('comparação junta duas peças quase simultâneas e mede os erros', () => {
  const audio = [{ t: 0.02 }, { t: 1.1 }, { t: 3 }];
  const midi = [{ t: 0 }, { t: 0.007 }, { t: 1 }, { t: 2 }];
  assert.deepEqual(compararCapturas(audio, midi), {
    esperados: 3, pareados: 2, extras: 1, dentroDe60Ms: 1, desvios: [20, 100]
  });
});

test('escuta sintética ignora ruído baixo e não repete um único ataque', () => {
  const eventos = [];
  let worklet;
  const contexto = {
    currentTime: 0,
    AudioWorkletProcessor: class { port = { postMessage: evento => eventos.push(evento) }; },
    registerProcessor: (_, Classe) => { worklet = new Classe(); }
  };
  runInNewContext(readFileSync(new URL('./escuta.js', import.meta.url), 'utf8'), contexto);
  const amostra = nivel => {
    contexto.currentTime += 128 / 48000;
    worklet.process([[new Float32Array(128).fill(nivel)]]);
  };
  for (let i = 0; i < 32; i++) amostra(0.003);
  amostra(0.4);
  amostra(0.5);
  for (let i = 0; i < 64; i++) amostra(0.003);
  amostra(0.3);
  assert.equal(eventos.filter(evento => Number.isFinite(evento.golpe)).length, 2);
});

test('o treino de pulso tem um ataque por tempo e preserva o compasso na repetição de pausas', () => {
  assert.equal(montarLicao(70, 4, 'pulso').alvos.length, 16);
  const pausas = montarLicao(70, 4, 'pausas');
  assert.deepEqual(pausas.alvos.map(alvo => alvo.tempo), [0, 2, 4, 5, 7, 9, 10, 12, 15]);
  const repeticao = montarLicao(60, 1, 'pausas', 1);
  assert.deepEqual(repeticao.alvos.map(alvo => alvo.t), [0, 1, 3]);
  const golpes = [...repeticao.alvos, { t: 2, peca: 'bumbo' }];
  const resultado = avaliar(repeticao.alvos, golpes, { porPeca: false, pulso: repeticao.pulso });
  assert.ok(resultado.eventos.every(evento => evento.estado === 'no tempo'));
  assert.deepEqual(resultado.extras, [{ t: 2, peca: 'bumbo' }]);
});

import { andamentoPorPulso, batidaInicial, lerBackup, licaoTrecho, validarTrecho } from './biblioteca.mjs';

const trechoTeste = { id: 'a', nome: 'Verso', inicio: 3, bpm: 120, compassos: 2,
  golpes: [{ tempo: 0, peca: 'caixa' }, { tempo: 4, peca: 'bumbo' }, { tempo: 6, peca: 'chimbal' }] };

test('a grade do trecho segue o novo BPM e mantém o padrão do compasso repetido', () => {
  const aula = licaoTrecho(trechoTeste, 60, 1, 1);
  assert.equal(aula.duracao, 4);
  assert.deepEqual(aula.alvos, [{ tempo: 0, peca: 'bumbo', t: 0 }, { tempo: 2, peca: 'chimbal', t: 2 }]);
  assert.equal(batidaInicial(trechoTeste).length, 16);
});

test('valida limite do áudio e restaura grades sem incluir arquivos de áudio', () => {
  assert.throws(() => validarTrecho(trechoTeste, 6.9), /passa do fim/);
  assert.deepEqual(validarTrecho(trechoTeste, 7), trechoTeste);
  const dados = { versao: 1, faixas: [{ id: 'faixa', titulo: 'Faixa', trechos: [trechoTeste], arquivo: 'ignorar' }],
    progresso: { pulso: { melhor: 80, tentativas: 2 } } };
  const restaurado = lerBackup(dados);
  assert.equal(restaurado.faixas[0].arquivo, undefined);
  assert.deepEqual(restaurado.faixas[0].trechos[0], trechoTeste);
  assert.equal(restaurado.progresso.pulso.melhor, 80);
});

test('BPM por toques usa mediana e precisa de pelo menos três toques', () => {
  assert.equal(andamentoPorPulso([0, 0.5]), null);
  assert.equal(andamentoPorPulso([0, 0.5, 1, 1.49, 1.99]), 120);
});

import { CLAVES, musicXML, posicao, quantizar } from './partitura.mjs';
import { lerPacote } from './estudo.mjs';

test('as claves ancoram Sol, Fá e Dó nas linhas configuradas', () => {
  assert.equal(CLAVES.length, 14);
  assert.equal(posicao(67, 'G2'), 2);
  assert.equal(posicao(53, 'F4'), 6);
  for (let linha = 1; linha <= 5; linha++) assert.equal(posicao(60, 'C' + linha), (linha - 1) * 2);
  assert.equal(posicao(79, 'G2', 1), 2);
});

test('exporta partitura de percussão, com notas simultâneas e a cabeça x de prato', () => {
  const xml = musicXML([{ passo: 0, duracao: 4, peca: 'bumbo' }, { passo: 0, duracao: 4, peca: 'chimbal' }],
    { titulo: 'A & B', compassos: 1, clave: 'percussion' });
  for (const trecho of ['A &amp; B', '<sign>percussion</sign>', '<unpitched>', '<chord/>', '<notehead>x</notehead>']) assert.ok(xml.includes(trecho));
});

test('quantização limita o trecho, e MusicXML mantém durações, sustenidos e ligaduras', () => {
  const notas = quantizar([{ inicio: 1.875, fim: 2.375, midi: 61 }, { inicio: 4, fim: 4.2, midi: 62 }], 120, 2);
  assert.deepEqual(notas, [{ passo: 15, duracao: 4, midi: 61, peca: undefined }]);
  const xml = musicXML(notas, { titulo: 'Transcrição', compassos: 2, clave: 'C3', oitavas: 1, bpm: 120 });
  for (const trecho of ['<line>3</line>', '<clef-octave-change>1</clef-octave-change>', '<alter>1</alter>',
    '<tie type="start"/>', '<tie type="stop"/>', '<measure number="2">']) assert.ok(xml.includes(trecho));
});

test('rejeita pistas malformadas e mantém o pacote válido', () => {
  const pacote = { formato: 'pulso-partitura-1', titulo: 'Teste', bpm: 120, compassos: 2, duracao: 4, pistas: [
    { id: 'guitar', nome: 'Guitarra', clave: 'G2', audio: 'YQ==', notas: [{ inicio: 0, fim: 0.2, midi: 57 }] }
  ] };
  assert.equal(lerPacote(pacote), pacote);
  assert.throws(() => lerPacote({ ...pacote, pistas: [{ ...pacote.pistas[0], notas: [{ inicio: 2, fim: 1, midi: 57 }] }] }));
});

import { modeloInicio } from './inicio.mjs';
import { LICOES } from './pulso.mjs';

test('a trilha agrupa as lições existentes e recomenda a primeira que falta praticar', () => {
  const progresso = { licao: 'batida', pulso: { melhor: 0, tentativas: 1 } };
  const inicio = modeloInicio(LICOES, progresso);
  assert.equal(inicio.total, 10);
  assert.deepEqual(inicio.unidades.map(unidade => unidade.exercicios.length), [4, 4, 2]);
  assert.equal(inicio.feitas, 1);
  assert.ok(inicio.unidades.every(unidade => unidade.exercicios.at(-1).desafio));
  assert.equal(inicio.proxima.id, 'constante');
  const todas = Object.fromEntries(LICOES.map(licao => [licao.id, { tentativas: 1 }]));
  todas.licao = 'caixa';
  assert.equal(modeloInicio(LICOES, todas).proxima.id, 'caixa');
});

import { trechosDaLicao, voltaDaLicao } from './licoes-guiadas.mjs';

test('a prática oferece compassos isolados e trechos de dois sem ultrapassar o exercício', () => {
  const trechos = trechosDaLicao(4);
  assert.equal(trechos.length, 7);
  assert.deepEqual(trechos[1], { indice: 0, compassos: 2, nome: 'Compassos 1 e 2' });
  assert.deepEqual(trechos.at(-1), { indice: 3, compassos: 1, nome: 'Compasso 4' });
});

test('as duas voltas do trecho reiniciam a contagem e mantêm tempos locais separados', () => {
  assert.deepEqual(voltaDaLicao(-4, 1, 4, 2), { indice: 0, tempo: -4, ciclo: 8 });
  assert.deepEqual(voltaDaLicao(3, 1, 4, 2), { indice: 0, tempo: 3, ciclo: 8 });
  assert.deepEqual(voltaDaLicao(4, 1, 4, 2), { indice: 1, tempo: -4, ciclo: 8 });
  assert.deepEqual(voltaDaLicao(8, 1, 4, 2), { indice: 1, tempo: 0, ciclo: 8 });
});

import { quadroDaPista } from './pista-horizontal.mjs';
import { unidadeDaTrilha } from './inicio.mjs';

test('o cursor horizontal interpola entre tempos e limita a rolagem ao fim do trecho', () => {
  const centros = [30, 90, 150, 210];
  assert.deepEqual(quadroDaPista(centros, -2, 120, 240), { rolagem: 0, cursor: 30 });
  const meio = quadroDaPista(centros, 1.5, 125, 240);
  assert.deepEqual(meio, { rolagem: 80, cursor: 40 });
  assert.deepEqual(quadroDaPista(centros, 8, 125, 240), { rolagem: 115, cursor: 95 });
  assert.deepEqual(quadroDaPista(centros, 2, 300, 240), { rolagem: 0, cursor: 150 });
});

test('os atalhos da trilha abrem a unidade exata ou voltam à primeira', () => {
  assert.equal(unidadeDaTrilha('trilha-pecas'), 'pecas');
  assert.equal(unidadeDaTrilha('trilha-batida'), 'batida');
  assert.equal(unidadeDaTrilha('trilha'), 'pulso');
});

import { orientarTentativa } from './licoes-guiadas.mjs';
import { codificarWav, treinoDoPacote } from './treino-do-estudo.mjs';

test('o desafio de peças inclui chimbal apenas na metade final e preserva simultaneidade', () => {
  const licao = montarLicao(70, 4, 'desafio-pecas');
  assert.equal(licao.alvos.filter(alvo => alvo.tempo < 8 && alvo.peca === 'chimbal').length, 0);
  assert.deepEqual(licao.alvos.filter(alvo => alvo.tempo === 8).map(alvo => alvo.peca), ['chimbal', 'bumbo']);
});

test('o conselho identifica tempo e compasso absoluto em um trecho recortado', () => {
  const resultado = { eventos: [{ tempo: 3, estado: 'adiantou', peca: 'caixa' }], extras: [] };
  assert.equal(orientarTentativa(resultado, 0, 1, () => 'Caixa', 55, 1),
    'Toque de caixa cedo no tempo 4 do compasso 2. Repita a 55 BPM.');
  assert.ok(orientarTentativa(resultado, 0, 1).startsWith('Seu golpe cedo'));
});

test('a conversão de pista para treino usa quatro compassos, quantiza e elimina duplicatas', () => {
  const pacote = { titulo: 'Teste', bpm: 120, compassos: 8, pistas: [{ id: 'drums', notas: [
    { inicio: 1, midi: 36 }, { inicio: 2, midi: 36 }, { inicio: 2.03, midi: 36 },
    { inicio: 2.49, midi: 38 }, { inicio: 3, midi: 47, peca: 'tom' }, { inicio: 10, midi: 42 }
  ] }] };
  const treino = treinoDoPacote(pacote, 1);
  assert.equal(treino.inicio, 2);
  assert.equal(treino.duracao, 8);
  assert.equal(treino.trecho.compassos, 4);
  assert.deepEqual(treino.trecho.golpes, [{ tempo: 0, peca: 'bumbo' }, { tempo: 1, peca: 'caixa' }]);
});

test('o WAV do acompanhamento é PCM estéreo e normaliza picos sem saturar', () => {
  const canais = [[0, 2], [-2, 1]];
  const wav = new DataView(codificarWav({ numberOfChannels: 2, length: 2, sampleRate: 44100,
    getChannelData: indice => canais[indice] }));
  assert.equal(wav.getUint16(22, true), 2);
  assert.equal(wav.getUint32(40, true), 8);
  assert.equal(wav.getInt16(46, true), -32767);
  assert.equal(wav.getInt16(48, true), 32767);
});
