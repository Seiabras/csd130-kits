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

O [estudo de referência do Yousician para bateria](pulso-bateria-referencia-yousician.md) detalha telas, modos de sessão, feedback e critérios de aceite da primeira missão.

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

## Especificação da primeira versão

### Escopo e ordem das entregas

| Entrega | O que precisa funcionar |
| --- | --- |
| Protótipo técnico | No celular Android, tocar quatro compassos com a CSD130 amplificada e receber correção de ritmo pelo microfone. No computador, abrir o mesmo exercício e poder testá-lo com teclado ou com a CSD130 via USB MIDI onde houver suporte. |
| Primeira versão pessoal | Completar as 12 lições, guardar o progresso localmente, importar uma faixa, marcar um trecho e praticá-lo. Publicar a web app apenas para acesso pessoal ou rodá-la localmente em ambiente com suporte ao microfone. |
| Expansão | Parear celular e computador, ampliar o catálogo e testar um instrumento melódico de cada vez. |

A interface nasce responsiva. O primeiro ambiente de validação é Chrome no Android e em computador. Instalação como PWA, outros navegadores e funcionamento offline completo ficam para depois da primeira prova de áudio. Usar o celular como única tela e como fonte de áudio funciona sem pareamento. No computador, teclado e MIDI são entradas práticas para começar. A escuta pelo microfone do computador pode usar o mesmo analisador quando validada no aparelho.

### Fluxo e telas

| Tela | Ação principal | O que precisa mostrar |
| --- | --- | --- |
| Hoje | Continuar a trilha | Próxima lição, habilidade em prática e atalho para revisar um trecho difícil. |
| Trilha | Escolher uma lição | Unidades na ordem sugerida, descrição curta e progresso. A pessoa pode abrir qualquer lição e voltar a uma anterior. |
| Teste de som | Configurar a entrada | Microfone, MIDI ou pads na tela conforme o aparelho. Medidor de sinal, clique de teste e instrução ligada à entrada escolhida. |
| Lição | Ouvir, praticar e tocar junto | Grade em faixas para bumbo, caixa e chimbal, pulso visual, contagem e controles grandes de pausa, andamento e repetição. Partitura de bateria como visualização adicional depois. |
| Resultado | Repetir o compasso sugerido | Golpes detectados, acertos, desvios e faltas, com texto e símbolos além de cor. Mostrar uma sugestão por tentativa. |
| Minhas músicas | Importar e preparar uma faixa | Nome, artista, gênero, lista de trechos e acesso ao editor da grade. |

Ao abrir a primeira lição, a pessoa escolhe a entrada, faz um teste curto, ouve a demonstração, pratica e toca junto. A permissão de microfone é pedida ao iniciar o teste. Quando a entrada falhar, a tela mostra como tentar de novo ou mudar para outra disponível. O metrônomo tem marcação visual, com som ajustável de forma independente da faixa. A captação para ao sair da sessão.

### As 12 lições

| Nº | Lição | Exercício principal |
| --- | --- | --- |
| 1 | Ache o pulso | Tocar em quatro tempos com contagem e experimentar uma primeira batida guiada. |
| 2 | Mantenha o pulso | Acompanhar quatro compassos com um único som. |
| 3 | Toque e deixe espaço | Alternar golpes e pausas preservando a contagem. |
| 4 | Caixa no 2 e no 4 | Ouvir o padrão e repeti-lo sobre o clique. |
| 5 | Bumbo no 1 e no 3 | Firmar o pedal separado da caixa. |
| 6 | Bumbo e caixa | Alternar as duas peças ao longo de quatro compassos. |
| 7 | Chimbal constante | Tocar quatro golpes iguais por compasso. |
| 8 | Sua primeira batida | Juntar as três peças e acompanhar uma faixa curta. |
| 9 | Chimbal em colcheias | Contar “1 e 2 e 3 e 4 e” e manter caixa e bumbo nos tempos já aprendidos. |
| 10 | A primeira virada | Praticar uma virada curta de caixa com o final isolado em loop. |
| 11 | Volte no tempo 1 | Ligar a virada à batida seguinte, começando devagar. |
| 12 | Toque com a banda | Fazer uma sequência de groove, virada e retorno. |

As lições 1 a 4 formam a unidade de pulso, as 5 a 8 formam a de primeira batida, e as 9 a 12 formam a de virada e retorno. O exercício de estreia usa uma faixa original curta de indie rock em 4/4, com um compasso de contagem e quatro de execução. Começar a testar em 70 BPM, com opção de reduzir o andamento. Na grade da primeira batida, o chimbal toca nos quatro tempos, o bumbo junto dele no 1 e no 3 e a caixa junto dele no 2 e no 4. O repertório da trilha usa as referências listadas acima e aceita faixas escolhidas na biblioteca pessoal.

### Avaliação musical

1. O exercício define os eventos esperados em posições musicais. O relógio de áudio converte essas posições em instantes de execução e fornece a referência para clique, acompanhamento e avaliação.
2. Cada entrada transforma a execução em eventos com horário e origem. A peça, a força ou a confiança da detecção só entram quando a fonte fornece esse dado. O mapa MIDI da CSD130 é configurável para acomodar seus pratos e as posições do pedal.
3. O avaliador associa golpes e alvos em ordem temporal, usando cada evento uma vez. Quando a fonte identifica a peça, compara alvos por peça e pode avaliar golpes simultâneos separadamente. Quando o microfone entrega só o pulso, os alvos simultâneos contam como um ataque para essa avaliação.
4. Mostrar o desvio com sinal e rótulo. A configuração inicial para exercícios lentos considera até ±75 ms como “no tempo” e aceita associação até ±150 ms. A janela deve encolher conforme os alvos ficam próximos para evitar associar um golpe ao tempo vizinho. Esses valores são hipóteses para teste na CSD130.
5. Distinguir golpe ausente e golpe extra. Com áudio ruim ou classificação por peça incerta, mostrar o resultado de pulso quando for possível e sinalizar quando vale refazer o teste de som.
6. O treino está sempre disponível. A trilha marca a habilidade como praticada ao concluir o exercício. Como critério inicial para marcar domínio, testar pelo menos 80% dos ataques no tempo em duas execuções de quatro compassos no andamento da lição. Guardar o melhor resultado no andamento escolhido.

### Biblioteca pessoal e progresso

- Importação por seletor de arquivos. Começar pelos formatos que o navegador alvo conseguir reproduzir, testando MP3 e WAV. Permitir escolher título, artista e gênero. O áudio fica no dispositivo.
- Para preparar um trecho, marcar início, fim e o primeiro tempo. Informar o BPM ou estimá-lo tocando junto com a faixa e ajustar a sobreposição do clique. Salvar o padrão esperado numa grade de bumbo, caixa e chimbal. A primeira versão usa trechos de andamento constante.
- Áudio e grade podem ser reproduzidos em loop com contagem. O arquivo importado conserva a mixagem original. Em faixas que já têm bateria, o modo inicial usa essa gravação como referência para tocar junto.
- Guardar lições feitas, melhores tentativas por habilidade, calibração, andamento e trechos editados no dispositivo. Usar armazenamento local estruturado para esses dados e para o áudio importado. Prever exportação e importação de backup do progresso e das grades em arquivo JSON, com opção de reassociar as faixas. A sincronização entre aparelhos começa pelo modo telão ao vivo. Transferência permanente de progresso fica por conta do backup na primeira versão.
- Guardar no repositório apenas código, documentação, grades próprias e faixas de teste aptas a entrar no projeto. As músicas pessoais ficam na biblioteca local.

### Plano de teste com a CSD130

| Teste | O que registrar |
| --- | --- |
| Sem tocar, com metrônomo e faixa | Quantos golpes falsos aparecem. Repetir com acompanhamento no fone para medir o vazamento. |
| Peças separadas | Bumbo, caixa e chimbal, com golpes fracos e fortes. Registrar acertos, perdas e confusões por peça. |
| Peças juntas | Bumbo com chimbal e caixa com chimbal. Conferir se a entrada MIDI observa as duas peças e se a análise de áudio preserva o tempo do ataque. |
| Quatro compassos completos | Comparar áudio e USB MIDI da mesma execução, alinhados por uma sequência de golpes de calibração anterior às tomadas avaliadas. Medir golpes perdidos, falsos positivos e desvio de tempo. Anotar kit, volume do amplificador, distância do telefone e navegador. |
| Recuperação | Reabrir a lição após pausa, permissão negada ou interrupção do áudio. Confirmar que a próxima tentativa começa com contagem e resultado próprios. |

Meta inicial para liberar a correção por microfone no exercício de teste — detectar pelo menos 90% dos ataques de referência, ter até 5% de detecções extras em relação ao total esperado e manter 90% dos ataques detectados dentro de ±60 ms do MIDI após alinhar os registros. Medir em três tomadas de quatro compassos e registrar também um ensaio separado apenas com faixa e clique. O teste mede o sensor, enquanto o aluno é avaliado contra os alvos musicais da lição. A nota por peça depende de uma avaliação própria por peça e em golpes simultâneos.

### Primeira implementação preparada

A primeira entrega de código deve ser uma fatia completa — **teste de som, primeira batida, quatro compassos e resultado**. A referência visual é uma grade horizontal com três faixas, legível em celular na vertical. A faixa original e o exercício podem ser pequenos. Isso permite testar a parte central do app com o módulo real antes de montar toda a navegação, a biblioteca de músicas ou o telão.

As medições de latência e o reconhecimento de bumbo e das posições do chimbal são verificações de bancada. O protótipo começa pelo pulso e usa esses resultados para decidir quando abrir a avaliação de cada peça. O mapa e o roteiro de teste permitem iniciar a implementação mesmo antes dessa medição.

## Meta de produto para vários instrumentos

O Pulso tem como referência a experiência de prática guiada do Yousician. A meta é oferecer o mesmo ciclo de estudo para mais instrumentos: ouvir uma demonstração, tocar no instrumento real, receber correção no ponto certo, repetir o trecho e acompanhar o domínio por habilidade. Cada novo instrumento precisa de lições próprias, referência visual adequada e escuta testada nas condições reais de uso.

| Ordem proposta | Instrumentos | Primeiro feedback útil |
| --- | --- | --- |
| 1 | Bateria eletrônica e acústica | Momento do golpe. Depois, peça, simultaneidade, dinâmica e subdivisão. |
| 2 | Teclado e piano | Nota, momento e duração. Via MIDI, começar também com acordes e mãos separadas. |
| 3 | Baixo e violão | Nota e momento em linhas monofônicas. Acrescentar tablatura e depois acordes no violão. |
| 4 | Flauta doce, saxofone ou trompete | Nota, afinação, duração e entrada. Depois, fraseado e transposição por instrumento. |
| 5 | Violino, violoncelo e outros instrumentos | Afinação contínua, ritmo e duração. Progredir para articulação e dinâmica conforme os testes. |

### Critério para dizer que um instrumento está pronto

- A primeira sessão tem uma lição completa, três exemplos tocáveis e uma prática acompanhada.
- Na entrada real do celular, os exercícios foram conferidos com gravações rotuladas e pessoas tocando. Quando disponível, MIDI serve de referência de tempo e nota.
- O feedback diferencia erro de leitura, ritmo e afinação conforme o instrumento. Em caso de baixa confiança, indica o que foi possível medir.
- A pessoa pode desacelerar, repetir um segmento e tocar com a faixa isolando ou silenciando o instrumento que está estudando.
- Material de estudo automático começa como transcrição revisável. A passagem de uma pista transcrita para um exercício pontuado exige conferir grade, alinhamento e dificuldade.
