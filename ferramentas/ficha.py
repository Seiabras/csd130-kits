#!/usr/bin/env python3
"""Gera a ficha de digitação de um kit da Carlsbro CSD130 a partir do arquivo .toml.

Uso:
    python3 ferramentas/ficha.py kits/exemplo-rock.toml     # mostra a ficha
    python3 ferramentas/ficha.py --todas                     # grava fichas/<kit>.md de todos os kits

A ficha segue a ordem dos botões do módulo: escolher o USER com KIT, uma passada por pad para o som, outra para o
volume, outra para o pan e outra para a afinação, e o SAVE em dois apertos no fim. Os limites vêm do manual (págs. 19
e 20); os nomes dos botões e a ordem do SAVE são os do painel, conferidos em 07/12/2026 (ver docs/csd130.md).
"""

import sys
import tomllib
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent

# Os pads da CSD130, na ordem em que a ficha os lista (manual, págs. 3 a 10).
PADS = [
    ("kick", "Bumbo (kick)"),
    ("caixa", "Caixa (snare)"),
    ("aro", "Aro da caixa (rim)"),
    ("tom1", "Tom 1"),
    ("tom2", "Tom 2"),
    ("tom3", "Tom 3 (surdo)"),
    ("chimbal", "Chimbal (hi-hat)"),
    ("ataque", "Prato de ataque (crash)"),
    ("conducao", "Prato de condução (ride)"),
]

LIMITES = {
    "som": (1, 250),
    "volume": (0, 32),
    "pan": (-8, 8),
    "afinacao": (-2, 2),
}

# O aro manda nota própria (37) e tem som próprio no kit (conferido em 23/11/2026); fica opcional para kits antigos.
OPCIONAIS = {"aro"}

USER_MAX = 10  # o manual diz 10 na pág. 20 e 15 na pág. 28; o módulo mostra U01 a U10 (conferido em 07/12/2026)

# O chimbal tem um som por posição do pedal (conferido em 07/12/2026). `som` é o do pedal pisado (fechado); as outras
# posições são opcionais no .toml. Volume, pan e afinação também mudam por posição: a ficha manda repetir em todas.
CHIMBAL_POSICOES = [
    ("som", "pedal pisado (fechado)"),
    ("som_meio", "pedal pisado até a metade (meio aberto)"),
    ("som_aberto", "pedal solto (aberto)"),
    ("som_pedal", "só pisar no pedal, sem bater"),
]


def carregar_sons():
    sons = {}
    for linha in (RAIZ / "dados" / "sons.tsv").read_text().splitlines()[1:]:
        numero, grupo, nome, _ = (linha.split("\t") + [""])[:4]
        sons[int(numero)] = f"{nome} ({grupo})"
    return sons


def validar(kit, arquivo):
    erros = []
    user = kit.get("user")
    if not isinstance(user, int) or not 1 <= user <= USER_MAX:
        erros.append(f"user deve ir de 1 a {USER_MAX}, veio {user!r}")
    pads = kit.get("pads", {})
    for chave, _ in PADS:
        pad = pads.get(chave)
        if pad is None and chave in OPCIONAIS:
            continue
        if pad is None:
            erros.append(f"falta o pad [pads.{chave}]")
            continue
        for campo, (menor, maior) in LIMITES.items():
            valor = pad.get(campo, 0 if campo in ("pan", "afinacao") else None)
            if not isinstance(valor, int) or not menor <= valor <= maior:
                erros.append(f"pads.{chave}.{campo} deve ir de {menor} a {maior}, veio {valor!r}")
        if chave == "chimbal":
            for campo, _ in CHIMBAL_POSICOES[1:]:
                valor = pad.get(campo)
                if valor is not None and (not isinstance(valor, int) or not 1 <= valor <= 250):
                    erros.append(f"pads.chimbal.{campo} deve ir de 1 a 250, veio {valor!r}")
    extras = set(pads) - {c for c, _ in PADS}
    if extras:
        erros.append(f"pads que a CSD130 não tem: {', '.join(sorted(extras))}")
    if erros:
        sys.exit(f"{arquivo}:\n  - " + "\n  - ".join(erros))


def sinal(valor):
    return f"+{valor}" if valor > 0 else str(valor)


def nome_som(sons, numero):
    return f"{numero:03d} {sons.get(numero, '(nome a conferir)')}"


def ficha(arquivo):
    kit = tomllib.loads(Path(arquivo).read_text())
    validar(kit, arquivo)
    sons = carregar_sons()
    pads = kit["pads"]
    user = kit["user"]
    presentes = [(c, n) for c, n in PADS if c in pads]
    linhas = [f"# Ficha: {kit.get('nome', Path(arquivo).stem)} (USER{user:02d})", ""]
    if kit.get("descricao"):
        linhas += [kit["descricao"], ""]
    if kit.get("referencias"):
        linhas += ["Músicas de referência: " + "; ".join(kit["referencias"]) + ".", ""]

    linhas += [
        "## Resumo",
        "",
        "| Pad | Som | Volume | Pan | Afinação |",
        "|---|---|---|---|---|",
    ]
    for chave, nome in presentes:
        p = pads[chave]
        som = nome_som(sons, p["som"])
        if chave == "chimbal":
            extras = [(c, d) for c, d in CHIMBAL_POSICOES[1:] if c in p]
            if extras:
                curtos = {"som_meio": "meio aberto", "som_aberto": "aberto", "som_pedal": "pedal"}
                som = f"fechado {som}; " + "; ".join(f"{curtos[c]} {nome_som(sons, p[c])}" for c, _ in extras)
        linhas.append(
            f"| {nome} | {som} | {p['volume']} | {sinal(p.get('pan', 0))} | {sinal(p.get('afinacao', 0))} |"
        )
    linhas += ["", f"Reverb: {'ligado' if kit.get('reverb', False) else 'desligado'}.", ""]

    reverb = "ligado" if kit.get("reverb", False) else "desligado"
    chimbal = pads.get("chimbal", {})
    todas = " (nas 4 posições do pedal)"

    def passada(campo, formato):
        itens = []
        for c, nome in presentes:
            itens.append(f"   - {nome}{todas if c == 'chimbal' else ''}: **{formato(pads[c].get(campo, 0))}**")
        return itens

    linhas += [
        "## Digitação no módulo",
        "",
        "Botões do painel: **KIT**, **VOICE**, **DATA ▲▼**, **SAVE**. Até o SAVE, as mudanças ficam só na memória:",
        "trocar de kit ou faltar luz antes dele perde tudo.",
        "",
        f"1. Apertar **KIT** (aparece o número do kit) e, com **DATA**, ir até **U{user:02d}**.",
        "2. **VOICE** uma vez (som). Para cada pad: bater nele e acertar com **DATA** (segurar anda rápido):",
    ]
    for c, nome in presentes:
        if c != "chimbal":
            linhas.append(f"   - {nome}: **{pads[c]['som']:03d}**")
            continue
        linhas.append(f"   - {nome}, um som por posição do pedal (bater com o pedal na posição e acertar):")
        for campo, descricao in CHIMBAL_POSICOES:
            if campo in chimbal:
                linhas.append(f"     - {descricao}: **{chimbal[campo]:03d}**")
            else:
                linhas.append(f"     - {descricao}: a escolher de ouvido (ver `dados/sons.tsv`, grupo hi-hat)")
    linhas.append("3. **VOICE** de novo (aparece L, volume). Bater e acertar:")
    linhas += passada("volume", str)
    linhas.append("4. **VOICE** de novo (aparece P, pan). Bater e acertar:")
    linhas += passada("pan", sinal)
    linhas.append("5. **VOICE** de novo (aparece t, afinação). Bater e acertar:")
    linhas += passada("afinacao", sinal)
    linhas += [
        f"6. **SAVE** (o número pisca), conferir **U{user:02d}** com **DATA** e **SAVE** de novo (o número para de "
        "piscar).",
        f"7. Reverb **{reverb}**: apertar **KIT** duas vezes (aparece “r on” ou “r of”) e acertar com **DATA**. Se "
        "mudou, repetir o passo 6.",
        f"8. Conferir: **KIT**, ir a outro kit e voltar ao U{user:02d}; **VOICE** e bater na caixa: tem de aparecer "
        f"**{pads['caixa']['som']:03d}**.",
        "",
    ]

    comp = kit.get("computador")
    if comp:
        linhas += ["## Modo computador", "", f"Kit: {comp.get('kit', 'a definir')}."]
        if comp.get("notas"):
            linhas.append(comp["notas"])
        linhas.append("")
    return "\n".join(linhas)


def main():
    if sys.argv[1:] == ["--todas"]:
        indice = [
            "# Fichas",
            "",
            "Uma ficha por kit, geradas por `ferramentas/ficha.py --todas` a partir de `kits/`. Não editar à mão.",
            "",
            "| USER | Kit | Reverb | Ficha |",
            "|---|---|---|---|",
        ]
        usados = {}
        for arquivo in sorted((RAIZ / "kits").glob("*.toml")):
            if arquivo.stem == "modelo":
                continue
            kit = tomllib.loads(arquivo.read_text())
            if kit.get("user") in usados:
                sys.exit(f"{arquivo.name} e {usados[kit['user']]} usam o mesmo USER{kit['user']:02d}")
            usados[kit.get("user")] = arquivo.name
            destino = RAIZ / "fichas" / f"{arquivo.stem}.md"
            destino.write_text(ficha(arquivo))
            indice.append(
                f"| {kit['user']:02d} | {kit.get('nome', arquivo.stem)} | {'sim' if kit.get('reverb') else 'não'} "
                f"| [{destino.name}]({destino.name}) |"
            )
            print(f"{destino.relative_to(RAIZ)}")
        (RAIZ / "fichas" / "README.md").write_text("\n".join(indice) + "\n")
    elif len(sys.argv) == 2:
        print(ficha(sys.argv[1]))
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
