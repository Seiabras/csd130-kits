# Pulso — treino de ritmo

Protótipo pessoal para praticar com ou sem a Carlsbro CSD130. O [plano de produto](../docs/app-aprendizado-musical.md) reúne currículo, repertório e expansão para outros instrumentos.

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
