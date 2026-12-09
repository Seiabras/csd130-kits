# Pulso — referência de experiência para bateria

Análise do comportamento público do Yousician e especificação para a primeira experiência completa de bateria no Pulso. A referência é o ciclo inteiro de estudo: encontrar a próxima lição, ouvir, praticar um trecho, tocar com acompanhamento, receber feedback e retomar do ponto difícil. A interface e as aulas do Pulso terão identidade, layout, textos e arranjos próprios.

Complementa o [plano de produto](app-aprendizado-musical.md) e a [lista de próximos passos](pulso-backlog.md).

## O que o Yousician faz e como aplicar à bateria

| Comportamento documentado | Decisão para o Pulso |
| --- | --- |
| A tela inicial dá acesso à sessão diária e à continuação da trilha. A trilha do violão permite explorar missões, que agrupam exercícios, tutoriais e músicas. | **Hoje** abre na próxima atividade recomendada. **Trilha** mostra as habilidades em sequência e permite voltar ou explorar. **Músicas** dá acesso direto aos arranjos pessoais. |
| Na música, há modos **Practice** e **Play**. Practice oferece desaceleração, repetição de trechos, metrônomo, demonstração e, conforme o instrumento, ajuste automático de velocidade e repetição com contagem. | **Demonstrar** apresenta o som. **Praticar** permite marcar e repetir um trecho em andamento livre. **Tocar junto** roda uma tentativa contínua com metas e guarda aquele resultado. |
| A prática orienta isolar passagens difíceis, juntar seções e tocar a música inteira depois. | Cada lição começa com um padrão de um ou dois compassos. A primeira missão junta as partes em quatro compassos com uma faixa. A rodada de oito compassos vem como progressão. |
| O resultado permite repetir, praticar o trecho, continuar e acompanhar a melhor tentativa. | Mostrar uma correção que o aluno possa executar imediatamente, com atalho para abrir a mesma passagem em prática. Guardar o melhor resultado ligado à habilidade, à entrada e ao andamento. |
| Os ajustes incluem atividade da entrada, calibração de atraso, opções de notação e recursos de legibilidade. | O teste de som é curto e feito por entrada. Pauta, grade e feedback usam altura, símbolo e texto além de cor. O relógio de áudio é comum às duas visualizações. |
| O repertório pode ter várias versões de uma música por instrumento e dificuldade. | Uma música pode ter batida básica, groove completo e versão com viradas. A versão e o trecho têm identificadores próprios. |

Fontes de comportamento: [navegação](https://support.yousician.com/hc/en-us/articles/201558312-How-to-navigate-in-Yousician), [trilha de violão](https://support.yousician.com/hc/en-us/articles/206930639-How-the-guitar-learning-path-works), [prática e execução](https://support.yousician.com/hc/en-us/articles/201558362-Practice-and-Play-modes-in-guitar), [prática por partes](https://support.yousician.com/hc/en-us/articles/206912609-The-best-way-to-practice-guitar), [resultado e pontuação](https://support.yousician.com/hc/en-us/articles/208014795-Song-scoring-and-leaderboards), [ajustes](https://support.yousician.com/hc/en-us/articles/203751452-Game-tab) e [repertório com arranjos](https://yousician.com/songs).

Para bateria, o Melodics serve de referência direta para loop, modo de espera e distinção de adiantado, atrasado e ausente. O Drumeo serve de referência para a ordem pedagógica da primeira batida, da primeira virada e da leitura de bateria. O modo de espera no Pulso entra como exercício de localização das peças e só é habilitado quando a entrada identifica a peça com confiança.

[Melodics — prática](https://support.melodics.com/en/articles/6777027-practice-mode) · [Melodics — visualização e contraste](https://support.melodics.com/en/articles/6777096-melodics-app-settings) · [Melodics — calibração acústica](https://support.melodics.com/en/articles/8641253-calibrating-your-acoustic-drums) · [Drumeo — primeiros exercícios](https://www.drumeo.com/teach-a-beginner)

## Projeto das telas

| Tela | O que a pessoa vê e faz |
| --- | --- |
| Hoje | Instrumento ativo, próxima atividade e botão **Continuar**. Abaixo, a última habilidade que precisa de revisão. |
| Trilha | Unidades e lições agrupadas por habilidade. Cada lição informa quanto dura, quais peças usa e qual música ou batida prepara. |
| Música ou lição | Escolha do arranjo e da seção. A primeira ação é **Ouvir**, seguida de **Praticar** e **Tocar junto**. Partitura e pistas de apoio ficam acessíveis no mesmo lugar. |
| Prática | Grade plana por peça, com bumbo, caixa e chimbal identificados, e cursor que percorre a medida. A indicação do pulso permanece junto aos controles. Loop por compasso, BPM e volume da referência e do acompanhamento ficam na faixa inferior. |
| Resultado | Compasso com o problema destacado, peça ou tempo e rótulos como **Adiantou**, **Atrasou** ou **Faltou**. A ação principal abre a passagem com um toque. |

No celular, os nomes das peças ficam fixos à esquerda, a área de música mostra o compasso atual e o seguinte, e os comandos de sessão ficam ao alcance do polegar. No computador, a mesma tela mostra uma faixa maior de compassos e usa a largura extra para deixar a partitura e o acompanhamento visíveis. O modo por microfone continua completo no celular sem depender de computador. O projeto segue a identidade escura já usada no Pulso, com sinais por peça e estados de avaliação identificáveis por texto e símbolo.

## Primeira missão completa — Primeira batida indie

1. **Preparar.** Escolher toque, teclado, microfone ou MIDI. A tela diz o que a entrada consegue avaliar. Por MIDI, testar bumbo, caixa e chimbal antes da tentativa.
2. **Ouvir.** Tocar dois compassos da batida simplificada a 70 BPM. A grade e a pauta mostram a mesma sequência. O chimbal marca os quatro tempos, o bumbo entra no 1 e no 3 e a caixa no 2 e no 4.
3. **Praticar.** Tocar quatro compassos a 55 BPM, primeiro com bumbo e caixa, depois com chimbal. Permitir repetir um compasso ou um intervalo de compassos. Todo reinício tem um compasso de entrada e limpa os acertos da volta anterior.
4. **Tocar junto.** Executar quatro compassos no andamento escolhido com acompanhamento indie original. Os alvos passam no tempo da música. A tela marca os eventos conforme a execução chega. Quando o áudio fornece apenas pulso, a lição avalia ataques no tempo.
5. **Revisar.** Mostrar o ponto mais difícil, recomendar uma ação concreta e oferecer **Repetir trecho**. Exemplo: “Compasso 3, tempo 4: a caixa entrou 92 ms cedo. Pratique os compassos 3 e 4 a 55 BPM.”
6. **Transferir.** Aplicar a mesma habilidade a um trecho pessoal preparado de “Do I Wanna Know?” ou “Sweater Weather” quando houver áudio e grade alinhados. O primeiro desafio continua reproduzível com a faixa original do Pulso.

O ciclo tem três estados de sessão: **Demonstrar**, **Praticar** e **Tocar junto**. A demonstração toca a referência; a prática permite loop e muda andamento; tocar junto guarda o resultado de uma execução contínua. A primeira versão usa andamento manual. O automático pode entrar depois, sugerindo um aumento de 5 BPM depois de duas voltas com pelo menos 85% no tempo, sem ultrapassar o andamento-alvo. Esses valores são parâmetros de teste do Pulso.

## Como a avaliação deve funcionar

- **Um relógio musical.** Agenda clique, backing, cursor e alvos no relógio de áudio. Converte timestamps de toque, MIDI e microfone para a mesma referência. A renderização pode atrasar um quadro sem alterar a pontuação.
- **Um golpe por alvo.** Usa o alvo temporal elegível mais próximo para aquela entrada. Fecha o alvo anterior quando sua janela termina. Dois pads via MIDI no mesmo instante podem cumprir dois alvos. Um ataque detectado pelo microfone cumpre um alvo de pulso, mesmo quando a partitura prevê duas peças.
- **Janela por subdivisão.** Começar com ±75 ms no tempo e ±150 ms de associação em padrões lentos. Reduzir a janela a, no máximo, 45% da distância ao alvo temporal vizinho da mesma pista de avaliação. Alvos simultâneos por peça conservam janelas independentes. A distância é entre alvos reais, inclusive em contratempos, e desconsidera o duplicado simultâneo quando a entrada só mede pulso.
- **Explicação sem ambiguidade.** Na entrada por peça, um golpe numa peça diferente dentro da janela pode aparecer como “peça trocada” quando há um único alvo compatível e sem golpe correto. Casos ambíguos mantêm “faltou” e “extra”. No microfone com baixa confiança ou entrada ruim, mostrar “entrada instável” ou “sem avaliação por peça”.
- **Progresso comparável.** O resultado registra versão da lição, trecho, BPM, modalidade de avaliação, alvos no tempo, desvios, faltas e extras. Treinos em loop podem indicar melhora, enquanto o melhor resultado da tentativa contínua é guardado por habilidade e modalidade. Começar com 80% no tempo em duas tentativas no BPM-alvo como critério provisório de domínio.
- **CSD130.** Usar a [tabela de notas medida](mapa-de-notas.md) e o aprendizado de pads. A caixa e o aro têm notas distintas; os pratos medidos divergem do padrão GM. Bumbo e posições do pedal do chimbal precisam de confirmação no módulo. Preservar nota, força e mensagem de controle para o diagnóstico. A calibração compara áudio e USB MIDI capturados na mesma tomada para estimar o deslocamento do aparelho.

## Situação do Pulso e ordem de implementação

| Ordem | O que existe | O que a entrega acrescenta |
| --- | --- | --- |
| 1. Sessão de prática | Demonstração, tentativa de quatro compassos, BPM selecionável e repetição de um compasso após o resultado. | Separar os modos, selecionar loop de 1 a 4 compassos na tela, reiniciar com contagem e manter controles de velocidade e mixagem no mesmo lugar. |
| 2. Execução e feedback ao vivo | Cursor por tempo, diagnóstico depois da execução, MIDI e microfone. | Renderizar resultado enquanto o tempo passa e marcar atraso, adiantamento, falta e extra. Fazer a janela funcionar com colcheias e semicolcheias antes das viradas. |
| 3. Trilha e volta ao trecho | Lições existentes, melhor resultado local e régua por compasso. | Montar a missão completa com progressão por habilidade, encaminhar a passagem problemática para o loop e guardar o andamento e a entrada com o resultado. |
| 4. Repertório tocável | Biblioteca pessoal, editor de grade, leitor de partituras e mixer de pistas transcritas. | Colocar **Praticar bateria** no trecho revisado. Abrir a grade no avaliador e usar o acompanhamento com a pista de bateria silenciada, se estiver disponível. |
| 5. Instrumento real | Mapa MIDI inicial e diagnóstico comparativo. | Validar latência e captação no celular e na CSD130. Acrescentar reconhecimento por peça no microfone conforme os ensaios confirmarem a qualidade. |

Pontes no código: [sessão e entradas](../app/app.mjs), [avaliação atual](../app/pulso.mjs), [grade de trechos](../app/biblioteca.mjs), [mixer e transcrições](../app/estudo.mjs) e [partitura](../app/partitura.mjs).

### Critérios de aceite da primeira entrega

- Repetir os compassos 2 e 3 três vezes a 55 BPM, com contagem idêntica antes de cada volta e sem acumular atraso audível.
- Pausar no meio de uma volta, voltar e retomar no começo desse mesmo intervalo.
- Ver o mesmo padrão na grade e na pauta em clave de percussão. Em 4/4 a 70 BPM, quatro compassos duram aproximadamente 13,714 s, além da contagem.
- Associar bumbo e chimbal simultâneos a dois alvos com MIDI ou pads e a um alvo no modo pulso do microfone.
- Em um trecho com ataques próximos e uma pausa, testar golpe adiantado, atrasado, ausente, extra e peça trocada, sem reutilizar um golpe.
- Abrir o compasso sugerido a partir do resultado, com o trecho e BPM indicados. Em retrato, pausar ou trocar BPM com os controles visíveis.
- Fazer pelo menos uma rodada manual com toque ou teclado e uma com microfone ou MIDI real. Usar o diagnóstico para registrar o que ainda falta medir na CSD130.

## Instrumentos depois da bateria

O catálogo de referência inclui **violão/guitarra, piano/teclado, baixo, ukulele e canto**. O catálogo planejado do Pulso inclui essas famílias e novas trilhas, começando pela **bateria**. Depois da validação da primeira missão, piano/teclado é a próxima candidata técnica por poder testar notas múltiplas via MIDI. Sopros, violino, violoncelo e outras percussões entram com seus próprios exercícios, escuta e critérios de avaliação. Trilha, player, loop, partitura e revisão podem ser compartilhados. O que muda é o evento musical esperado e o que a entrada permite medir.

[Yousician — instrumentos documentados](https://yousician.com/songs) · [Pulso — critérios para novos instrumentos](app-aprendizado-musical.md#meta-de-produto-para-v%C3%A1rios-instrumentos)

## Construção das lições guiadas

As oito capturas fornecidas mostram telas de início, trilha e catálogo. Elas ajudam a separar a navegação por missão do espaço de tocar. O interior da lição foi estudado com os guias públicos de prática. O Yousician documenta demonstração, seleção do trecho, ajuste de andamento e contagem antes do loop. O Melodics descreve uma sequência de ouvir, dividir, desacelerar, avaliar e repetir. Para bateria, a primeira atividade apresenta pulso e um gesto simples antes da combinação das peças. [Yousician — modos de prática e execução](https://support.yousician.com/hc/en-us/articles/201558362-Practice-and-Play-modes-in-guitar) · [Melodics — como estudar uma lição](https://support.melodics.com/en/articles/8051176-the-melodics-approach) · [Drumeo — como ensinar iniciantes](https://www.drumeo.com/teach-a-beginner)

| Etapa | Ação do aluno | O que a tela precisa mostrar |
| --- | --- | --- |
| Ouvir | Acompanhar um exemplo de até dois compassos. | Objetivo em uma frase, marcação dos tempos e nome das peças que entram. |
| Praticar | Tocar um ou dois compassos mais devagar, em duas voltas. | Seletor do trecho e BPM, contagem antes de cada volta e retorno imediato do golpe recebido. |
| Tocar junto | Executar o trecho inteiro com acompanhamento. | Marcação atual, uma ação para parar, depois resumo e atalho ao compasso sugerido. |

A primeira lição começa em 70 BPM na demonstração e 55 BPM na prática. O aluno pode pular para uma etapa conhecida. A configuração de entrada, o som e a partitura ficam em seções expansíveis junto da lição. O resultado da prática descreve a última volta. A tentativa contínua registra o resultado no progresso. Quando a entrada só mede pulso, a régua continua avaliando ataques e tempo.

A nova estrutura usa as sete lições existentes e os trechos pessoais. A primeira rodada de validação cobre a contagem, a mudança de etapas, a repetição do trecho e o atalho do resultado. A legibilidade e a precisão de captação ainda precisam ser verificadas no celular tocando com a CSD130.
