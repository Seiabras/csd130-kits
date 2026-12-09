# Pulso — lista do que fazer a seguir

Lista de trabalho sem datas fixas para o app pessoal. O [plano de produto](app-aprendizado-musical.md) guarda as decisões de escopo. O [guia do app](../app/README.md) explica como rodar e testar.

## Ponto de partida

- [x] **Ache o pulso**, **Toque e deixe espaço** e **Primeira batida** disponíveis no app.
- [x] Entradas de toque, teclado, microfone, interface de áudio e USB MIDI, com comparação opcional entre áudio e MIDI.
- [x] Contagem, demonstração, faixa original de apoio, resultado por compasso, repetição mais lenta e diagnóstico JSON.
- [x] Melhor resultado e última lição guardados no navegador.
- [ ] Validar a captação com palmas no celular e com a Carlsbro CSD130 em bancada.

## 1. Sem a bateria, para a próxima rodada

- [ ] **Testar palmas no Android.** Usar fones, contar 16 palmas em `Ache o pulso` e repetir com as pausas da segunda lição. Exportar o diagnóstico e anotar golpes perdidos, extras e se o desvio tende a cair sempre para o mesmo lado.
- [ ] **Medir vazamento do acompanhamento.** Rodar um trecho curto sem palmas primeiro, com clique e faixa no fone, e depois pelo alto-falante. Usar a diferença para decidir se a interface precisa de uma dica sobre o nível de entrada ou os fones.
- [x] **Melhorar a calibração guiada.** Separar um trecho curto de silêncio de alguns golpes de teste e mostrar qual ajuste faz sentido. Começar pelo comportamento observado no Android e manter o ajuste manual para outros aparelhos.
- [x] **Tornar o resultado mais legível.** Mostrar o alvo e o toque real na mesma régua, inclusive toques no espaço de uma pausa. A pessoa deve conseguir localizar o erro, tocar no compasso e repetir só aquele trecho.
- [x] **Completar as lições de um pad.** Preparar sustentação do pulso e caixa no 2 e no 4. Depois, separar bumbo no 1 e no 3 e chimbal constante para que cada dificuldade tenha um exercício próprio.
- [ ] **Testar a sessão inteira no celular.** Fazer entrada, demonstração, tentativa, resultado e repetição com uma mão, em pé e deitado. Conferir se a marca do tempo atual é fácil de acompanhar e se recarregar preserva o progresso.

A interface, as novas lições e a régua por compasso já estão disponíveis. A calibração de palmas e a ergonomia no Android ainda precisam de teste no aparelho.

## 2. Quando a CSD130 estiver disponível

- [ ] **Conferir o mapa do módulo.** Registrar bumbo, chimbal fechado, meio aberto, aberto e pedal via USB MIDI. Atualizar o [mapa de notas](mapa-de-notas.md) com o que for medido.
- [ ] **Capturar a mesma execução por microfone e MIDI.** Começar com peças isoladas, depois bumbo com chimbal e caixa com chimbal. Fazer três tomadas de quatro compassos e guardar os diagnósticos.
- [ ] **Comparar microfone e áudio direto.** Rodar o mesmo trecho com o módulo amplificado e com uma interface, se estiver disponível. Anotar latência, falsos ataques e golpes perdidos com o mesmo kit e andamento.
- [ ] **Decidir quando avaliar a peça pelo áudio.** Usar as metas provisórias do plano para validar primeiro o tempo do ataque. Depois medir confusões entre bumbo, caixa e chimbal, incluindo golpes simultâneos. Mostrar a peça ao aluno quando a precisão observada sustentar esse feedback.
- [ ] **Demonstrar a passagem para mãos e pés.** Gravar ou desenhar uma demonstração curta e testar se a pessoa consegue transferir o padrão da tela para a bateria em andamento lento.

## 3. Repertório pessoal

- [x] **Importar uma faixa do dispositivo.** Começar por MP3 e WAV aceitos pelo navegador, com título, artista e gênero. Guardar áudio localmente.
- [x] **Montar o editor de um trecho.** Marcar início, fim, primeiro tempo e andamento. Mostrar o clique por cima da música e permitir ajustar a grade de bumbo, caixa e chimbal.
- [ ] **Fechar o primeiro exercício com uma música escolhida.** Começar por “Do I Wanna Know?” ou “Sweater Weather”. Preparar quatro compassos numa versão simples e verificar se o mesmo trecho pode ser ouvido, desacelerado e repetido.
- [ ] **Ampliar o repertório aos poucos.** Experimentar “505” e “R U Mine?” depois. Acrescentar faixas de outros gêneros conforme aparecerem novas habilidades, como pausas, síncopes ou viradas.
- [x] **Exportar e restaurar a biblioteca.** Fazer backup das grades, trechos e progresso em JSON. Testar a recuperação num segundo navegador e a reassociação do áudio original.

O fluxo de importação, edição, reprodução com clique e restauração passou em um teste no navegador com um WAV gerado para teste. As gravações pessoais são escolhidas e alinhadas pelo usuário.

## 4. Depois da primeira trilha

- [ ] Fechar as 12 lições previstas, incluindo chimbal em colcheias, primeira virada e volta à batida no tempo 1.
- [ ] Fazer revisão baseada nos compassos em que houve dificuldade e registrar domínio por habilidade e por andamento.
- [ ] Parear celular e computador. O celular ouve e avalia; o computador mostra o compasso e os resultados. Testar reconexão no meio de uma sessão.
- [ ] Prototipar a escuta de notas isoladas em **um** sopro ou instrumento de cordas. Testar nota, afinação, início e duração antes de escolher a trilha seguinte.
- [ ] Investigar reconhecimento de acordes e notas simultâneas depois da detecção de notas isoladas.

## Ideias para amadurecer

- Exercícios **ouça e repita**, em que a grade só aparece na correção.
- Uma sessão de **ritmo brasileiro**, com levadas adaptadas para bateria e explicação de como foram construídas.
- **Treino de um compasso** sugerido automaticamente após a tentativa e incorporado à próxima sessão se a dificuldade voltar.
- **Modo livre** com metrônomo, contador de precisão e acompanhamento opcional para testar qualquer kit ou instrumento.
- **Lições pessoais** que nascem de um trecho importado e podem entrar na rotina diária de revisão.

Quando retomar, o primeiro pacote é **palmas no celular + conferência do resultado por compasso**. Ele pode ser testado com o app atual e gera os dados para decidir como ajustar a escuta antes de acrescentar mais lições.
