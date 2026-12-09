#!/usr/bin/env python3
"""Serve o Pulso e o motor local de análise exclusivamente na máquina deste usuário."""

import argparse
import functools
import json
import shutil
import subprocess
import tempfile
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from transcrever import montar_pacote

APP = Path(__file__).resolve().parents[1] / "app"
EM_ANALISE = threading.Lock()
MAX_BYTES = 100 * 1024 * 1024


class PulsoLocal(SimpleHTTPRequestHandler):
    def json(self, codigo, dados):
        bruto = json.dumps(dados, ensure_ascii=False).encode()
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(bruto)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(bruto)

    def do_GET(self):
        if self.path == "/api/pulso/status":
            self.json(200, {"local": True})
        else:
            super().do_GET()

    def do_POST(self):
        destino = urlparse(self.path)
        if destino.path != "/api/pulso/analisar":
            self.json(404, {"erro": "Rota desconhecida."})
            return
        host = self.headers.get("Host")
        port = self.server.server_port
        hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
        if host not in hosts or self.headers.get("Origin") != f"http://{host}":
            self.json(403, {"erro": "Abra a página pelo endereço local do Pulso."})
            return
        try:
            tamanho = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            tamanho = 0
        if not 0 < tamanho <= MAX_BYTES:
            self.json(413, {"erro": "Escolha um arquivo de até 100 MB."})
            return
        if not EM_ANALISE.acquire(blocking=False):
            self.json(409, {"erro": "Já há uma análise em andamento neste computador."})
            return
        try:
            params = parse_qs(destino.query)
            def valor(chave, padrao):
                return params.get(chave, [padrao])[0]
            with tempfile.TemporaryDirectory(prefix="pulso-upload-") as pasta:
                audio = Path(pasta) / "entrada"
                with audio.open("wb") as arquivo:
                    restante = tamanho
                    while restante:
                        bloco = self.rfile.read(min(restante, 64 * 1024))
                        if not bloco:
                            raise ValueError("Envio de áudio interrompido.")
                        arquivo.write(bloco)
                        restante -= len(bloco)
                pacote = montar_pacote(audio, titulo=valor("titulo", "Minha faixa")[:150], bpm=float(valor("bpm", "")) if valor("bpm", "") else None,
                                       inicio=float(valor("inicio", "0")), compassos=int(valor("compassos", "8")),
                                       modelo=valor("modelo", "htdemucs_6s"), solo=valor("solo", "") or None)
            self.json(200, pacote)
        except (OSError, ValueError, RuntimeError, ImportError, subprocess.TimeoutExpired) as erro:
            self.json(422, {"erro": str(erro)})
        finally:
            EM_ANALISE.release()


if __name__ == "__main__":
    argumentos = argparse.ArgumentParser(description=__doc__)
    argumentos.add_argument("--porta", type=int, default=8000)
    opcoes = argumentos.parse_args()
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        argumentos.exit(1, "Instale FFmpeg e FFprobe no computador.\n")
    servidor = ThreadingHTTPServer(("127.0.0.1", opcoes.porta), functools.partial(PulsoLocal, directory=str(APP)))
    print(f"Pulso local em http://127.0.0.1:{servidor.server_port}/", flush=True)
    servidor.serve_forever()
