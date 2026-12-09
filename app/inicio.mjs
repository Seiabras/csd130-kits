const UNIDADES = [
  { id: 'pulso', titulo: 'Pulso e pausas', descricao: 'Encontre o tempo, mantenha a batida e deixe espaço.', licoes: ['pulso', 'constante', 'pausas', 'desafio-pulso'] },
  { id: 'pecas', titulo: 'As peças do ritmo', descricao: 'Descubra o lugar da caixa, do bumbo e do chimbal.', licoes: ['caixa', 'bumbo', 'chimbal', 'desafio-pecas'] },
  { id: 'batida', titulo: 'Sua primeira batida', descricao: 'Junte os três sons e toque com uma faixa de indie rock.', licoes: ['batida', 'desafio-batida'] }
];

function elemento(tipo, classe, texto) {
  const item = document.createElement(tipo);
  if (classe) item.className = classe;
  if (texto) item.textContent = texto;
  return item;
}

function emblema(id) {
  const arte = elemento('span', 'emblema-unidade emblema-' + id);
  arte.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 4; i++) arte.append(elemento('i'));
  return arte;
}

export function modeloInicio(licoes, progresso) {
  const unidades = UNIDADES.map(unidade => {
    const exercicios = unidade.licoes.map(id => licoes.find(licao => licao.id === id)).filter(Boolean);
    return { ...unidade, exercicios, feitas: exercicios.filter(licao => progresso[licao.id]).length };
  }).filter(unidade => unidade.exercicios.length);
  const ordem = unidades.flatMap(unidade => unidade.exercicios);
  const feita = licao => Boolean(progresso[licao.id]);
  const ultima = ordem.find(licao => licao.id === progresso.licao);
  const proxima = ordem.find(licao => !feita(licao)) ?? ultima ?? ordem[0];
  return { unidades, proxima, total: ordem.length, feitas: ordem.filter(feita).length };
}

export function unidadeDaTrilha(tela) {
  return UNIDADES.find(unidade => tela === 'trilha-' + unidade.id)?.id ?? UNIDADES[0].id;
}

export function mostrarUnidade(ui, id) {
  ui.caminho.dataset.unidade = id;
  for (const grupo of ui['caminho-unidades'].children) grupo.hidden = grupo.id !== 'trilha-' + id;
  for (const link of ui['caminho-escolhas'].children) {
    if (link.dataset.tela === 'trilha-' + id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

export function configurarInicio(ui, licoes, selecionar) {
  let tarefa;
  ui['inicio-continuar'].addEventListener('click', () => selecionar(tarefa));

  function abrirLicao(licao, feita) {
    const botao = elemento('button', licao.desafio ? 'caminho-licao caminho-desafio' : 'caminho-licao');
    botao.type = 'button';
    const marca = elemento('span', 'caminho-estado', feita ? '✓' : '▶');
    marca.setAttribute('aria-hidden', 'true');
    const texto = elemento('span', 'caminho-texto');
    texto.append(elemento('strong', '', licao.titulo), elemento('span', '', licao.explicacao));
    if (licao.desafio) texto.append(elemento('small', 'caminho-final', 'Desafio da unidade'));
    const status = elemento('span', 'caminho-status', feita ? 'Praticada' : 'Praticar');
    botao.append(marca, texto, status);
    botao.addEventListener('click', () => selecionar(licao));
    return botao;
  }

  return function atualizar(progresso) {
    const estado = modeloInicio(licoes, progresso);
    tarefa = estado.proxima;
    ui['inicio-titulo'].textContent = tarefa.titulo;
    ui['inicio-descricao'].textContent = tarefa.explicacao;
    ui['inicio-etapa'].textContent = estado.feitas ? 'Continue sua trilha · Bateria' : 'Trilha de bateria';
    ui['inicio-continuar'].firstChild.textContent = estado.feitas ? 'Continuar lição ' : 'Começar lição ';
    ui['inicio-contagem'].textContent = estado.feitas + ' de ' + estado.total + ' lições praticadas';
    ui['inicio-progresso'].max = estado.total;
    ui['inicio-progresso'].value = estado.feitas;
    ui['inicio-unidades'].replaceChildren();
    ui['caminho-unidades'].replaceChildren();
    ui['caminho-escolhas'].replaceChildren();

    for (const unidade of estado.unidades) {
      const exercicios = unidade.exercicios;
      const contagem = unidade.feitas + ' de ' + exercicios.length + ' praticadas';
      const card = elemento('a', 'unidade-card unidade-' + unidade.id);
      card.href = '#trilha-' + unidade.id;
      card.dataset.tela = 'trilha-' + unidade.id;
      card.append(emblema(unidade.id), elemento('h3', '', unidade.titulo),
        elemento('p', '', unidade.descricao), elemento('span', 'unidade-contagem', contagem));
      ui['inicio-unidades'].append(card);
      const escolha = elemento('a', 'escolha-unidade unidade-' + unidade.id);
      escolha.href = card.href;
      escolha.dataset.tela = card.dataset.tela;
      const tituloEscolha = elemento('span', 'escolha-texto');
      tituloEscolha.append(elemento('strong', '', unidade.titulo), elemento('span', 'unidade-contagem', contagem));
      escolha.append(emblema(unidade.id), tituloEscolha);
      ui['caminho-escolhas'].append(escolha);

      const grupo = elemento('section', 'painel caminho-unidade unidade-' + unidade.id);
      grupo.id = 'trilha-' + unidade.id;
      const cabecalho = elemento('header', 'caminho-unidade-topo');
      const textos = elemento('div');
      textos.append(elemento('h2', '', unidade.titulo), elemento('p', '', unidade.descricao));
      cabecalho.append(emblema(unidade.id), textos, elemento('span', 'unidade-contagem', contagem));
      const proxima = exercicios.find(licao => !progresso[licao.id]);
      const lista = elemento('div', 'caminho-licoes');
      const recomendada = elemento('p', 'caminho-recomendacao',
        proxima ? 'Próxima atividade · ' + proxima.titulo : 'Você praticou todas as atividades desta unidade.');
      for (const licao of exercicios) lista.append(abrirLicao(licao, Boolean(progresso[licao.id])));
      grupo.append(cabecalho, recomendada, lista);
      ui['caminho-unidades'].append(grupo);
    }
    mostrarUnidade(ui, ui.caminho.dataset.unidade ?? unidadeDaTrilha('trilha'));
  };
}
