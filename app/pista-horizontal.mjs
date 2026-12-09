export function quadroDaPista(centros, tempo, largura, larguraTotal) {
  if (!centros.length || largura <= 0) return { rolagem: 0, cursor: 0 };
  const indice = Math.max(0, Math.min(centros.length - 1, tempo));
  const pulso = Math.floor(indice);
  const atual = centros[pulso];
  const seguinte = centros[pulso + 1] ?? atual;
  const x = atual + (seguinte - atual) * (indice - pulso);
  const rolagem = Math.max(0, Math.min(larguraTotal - largura, x - largura * 0.32));
  return { rolagem, cursor: x - rolagem };
}

export function animarPista(janela, cursor, celulas) {
  let larguraAnterior = -1;
  let centros = [];
  let larguraTotal = 0;
  return function mover(tempo) {
    const largura = janela.clientWidth;
    if (largura !== larguraAnterior) {
      const origem = janela.getBoundingClientRect().left - janela.scrollLeft;
      centros = celulas.map(celula => {
        const caixa = celula.getBoundingClientRect();
        return caixa.left + caixa.width / 2 - origem;
      });
      larguraTotal = janela.scrollWidth;
      larguraAnterior = largura;
    }
    const quadro = quadroDaPista(centros, tempo, largura, larguraTotal);
    janela.scrollLeft = quadro.rolagem;
    const erroDeArredondamento = quadro.rolagem - janela.scrollLeft;
    cursor.style.transform = 'translateX(' + (quadro.cursor + erroDeArredondamento) + 'px)';
    cursor.hidden = tempo < 0;
  };
}
