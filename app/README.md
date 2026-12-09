# Pulse — treino de ritmo

Protótipo pessoal para praticar com ou sem a Carlsbro CSD130. O [plano de produto](../docs/app-aprendizado-musical.md) reúne currículo, repertório e expansão para outros instrumentos.

## Navegação

**Início** recomenda a próxima lição ainda sem tentativa e mostra o andamento da trilha. **Trilha** organiza as dez lições jogáveis nas unidades Pulso e pausas, As peças do ritmo e Sua primeira batida. A partir da biblioteca pessoal, abrir **Praticar** leva à tela de lição já com o trecho escolhido. O progresso já guardado no navegador alimenta o Início.

Referências para a organização: [navegação pública do Yousician](https://support.yousician.com/hc/en-us/articles/201558312-How-to-navigate-in-Yousician) e [estrutura por missões](https://support.yousician.com/hc/en-us/articles/206930639-How-the-guitar-learning-path-works).

### Pista horizontal e unidades

A trilha apresenta as unidades numa faixa horizontal. Selecione uma unidade para abrir as lições daquele grupo. Na lição, a pista mantém as peças à esquerda enquanto o cursor acompanha a contagem e a música. Antes de começar, você pode deslizar para conferir os próximos compassos. Quando começa a contagem, o modo de execução prioriza a pista e mantém Parar perto dos pads. Círculo é bumbo, losango é caixa e X é chimbal. A recomendação no resultado abre o compasso indicado para treino com contagem. Use **Tela cheia** quando o navegador oferecer essa opção.

## Rodar no computador

Na raiz do repositório, execute:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory app
```

Abra [localhost:8000](http://localhost:8000/). Para testar no celular, use a versão HTTPS. Um endereço HTTP comum da rede local pode bloquear microfone e MIDI.

## Treinar sem bateria

Comece por **Ache o pulso** e depois pratique **Toque e deixe espaço**. Use o pad **Pulso**, a tecla **F** ou selecione o microfone para bater palmas com fone. Uma marca preenchida pede um toque e uma marca tracejada indica pausa. Se tocar no espaço de uma pausa, o app indica um toque extra no resultado. A trilha guarda o melhor resultado de cada lição neste navegador.

**Primeira batida** continua disponível com os três pads ou a bateria. A demonstração e a repetição usam o padrão da lição escolhida.

## Testar as entradas

| Entrada | Como testar | Resultado esperado |
| --- | --- | --- |
| Microfone | Ligue a saída da CSD130 a um amplificador. Aproxime o celular, ouça o acompanhamento por fone e toque peças isoladas. | O medidor reage e cada ataque incrementa o contador. A avaliação é por tempo. |
| Interface de áudio | Ligue a saída da CSD130 a uma interface reconhecida pelo navegador e escolha o dispositivo. | A mesma avaliação por tempo recebe a saída direta do módulo. |
| USB MIDI | Ligue a CSD130 por USB, teste a entrada em navegador compatível e confira a nota de cada peça. Use “Aprender a peça MIDI” para ajustar o mapa. | Nota e força aparecem. Bumbo ou caixa e chimbal simultâneos são avaliados separadamente. |
| Teclado | Use F para bumbo, J para caixa e K para chimbal. | Cada tecla acende e toca o pad correspondente. |
| Toque | Use os três pads, inclusive dois dedos simultâneos, na tela. | Os pads acendem, soam e registram os toques. |
| Comparação | No microfone ou na interface, ative “Conferir com USB MIDI” com o módulo conectado ao mesmo aparelho. | O resultado compara ataques e oferece os dados no diagnóstico JSON. |

O exemplo toca a batida com uma base original sintetizada. “Tocar junto” conta quatro tempos e avalia a execução. O resultado permite repetir um compasso dez BPM mais devagar. O botão de diagnóstico salva eventos e desvios, sem gravação de áudio.

Se os golpes sempre aparecerem deslocados, use o ajuste de atraso. Se houver golpes fantasmas, reduza a sensibilidade, isole a faixa no fone e teste novamente. O [mapa MIDI](../docs/mapa-de-notas.md) é a referência para conferir o módulo. Este protótipo avalia tempo pelo áudio e identifica a peça pelas entradas MIDI, teclado e toque.

## Importar e praticar uma música

Abra **Minhas músicas**, importe um MP3 ou WAV e escolha o trecho. Use o player para posicionar o primeiro tempo e marque-o com **Usar posição do áudio**. Informe o BPM ou toque repetidamente no botão de estimativa de andamento. O fim vem do primeiro tempo, do BPM e dos compassos escolhidos.

Edite os golpes por peça ou comece com **Preencher batida básica**. Use **Ouvir trecho com clique** para acertar a sincronia e **Salvar e praticar** para abrir a avaliação. Na prática, o seletor de BPM altera a velocidade da faixa. As notas tocadas podem ficar mais graves ou mais agudas ao alterar a velocidade.

O áudio e suas grades ficam no navegador. O backup exporta metadados, grades e progresso em JSON. Para recuperar em outro navegador, restaure o JSON e escolha **Reassociar áudio** na edição do trecho.

## Conferir a escuta sem bateria

Com fones, selecione **Microfone**, clique em **Testar entrada** e depois em **Calibrar com quatro palmas**. Fique dois segundos em silêncio e bata palmas espaçadas quando a tela indicar. Faça uma tentativa sem palmas para medir falsos ataques e outra de 16 tempos marcados em **Ache o pulso**. Repita com o acompanhamento pelo alto-falante para comparar o vazamento. Envie ou analise os JSONs do diagnóstico, que contêm eventos, sem gravação de áudio.

## Partituras e busca de músicas

Abra **Partitura de percussão** abaixo da grade de uma lição. **Partituras e pistas** reúne as claves de Sol, Fá e Dó em suas posições usuais e históricas, além de percussão, alterações de oitava, tablatura para guitarra em afinação padrão e notação numérica. Cada partitura pode ser baixada em MusicXML.

Na busca, digite música e artista. O botão do YouTube abre a busca de referência. O Wikimedia Commons pode retornar arquivos de áudio com a licença indicada. Abra a página do resultado para conferir a origem e, se estiver no Pulso local, use o próprio arquivo da busca para analisar. Para uma gravação pessoal, escolha o MP3, WAV, Ogg ou FLAC no computador.

### Separar e transcrever no computador

Instale Python 3.11 e FFmpeg (incluindo FFprobe). A versão publicada abre o pacote pronto. A separação e a transcrição rodam no computador que iniciou o motor local.

```sh
python3.11 -m venv .venv-pulso
source .venv-pulso/bin/activate
python -m pip install "torch==2.5.1" "torchaudio==2.5.1" --index-url https://download.pytorch.org/whl/cpu
python -m pip install "setuptools<81" "numpy<2" "demucs==4.0.1" "basic-pitch[onnx]==0.4.0"
python ferramentas/pulso_local.py
```

Abra [127.0.0.1:8000](http://127.0.0.1:8000/) no navegador do mesmo computador. Entre em **Partituras e pistas**, escolha o áudio, marque o primeiro tempo e informe a quantidade de compassos. O BPM é opcional, com estimativa quando em branco. Use quatro compassos para testar. Estimativa de andamento, alinhamento e partitura podem precisar de correção de ouvido. A primeira execução baixa os pesos de separação.

**Separar seis pistas** usa [Demucs](https://github.com/facebookresearch/demucs) para voz, baixo, bateria, guitarra, piano e outros. A opção de quatro agrupa guitarra e piano em outros. As pistas melódicas passam pelo [Basic Pitch](https://github.com/spotify/basic-pitch). O Pulso estima as peças de bateria a partir do espectro dos ataques e pode confundir peças ou fundir golpes simultâneos. A grade inicial quantiza em semicolcheias e usa 4/4. O seletor de velocidade altera também a altura do áudio.

Com o pacote pronto, **Praticar bateria neste trecho** abre até quatro compassos à frente da posição atual. O exercício simplifica bumbo, caixa e chimbal aos tempos e remonta o acompanhamento com as pistas restantes. Depois, selecione a partitura de uma pista, use **Solo** para ouvi-la ou **Silenciar** para tocar por cima das outras. Baixe o pacote para levá-lo ao outro aparelho e abra-o em **Partituras e pistas** na versão publicada. O pacote contém o áudio separado, por isso o tamanho depende da duração. O áudio analisado permanece local.

Para gerar direto pelo terminal:

```sh
python ferramentas/transcrever.py "minha-faixa.wav" --bpm 120 --inicio 0 --compassos 4 --saida estudo.pulso.json
```

Os glifos musicais são da Noto Music. Consulte a [licença da fonte](LICENSE-NOTO-MUSIC.md).
