# Clovis

Assistente pessoal para Windows que vive no papel de parede: mostra agenda, e-mails, mercado e notícias, e responde por voz quando ouve o próprio nome.

![Tela do Clovis com dados fictícios](docs/interface.png)

> **Este repositório é uma vitrine.** Ele traz uma demonstração da interface e trechos do código. O projeto completo é privado porque lida com dados pessoais. Tudo o que aparece na imagem e na demonstração é fictício.

## O problema

Agenda, e-mails, cotações e pendências ficam espalhados em vários aplicativos. O Clovis junta tudo em uma tela sempre visível e permite perguntar em voz alta, sem abrir nada.

## Como funciona

```mermaid
flowchart LR
    MIC[Microfone] --> VOSK[Vosk: percebe o nome]
    VOSK --> WHISPER[Whisper: transcreve a frase]
    WHISPER --> CLAUDE[Claude Code: responde]
    CLAUDE --> VOZ[Voz neural]
    YAHOO[Yahoo Finance] --> API[Servidor local em Python]
    RSS[Notícias em RSS] --> API
    PAINEL[Agenda e e-mails] --> API
    API --> TELA[Interface no papel de parede]
    API --> CLAUDE
```

## Decisões técnicas

- **Dois modelos de voz.** O Vosk, leve, fica ouvindo o tempo todo só para perceber o nome. O Whisper, mais preciso, entra apenas para transcrever a frase. Os dois rodam no próprio computador, sem enviar o áudio para fora.
- **Tolerância a erro de reconhecimento.** O nome é aceito mesmo quando transcrito errado, como "glovis" ou "clovys".
- **Falhas isoladas.** Se um ativo ou uma fonte de notícias falha, o resto continua. Se a voz neural cai, entra a voz do Windows.
- **Só na máquina.** O servidor atende apenas em `127.0.0.1`.
- **Ação só com pedido.** As instruções do assistente proíbem enviar e-mails ou criar eventos sem pedido explícito.

## O que está aqui

| Arquivo | O que mostra |
|---|---|
| [`demo/index.html`](demo/index.html) | A interface, com um servidor simulado. Baixe, abra no navegador e clique no Clovis para ver uma conversa. |
| [`trechos/palavra_de_ativacao.py`](trechos/palavra_de_ativacao.py) | Como o nome é reconhecido na frase |
| [`trechos/atualizar_b3.mjs`](trechos/atualizar_b3.mjs) | Coleta e cálculo de indicadores de ações e fundos da B3: extração, limpeza, variações, proventos e proteção contra carga incompleta |

```
python trechos/palavra_de_ativacao.py
node trechos/atualizar_b3.mjs saida
```

O segundo comando exige Node.js 18 ou mais novo e consulta o Yahoo Finance.

## Tecnologias

Python, JavaScript, HTML e CSS, C#, Vosk, Whisper (faster-whisper), Claude Code, edge-tts, Lively Wallpaper.

## Contato

Pedro Capel: [LinkedIn](https://www.linkedin.com/in/pedro-capel) · [GitHub](https://github.com/PedroCapel)
