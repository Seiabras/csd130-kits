import { PECAS } from './pulso.mjs';
import { andamentoPorPulso, baixarJSON, batidaInicial, gravarFaixa,
  lerBackup, listarFaixas, novoTrecho, restaurarFaixas, validarTrecho } from './biblioteca.mjs';

export function configurarCatalogo(ui, { praticar, parar, obterProgresso, unirProgresso }) {
  let faixas = [], faixa, trecho, url, marcas = [];
  const player = ui['audio-editor'];

  function mensagem(texto) {
    ui['biblioteca-status'].textContent = texto;
  }

  function botao(texto, acao) {
    const controle = document.createElement('button');
    controle.type = 'button';
    controle.className = 'botao-contorno';
    controle.textContent = texto;
    controle.addEventListener('click', acao);
    return controle;
  }

  function elementoDescricao(texto) {
    const detalhe = document.createElement('small');
    detalhe.className = 'habilidade-trecho';
    detalhe.textContent = texto;
    return detalhe;
  }

  function renderizar() {
    ui.catalogo.replaceChildren();
    if (!faixas.length) {
      const texto = document.createElement('p');
      texto.textContent = 'Sua biblioteca está vazia. Importe uma música para montar o primeiro trecho.';
      ui.catalogo.append(texto);
      return;
    }
    for (const item of faixas) {
      const bloco = document.createElement('section');
      bloco.className = 'faixa-item';
      const nome = document.createElement('h3');
      nome.textContent = [item.titulo, item.artista].filter(Boolean).join(' · ');
      const detalhe = document.createElement('p');
      detalhe.textContent = [item.genero, item.arquivo ? '' : 'Áudio a reassociar'].filter(Boolean).join(' · ');
      const acoes = document.createElement('div');
      acoes.className = 'controles';
      acoes.append(botao('Novo trecho', () => abrirEditor(item, novoTrecho())));
      for (const parte of item.trechos) {
        const linha = document.createElement('div');
        linha.className = 'linha-trecho';
        const titulo = document.createElement('span');
        const pecas = new Set(parte.golpes.map(golpe => golpe.peca));
        const habilidade = pecas.size >= 3 ? 'Coordenação das três peças' : pecas.size === 2 ? 'Coordenação de duas peças' :
          pecas.size === 1 ? 'Pulso e acentos' : 'Grade a preparar';
        titulo.textContent = parte.nome + ' · ' + parte.bpm + ' BPM';
        titulo.append(elementoDescricao(habilidade));
        const id = 'faixa:' + item.id + ':' + parte.id;
        const registro = obterProgresso()[id];
        if (registro) titulo.append(' · Melhor ' + registro.melhor + '%');
        linha.append(titulo,
          botao('Praticar ' + parte.nome, () => abrirPratica(item, parte)),
          botao('Editar ' + parte.nome, () => abrirEditor(item, parte)));
        acoes.append(linha);
      }
      bloco.append(nome, detalhe, acoes);
      ui.catalogo.append(bloco);
    }
  }

  async function recarregar() {
    faixas = await listarFaixas();
    renderizar();
  }

  function limparPlayer() {
    player.pause();
    if (url) URL.revokeObjectURL(url);
    url = undefined;
    player.removeAttribute('src');
    player.hidden = true;
    player.load();
  }

  function fecharEditor() {
    limparPlayer();
    ui.editor.hidden = true;
    faixa = trecho = undefined;
  }

  function mostrar(aberto) {
    ui.biblioteca.hidden = !aberto;
    if (aberto) {
      parar();
      recarregar().catch(erro => mensagem(erro.message));
    } else fecharEditor();
  }

  function abrirEditor(item, parte) {
    limparPlayer();
    faixa = item;
    trecho = { ...parte, golpes: [...parte.golpes] };
    marcas = [];
    ui['faixa-titulo'].value = item.titulo;
    ui['faixa-artista'].value = item.artista;
    ui['faixa-genero'].value = item.genero;
    ui['trecho-nome'].value = parte.nome;
    ui['trecho-inicio'].value = parte.inicio;
    ui['trecho-bpm'].value = parte.bpm;
    ui['trecho-compassos'].value = parte.compassos;
    ui['marcar-inicio'].disabled = !item.arquivo;
    ui['anexar-campo'].hidden = Boolean(item.arquivo);
    if (item.arquivo) {
      url = URL.createObjectURL(item.arquivo);
      player.src = url;
      player.hidden = false;
    }
    ui.editor.hidden = false;
    desenharGrade();
    mostrarFim();
    ui['faixa-titulo'].focus();
  }

  function valorTrecho() {
    return { ...trecho, nome: ui['trecho-nome'].value, inicio: ui['trecho-inicio'].valueAsNumber,
      bpm: ui['trecho-bpm'].valueAsNumber, compassos: ui['trecho-compassos'].valueAsNumber };
  }

  function reduzirGrade() {
    const { compassos } = valorTrecho();
    if (!Number.isInteger(compassos) || compassos < 1 || compassos > 8) return;
    trecho.golpes = trecho.golpes.filter(item => item.tempo < compassos * 4);
    desenharGrade();
  }

  function mostrarFim() {
    const dados = valorTrecho();
    const fim = dados.inicio + dados.compassos * 4 * 60 / dados.bpm;
    ui['trecho-fim'].textContent = Number.isFinite(fim) ? 'Fim calculado da grade · ' + fim.toFixed(3) + ' s' : '';
  }

  function desenharGrade() {
    ui['editor-grade'].replaceChildren();
    const compassos = valorTrecho().compassos;
    for (let compasso = 0; compasso < compassos; compasso++) {
      const bloco = document.createElement('fieldset');
      const legenda = document.createElement('legend');
      legenda.textContent = 'Compasso ' + (compasso + 1);
      bloco.append(legenda);
      for (const peca of PECAS) {
        const linha = document.createElement('div');
        linha.className = 'linha-editor';
        const nome = document.createElement('span');
        nome.textContent = peca.label;
        linha.append(nome);
        for (let passo = 0; passo < 4; passo++) {
          const tempo = compasso * 4 + passo;
          const golpe = document.createElement('button');
          golpe.type = 'button';
          golpe.textContent = passo + 1;
          golpe.style.setProperty('--cor', peca.cor);
          golpe.setAttribute('aria-label', peca.label + ', compasso ' + (compasso + 1) + ', tempo ' + (passo + 1));
          const ativo = () => trecho.golpes.some(item => item.peca === peca.id && item.tempo === tempo);
          golpe.setAttribute('aria-pressed', String(ativo()));
          golpe.addEventListener('click', () => {
            if (ativo()) trecho.golpes = trecho.golpes.filter(item => item.peca !== peca.id || item.tempo !== tempo);
            else trecho.golpes.push({ peca: peca.id, tempo });
            golpe.setAttribute('aria-pressed', String(ativo()));
          });
          linha.append(golpe);
        }
        bloco.append(linha);
      }
      ui['editor-grade'].append(bloco);
    }
  }

  async function salvar() {
    if (!ui.editor.reportValidity()) return;
    const parte = validarTrecho(valorTrecho(), Number.isFinite(player.duration) ? player.duration : Infinity);
    const titulo = ui['faixa-titulo'].value.trim();
    if (!titulo) throw new Error('Informe um título para a faixa.');
    const atual = { ...faixa, titulo, artista: ui['faixa-artista'].value.trim(), genero: ui['faixa-genero'].value.trim(),
      trechos: faixa.trechos.some(item => item.id === parte.id) ?
        faixa.trechos.map(item => item.id === parte.id ? parte : item) : [...faixa.trechos, parte] };
    await gravarFaixa(atual);
    faixa = atual;
    trecho = parte;
    await recarregar();
    mensagem('Trecho salvo.');
    return { faixa: atual, trecho: parte };
  }

  function abrirPratica(item, parte, ouvir = false) {
    mostrar(false);
    praticar(item, parte, ouvir);
  }

  async function processarArquivo(evento, acao) {
    const arquivo = evento.target.files[0];
    evento.target.value = '';
    if (!arquivo) return;
    try { await acao(arquivo); }
    catch (erro) { mensagem(erro.message); }
  }

  ui['arquivo-faixa'].addEventListener('change', evento => processarArquivo(evento, async arquivo => {
    const item = { id: crypto.randomUUID(), titulo: arquivo.name.replace(/\.[^.]+$/, ''), artista: '', genero: '', trechos: [], arquivo };
    await gravarFaixa(item);
    await recarregar();
    abrirEditor(item, novoTrecho());
    mensagem('Faixa importada. Prepare o primeiro trecho ou volte à biblioteca.');
  }));
  ui['anexar-audio'].addEventListener('change', evento => processarArquivo(evento, async arquivo => {
    if (!faixa) return;
    const item = { ...faixa, arquivo };
    const rascunho = valorTrecho();
    await gravarFaixa(item);
    await recarregar();
    abrirEditor(item, rascunho);
    mensagem('Áudio reassociado. Confira o início do trecho nesta gravação.');
  }));
  ui['fechar-editor'].addEventListener('click', fecharEditor);
  ui['marcar-inicio'].addEventListener('click', () => {
    ui['trecho-inicio'].value = player.currentTime.toFixed(3);
    mostrarFim();
  });
  ui['marcar-bpm'].addEventListener('click', () => {
    const agora = performance.now() / 1000;
    if (agora - marcas.at(-1) > 2) marcas = [];
    marcas = [...marcas.slice(-7), agora];
    const bpm = andamentoPorPulso(marcas);
    if (bpm) {
      ui['trecho-bpm'].value = bpm;
      mostrarFim();
    }
    mensagem(bpm ? 'Andamento estimado: ' + bpm + ' BPM. Confira com o áudio.' : 'Continue tocando no pulso da faixa.');
  });
  for (const id of ['trecho-inicio', 'trecho-bpm', 'trecho-compassos']) ui[id].addEventListener('input', mostrarFim);
  ui['trecho-compassos'].addEventListener('change', reduzirGrade);
  ui['preencher-grade'].addEventListener('click', () => {
    if (!ui.editor.reportValidity()) return;
    trecho.golpes = batidaInicial(valorTrecho());
    desenharGrade();
  });
  ui['limpar-grade'].addEventListener('click', () => {
    trecho.golpes = [];
    desenharGrade();
  });
  player.addEventListener('error', () => {
    if (player.hasAttribute('src')) mensagem('O navegador não conseguiu ler este áudio. Tente outro arquivo MP3 ou WAV.');
  });
  ui.editor.addEventListener('submit', evento => {
    evento.preventDefault();
    salvar().catch(erro => mensagem(erro.message));
  });
  ui['praticar-trecho'].addEventListener('click', async () => {
    try {
      const salvo = await salvar();
      if (salvo) abrirPratica(salvo.faixa, salvo.trecho);
    } catch (erro) { mensagem(erro.message); }
  });
  ui['ouvir-trecho'].addEventListener('click', async () => {
    try {
      const salvo = await salvar();
      if (salvo) abrirPratica(salvo.faixa, salvo.trecho, true);
    } catch (erro) { mensagem(erro.message); }
  });
  ui['backup-salvar'].addEventListener('click', async () => {
    try {
      const atualizadas = await listarFaixas();
      baixarJSON({ versao: 1, faixas: atualizadas.map(({ arquivo, ...item }) => item), progresso: obterProgresso() }, 'pulso-backup.json');
      mensagem('Backup gerado com grades, metadados e progresso.');
    } catch (erro) { mensagem(erro.message); }
  });
  ui['backup-arquivo'].addEventListener('change', evento => processarArquivo(evento, async arquivo => {
    const backup = lerBackup(JSON.parse(await arquivo.text()));
    const existentes = new Map((await listarFaixas()).map(item => [item.id, item]));
    const uniao = backup.faixas.map(item => {
      const local = existentes.get(item.id);
      if (!local) return item;
      const ids = new Set(local.trechos.map(parte => parte.id));
      return { ...local, trechos: [...local.trechos, ...item.trechos.filter(parte => !ids.has(parte.id))] };
    });
    await restaurarFaixas(uniao);
    unirProgresso(backup.progresso);
    fecharEditor();
    await recarregar();
    mensagem('Backup restaurado. Reassocie os arquivos de áudio quando necessário.');
  }));
  return { mostrar };
}
