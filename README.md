# 👾 Space Invaders

Um jogo de nave simples, estilo o clássico Space Invaders dos anos 80. Feito em **HTML, CSS e JavaScript puro** — sem nenhuma dependência. É só abrir e jogar.

## ▶️ Jogar

👉 **[Jogar agora (GitHub Pages)](https://johnatancaldeira.github.io/space-invaders/)**

Ou abra o arquivo `index.html` direto no navegador.

## 🎮 Como jogar

| Ação | Tecla |
|---|---|
| Mover a nave | `←` `→` ou `A` `D` |
| Atirar | `Espaço` |
| Ligar/desligar som | `M` |
| No celular | Arraste para mover, toque em ATIRAR |

- Destrua todos os alienígenas antes que eles cheguem ao chão.
- As fileiras de cima valem mais pontos.
- Você tem 3 vidas. A cada fase concluída, os alienígenas ficam mais rápidos.
- Seu recorde fica salvo no navegador.

## 🛠️ Tecnologias

- HTML5 Canvas
- CSS
- JavaScript (sem frameworks)

## 📂 Estrutura

```
space-invaders/
├── index.html   # página do jogo
├── game.js      # lógica do jogo (nave, alienígenas, tiros, colisão, som)
└── README.md
```

## 🚀 Como rodar localmente

```bash
git clone https://github.com/johnatancaldeira/space-invaders.git
cd space-invaders
# abra o index.html no navegador — ou sirva com:
python3 -m http.server 8000
# e acesse http://localhost:8000
```

Feito por [Johnatan Souza](https://github.com/johnatancaldeira)
