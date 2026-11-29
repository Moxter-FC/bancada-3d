# Como colocar a Bancada 3D online (grátis)

O projeto já vem pronto para dois serviços grátis. Escolha **um**. As duas opções precisam de uma conta, que só vocês podem criar.

## Opção A: GitHub Pages (recomendada)

O link fica parecido com `https://SEU-USUARIO.github.io/bancada-3d/`.

1. Crie uma conta grátis em github.com, se ainda não tiver.
2. Crie um repositório novo (por exemplo `bancada-3d`). Pode ser público.
3. Envie esta pasta para o repositório (pelo GitHub Desktop é só arrastar a pasta). As pastas `node_modules`, `dist` e `sketch-build` não vão, porque o `.gitignore` já as deixa de fora.
4. No repositório, abra **Settings → Pages** e, em **Source**, escolha **GitHub Actions**.
5. Pronto. A cada envio para a branch `main`, o GitHub roda os testes, gera o site e publica. Acompanhe na aba **Actions**. A primeira vez leva uns 2 minutos.

## Opção B: Netlify

1. Crie uma conta grátis em netlify.com, entrando com o GitHub.
2. **Add new site → Import an existing project** e escolha o repositório.
3. A Netlify lê o `netlify.toml` sozinha (comando `npm test && npm run build`, pasta `dist`). É só confirmar.

## Sem internet ou sem conta

Rode `npm run build` e copie a pasta `dist` para um pen drive. Como os caminhos são relativos, o site funciona de qualquer pasta. Só não funciona abrindo o `index.html` com dois cliques: o navegador bloqueia. Sirva a pasta com qualquer servidor simples, por exemplo `npx vite preview` ou `python -m http.server` dentro da pasta `dist`.

## Bom saber

- O progresso de cada pessoa (peças, projetos concluídos, montagem do modo livre) fica salvo **no navegador dela**. Não vai para nenhum servidor, então não há cadastro nem dados pessoais.
- Navegadores suportados: Chrome/Edge 94+, Firefox 93+, Safari 15+ (celulares de 2021 em diante). É preciso ter WebGL 2 (o 3D do navegador). Se não tiver, o app mostra uma tela explicando como ligar. Para ver essa tela, abra o link com `?sem3d` no final.
- **Computador fraco:** se o 3D ficar lento nos primeiros segundos, o app liga sozinho os **gráficos leves** e avisa. O botão ⚡ na barra de baixo troca entre leve e alto a qualquer momento, e a escolha fica salva.
