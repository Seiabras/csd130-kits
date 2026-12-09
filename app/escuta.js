class Escuta extends AudioWorkletProcessor {
  nivel = 0;
  piso = 0.003;
  anterior = 0;
  ultimo = -Infinity;
  limiar = 0.025;
  blocos = 0;

  constructor() {
    super();
    this.port.onmessage = ({ data }) => { this.limiar = data.limiar; };
  }

  process(entradas) {
    const canal = entradas[0]?.[0];
    if (!canal?.length) return true;
    let energia = 0;
    for (const amostra of canal) energia += amostra * amostra;
    const rms = Math.sqrt(energia / canal.length);
    this.nivel = Math.max(rms, this.nivel * 0.85);
    const limiar = Math.max(this.limiar, this.piso * 3.5);
    const subida = rms >= this.anterior * 1.28;
    if (rms > limiar && subida && currentTime - this.ultimo >= 0.06) {
      this.ultimo = currentTime;
      this.port.postMessage({ golpe: currentTime, nivel: rms });
    }
    if (rms < limiar) this.piso += (rms - this.piso) * 0.015;
    this.anterior = rms;
    if (++this.blocos % 16 === 0) this.port.postMessage({ nivel: this.nivel });
    return true;
  }
}
registerProcessor('escuta', Escuta);
