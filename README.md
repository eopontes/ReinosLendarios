# Reinos Lendários

Um RPG de ação 3D para navegador, feito com Three.js e JavaScript. O cenário e os personagens são construídos com formas 3D, sem arquivos de arte externos.

## Jogar localmente

Como o jogo usa módulos JavaScript, abra a pasta com um servidor local (não abra `index.html` diretamente):

```bash
python3 -m http.server 8000
```

Então acesse `http://localhost:8000`.

## Controles

- **W A S D** ou setas: mover
- **Arrastar o mouse**: girar a câmera
- **Clique esquerdo**: ataque
- **Q** e **E**: habilidades da classe
- **1**: usar poção
- **I**: abrir inventário
- **Seletor no topo**: viajar entre os sete reinos

Escolha entre Guerreiro, Arcanista e Domador de Feras. Derrote inimigos para ganhar experiência, subir de nível, desbloquear talentos e concluir missões. O progresso é salvo automaticamente no armazenamento local do navegador.

## Publicar no GitHub Pages

O workflow em `.github/workflows/pages.yml` publica o site a cada atualização da branch `main`. Na primeira publicação, abra **Settings → Pages** no repositório e selecione **GitHub Actions** como fonte. Depois que o workflow terminar, o site ficará disponível em `https://<usuario>.github.io/<repositorio>/`.

O jogo carrega Three.js e a fonte Cinzel/DM Sans por CDN, então é necessária conexão com a internet para esses recursos.
