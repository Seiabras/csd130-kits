# App pessoal de aprendizado musical

## Objetivo

Criar um app em português para aprender instrumentos com lições curtas, prática guiada por músicas e correção imediata. Começar pela bateria eletrônica Carlsbro CSD130. O celular é a porta de entrada e usa o microfone para escutar o instrumento. A mesma trilha roda no computador. Sopros e cordas entram em etapas futuras.

A meta da primeira sessão é tocar uma batida completa por quatro compassos com acompanhamento e entender qual trecho praticar de novo. O progresso guarda habilidades demonstradas, como manter o pulso, coordenar bumbo e caixa ou voltar ao ritmo após uma virada.

## Celular, computador e instrumentos

| Modo | Como funciona |
| --- | --- |
| Celular sozinho | Abre a lição, toca a contagem e a faixa, capta o instrumento e mostra o resultado. É o primeiro modo a validar no Android. |
| Computador sozinho | Abre a mesma trilha em tela maior. Pode usar microfone ou MIDI quando disponível. |
| Celular com computador | O celular ouve e avalia. O computador pareado mostra a partitura, o compasso atual e o resultado. Durante a sessão, o celular mantém a referência de tempo e envia eventos de progresso e avaliação. |
| Sem instrumento | Pads na tela ou teclado do computador para praticar pulso e sequência. A própria lição orienta a passagem para mãos e pés na bateria real. |

A primeira versão pode ser uma web app responsiva com HTTPS, permissão de microfone e processamento de áudio no aparelho. Usar o relógio de áudio para agendar o clique e medir os eventos detectados. Testar a latência no celular e no navegador usados na prática. Web MIDI é uma opção onde houver suporte. O pareamento pode transmitir os eventos já avaliados e deixar a gravação no aparelho.

Referências técnicas: [getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia), [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet) e [Web MIDI](https://developer.mozilla.org/en-US/docs/Web/API/Web_MIDI_API).

## Trilha de bateria

Proposta inicial de 12 lições em três unidades.

| Unidade | Conteúdo | Desafio |
| --- | --- | --- |
| Pulso e pausas | Contagem de quatro, acompanhar o clique, reconhecer e respeitar pausas, tocar a caixa nos tempos 2 e 4. | Manter o pulso de um padrão curto com pausas. |
| Primeira batida | Bumbo no 1 e 3, caixa no 2 e 4, chimbal nos quatro tempos. Aprender as partes separadas e juntar aos poucos. | Tocar quatro compassos com uma faixa. |
| Primeira virada | Isolar a virada, praticar a entrada e voltar à batida no tempo 1. | Tocar uma sequência de batida, virada e retorno com acompanhamento. |

A primeira sessão mostra uma prévia da batida completa em andamento lento. A trilha depois desenvolve cada habilidade.

- **Praticar** oferece demonstração, contagem de entrada, metrônomo, andamento ajustável e repetição de um ou mais compassos. Demonstrações curtas ajudam com baquetas, postura e coordenação de mãos e pés.
- **Tocar junto** avalia uma execução com a faixa, começando por um trecho e chegando a seções completas.
- **Resultado** marca golpes adiantados, no tempo, atrasados, ausentes ou extras. Quando houver identificação confiável da peça, também indica peça trocada. Exemplo de correção — “A caixa entrou cedo no tempo 4. Repita esse compasso mais devagar.”
- **Revisão** recupera os exercícios em que houve mais dificuldade e propõe uma nova tentativa.

## Repertório pessoal

O catálogo deve aceitar músicas de qualquer gênero. Indie rock e rock alternativo têm prioridade, com The Neighbourhood e Arctic Monkeys como referências centrais. Depois entram, entre outros, pop, funk, reggae, metal, samba, baião e bossa nova.

| Faixa | Uso na trilha |
| --- | --- |
| Arctic Monkeys — Do I Wanna Know? | Primeira batida simplificada, com foco em bumbo, caixa e constância sobre o riff. A ficha do kit da CSD130 está no índice do repositório. [Arranjo iniciante](https://tomplay.com/drums-sheet-music/arctic-monkeys/do-i-wanna-know-beginner-level-drums-score) |
| The Neighbourhood — Sweater Weather | Aprender a batida do refrão, sustentá-la por oito compassos e praticar a transição para a próxima seção. Já tem ficha de kit. [Exercícios por trecho](https://supersimpledrum.com/songs/sweater-weather-the-neighbourhood/practice) |
| Arctic Monkeys — 505 | Treinar entrada, estabilidade e mudança de intensidade. [Catálogo de partituras](https://supersimpledrum.com/artists/arctic-monkeys) |
| Arctic Monkeys — R U Mine? | Desafio posterior de introdução, transições e viradas. [Matt Helders demonstra a parte de bateria](https://www.youtube.com/watch?v=T-gyazaof8s) |

O [índice de kits](../fichas/README.md) já traz outras candidatas para variar o repertório, como Boys Don't Cry, Believer, Yellow, Zombie, Smells Like Teen Spirit e Where Is My Mind?.

O app é de uso pessoal. A ideia é importar um arquivo de áudio do próprio dispositivo e criar exercícios para qualquer faixa escolhida pelo usuário. O exercício guarda o ponto de entrada, o trecho, o andamento ou mapa de tempos e os golpes esperados. O áudio fica local, fora do Git e da distribuição do app. Para o primeiro teste, uma faixa original curta de indie rock permite controlar a contagem e as batidas esperadas. A importação de faixas pessoais usa o mesmo exercício depois.

## Escuta na Carlsbro CSD130

| Configuração | Entrada para avaliação |
| --- | --- |
| Módulo com amplificador | Microfone do celular perto da saída sonora da bateria. Fazer teste de sinal, depois tocar cada peça isolada para calibrar. Ouvir a faixa por fones separados do amplificador. |
| Módulo somente no fone | USB MIDI ou áudio direto, se o aparelho e a interface aceitarem a conexão. O microfone no ambiente capta principalmente as baquetas nos pads, então esse modo precisa de avaliação própria. |
| Teste comparativo | Capturar a mesma execução por microfone e USB MIDI. Alinhar os registros antes de comparar o tempo e a identificação dos golpes. |

A CSD130 transmite MIDI pelo USB no canal 10 e tem saídas de fone e de áudio L/mono e R. O [guia do módulo](csd130.md) documenta o USB e as saídas. Usar o [mapa de notas medido](mapa-de-notas.md), que registra diferenças nos pratos em relação ao General MIDI. Conferir os eventos do bumbo, do chimbal fechado e do pedal no módulo. No computador, o [leitor de pads](../ferramentas/ler-pads.sh) já ajuda a observar notas, força e mensagens de controle.

O primeiro protótipo procura **quando** houve um golpe. Em seguida tenta identificar **qual peça** soou. Validar bumbo, caixa e chimbal isolados, depois bumbo com chimbal e caixa com chimbal. Repetir com golpes fortes e fracos, mais de um kit do módulo e acompanhamento no fone. Registrar golpes perdidos, falsos acertos, confusões entre peças e desvio de tempo em relação ao MIDI. Quando só o momento do golpe for confiável, mostrar a correção de ritmo.

## Expansão para sopros e cordas

| Família | Primeiros exercícios | Evolução |
| --- | --- | --- |
| Bateria | Pulso, momento do golpe e sequência | Peças simultâneas, acentos, coordenação e viradas |
| Sopros | Nota tocada, início, duração e afinação de uma nota por vez | Frases, articulação e dinâmica |
| Cordas | Notas isoladas, afinação e ritmo | Acordes e reconhecimento de notas simultâneas |

Reaproveitar a trilha, a contagem, o metrônomo, a reprodução, a repetição e o progresso. Cada instrumento define quais eventos espera e o que consegue avaliar. A detecção de notas simultâneas nas cordas é uma etapa própria, depois da validação de notas isoladas.

## Referências de produto

| Referência | O que aproveitar |
| --- | --- |
| [Duolingo Music](https://blog.duolingo.com/pt/curso-de-musica-duolingo/) | Exercícios curtos e ativos de escuta, leitura e ritmo, com prática na tela. |
| [Musixe](https://musixe.com/) | Cursos em português para vários instrumentos e demonstrações de técnica em aulas curtas. |
| [tonestro](https://www.tonestro.com/help/how-does-tonestro-hear-me-play/) | Microfone como entrada principal e indicação de nota, afinação e momento do erro. |
| [Yousician](https://support.yousician.com/hc/en-us/articles/201558362-Practice-and-Play-modes-in-guitar) | Treino em velocidade ajustável, repetição de trechos e modo de desempenho. |
| [Melodics](https://support.melodics.com/en/articles/8641253-calibrating-your-acoustic-drums) | Calibração por peça e acompanhamento no fone. Também serve de referência para a [entrada MIDI](https://support.melodics.com/en/articles/6757591-connecting-your-electronic-drums-mac-and-windows). |
| [InstaDrum](https://play.google.com/store/apps/details?hl=pt-BR&id=com.wanaka.instadrum) | Concorrente direto no Android para comparar a passagem da bateria virtual para a eletrônica e da primeira batida para uma música. |
| [Drumeo](https://www.drumeo.com/getting-started) | Demonstração da primeira batida, prática acompanhada e currículo próprio de bateria. |

## Ordem de implementação

1. Fazer a primeira lição de quatro compassos com clique, faixa de teste e resultado por golpe.
2. Validar o microfone do celular com a CSD130 e comparar com o MIDI da mesma execução.
3. Acrescentar o reconhecimento das três peças à medida que a comparação confirmar a precisão. Guardar a calibração por entrada e kit.
4. Completar a trilha de bateria, importar áudio pessoal e praticar trechos escolhidos.
5. Parear o computador como telão, mantendo a lição utilizável em cada aparelho sozinho.
6. Experimentar um sopro ou uma corda com exercícios de notas individuais antes de ampliar o catálogo.
