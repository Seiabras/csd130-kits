#!/usr/bin/env python3
"""Prepara localmente um pacote de áudio separado e notas para o Pulso."""

import argparse
import base64
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

PISTAS = {
    "drums": ("Bateria", "percussion"),
    "bass": ("Baixo", "F4"),
    "vocals": ("Voz", "G2"),
    "guitar": ("Guitarra", "G2"),
    "piano": ("Piano", "G2"),
    "other": ("Outros instrumentos", "G2"),
}
MAX_COMPASSOS = 128


def rodar(args, timeout=2700):
    p = subprocess.run(args, capture_output=True, timeout=timeout, check=False)
    if p.returncode:
        detalhe = p.stderr.decode(errors="replace").strip().splitlines()
        raise RuntimeError(f"{args[0]} falhou: " + "\n".join(detalhe[-6:]))
    return p.stdout


def ler_duracao(caminho):
    texto = rodar(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                  "-of", "default=noprint_wrappers=1:nokey=1", str(caminho)], timeout=60)
    duracao = float(texto)
    if not math.isfinite(duracao) or duracao <= 0:
        raise ValueError("Duração de áudio inválida.")
    return duracao


def transcrever_bateria(caminho):
    import numpy as np

    taxa = 22050
    bruto = rodar(["ffmpeg", "-v", "error", "-i", str(caminho), "-f", "f32le",
                  "-ac", "1", "-ar", str(taxa), "pipe:1"])
    amostras = np.frombuffer(bruto, dtype="<f4")
    janela, passo = 1024, 256
    if len(amostras) < janela:
        return []
    frames = np.lib.stride_tricks.sliding_window_view(np.pad(amostras, (janela // 2, 0)), janela)[::passo]
    espectro = np.abs(np.fft.rfft(frames * np.hanning(janela)))
    frequencias = np.fft.rfftfreq(janela, 1 / taxa)
    bandas = [(35, 160), (160, 440), (440, 2100), (2700, 5500), (5500, 10500)]
    energia = np.array([np.sqrt((espectro[:, (frequencias >= lo) & (frequencias < hi)] ** 2).sum(axis=1))
                        for lo, hi in bandas])
    subidas = np.maximum(0, np.diff(np.log1p(energia), axis=1, prepend=0))
    fluxo = subidas.sum(axis=0)
    if not fluxo.any():
        return []
    maximo = float(np.max(fluxo))
    limiar = max(0.12, maximo * 0.10, float(np.median(fluxo)) * 3)
    notas = []
    ultimo = -1.0
    for i, forca in enumerate(fluxo):
        t = max(0, i * passo / taxa)
        if forca < limiar or forca < max(fluxo[max(0, i - 2):i + 3]) or t - ultimo < 0.055:
            continue
        e = energia[:, i:min(len(fluxo), i + 4)].mean(axis=1)
        grave, medio, caixa, chapa, agudo = e
        if grave > 1.25 * max(medio, caixa, chapa + agudo):
            peca, midi = "bumbo", 36
        elif chapa + agudo > 1.2 * (grave + medio + caixa):
            peca, midi = ("prato", 49) if chapa > 1.4 * agudo else ("chimbal", 42)
        elif medio > 1.15 * max(grave, caixa):
            peca, midi = "tom", 47
        else:
            peca, midi = "caixa", 38
        notas.append({"inicio": round(t, 4), "fim": round(t + 0.08, 4), "peca": peca, "midi": midi})
        ultimo = t
    return notas


def transcrever_alturas(caminho):
    from basic_pitch import ICASSP_2022_MODEL_PATH
    from basic_pitch.inference import predict

    _, _, notas = predict(caminho, ICASSP_2022_MODEL_PATH)
    return [{"inicio": round(float(inicio), 4), "fim": round(float(fim), 4), "midi": int(midi)}
            for inicio, fim, midi, *_ in notas if 0 <= midi <= 127 and fim > inicio]


def estimar_bpm(caminho, inicio):
    import librosa
    import numpy as np

    amostras, taxa = librosa.load(caminho, sr=22050, mono=True, offset=inicio, duration=45)
    if len(amostras) < taxa * 3:
        raise ValueError("Use pelo menos três segundos para estimar o BPM ou informe-o manualmente.")
    bpm, batidas = librosa.beat.beat_track(y=amostras, sr=taxa, trim=False)
    bpm = float(np.atleast_1d(bpm)[0])
    if len(batidas) < 3 or not 30 <= bpm <= 260:
        raise ValueError("O andamento ficou incerto. Informe o BPM manualmente.")
    return round(bpm, 1)


def montar_pacote(caminho, *, titulo, bpm, inicio, compassos, modelo="htdemucs_6s", solo=None):
    if not math.isfinite(inicio) or inicio < 0:
        raise ValueError("Informe um início válido.")
    if bpm is None:
        bpm = estimar_bpm(caminho, inicio)
    if not math.isfinite(bpm) or not 30 <= bpm <= 260:
        raise ValueError("Informe um BPM entre 30 e 260.")
    if not 1 <= compassos <= MAX_COMPASSOS:
        raise ValueError(f"Escolha de 1 a {MAX_COMPASSOS} compassos.")
    if modelo not in {"htdemucs", "htdemucs_6s"} or (solo is not None and solo not in PISTAS):
        raise ValueError("Modelo ou instrumento inválido.")
    duracao = compassos * 240 / bpm
    total = ler_duracao(caminho)
    if inicio + duracao > total + 0.08:
        raise ValueError(f"O trecho ultrapassa os {total:.2f} s do arquivo.")
    with tempfile.TemporaryDirectory(prefix="pulso-faixas-") as pasta:
        pasta = Path(pasta)
        trecho = pasta / "trecho.wav"
        rodar(["ffmpeg", "-v", "error", "-ss", str(inicio), "-i", str(caminho), "-t", str(duracao),
               "-vn", "-ar", "44100", "-ac", "2", str(trecho)])
        if solo:
            arquivos = [(solo, trecho)]
        else:
            rodar([sys.executable, "-m", "demucs", "-n", modelo, "--segment", "7",
                   "--out", str(pasta / "separado"), str(trecho)])
            saida = pasta / "separado" / modelo / trecho.stem
            arquivos = [(nome, saida / f"{nome}.wav") for nome in PISTAS if (saida / f"{nome}.wav").is_file()]
            if len(arquivos) != (6 if modelo == "htdemucs_6s" else 4):
                raise RuntimeError("O separador não produziu todas as pistas esperadas.")
        pistas = []
        for nome, arquivo in arquivos:
            rotulo, clave = PISTAS[nome]
            notas = transcrever_bateria(arquivo) if nome == "drums" else transcrever_alturas(arquivo)
            comprimido = pasta / f"{nome}.mp3"
            rodar(["ffmpeg", "-v", "error", "-i", str(arquivo), "-codec:a", "libmp3lame", "-b:a", "96k", str(comprimido)])
            audio = base64.b64encode(comprimido.read_bytes()).decode("ascii")
            pistas.append({"id": nome, "nome": rotulo, "clave": clave, "notas": notas, "audio": audio})
    return {"formato": "pulso-partitura-1", "titulo": titulo, "bpm": bpm, "compassos": compassos,
            "inicioOriginal": inicio, "duracao": duracao, "pistas": pistas, "modelo": solo or modelo}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audio", type=Path)
    parser.add_argument("--titulo")
    parser.add_argument("--bpm", type=float, help="Quando omitido, estima o andamento.")
    parser.add_argument("--inicio", type=float, default=0)
    parser.add_argument("--compassos", type=int, default=8)
    parser.add_argument("--modelo", choices=("htdemucs", "htdemucs_6s"), default="htdemucs_6s")
    parser.add_argument("--solo", choices=PISTAS, help="Transcreve um áudio que já está isolado.")
    parser.add_argument("--saida", type=Path, default=Path("estudo.pulso.json"))
    args = parser.parse_args()
    try:
        pacote = montar_pacote(args.audio, titulo=args.titulo or args.audio.stem,
                               bpm=args.bpm, inicio=args.inicio, compassos=args.compassos,
                               modelo=args.modelo, solo=args.solo)
        args.saida.write_text(json.dumps(pacote, ensure_ascii=False), encoding="utf-8")
    except (OSError, ValueError, RuntimeError, subprocess.TimeoutExpired, ImportError) as erro:
        parser.exit(1, f"Pulso: {erro}\n")
    print(f"Pacote gerado em {args.saida}")


if __name__ == "__main__":
    main()
