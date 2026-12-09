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
