# TecFood — Alimentação Saudável

O **TecFood** é um projeto de site desenvolvido para ajudar no acompanhamento de hábitos alimentares e na organização da rotina de saúde. A plataforma reúne ferramentas para registrar refeições, acompanhar o consumo de calorias e água, consultar atividades de treino e gerenciar informações pessoais.

O objetivo é oferecer uma interface prática e intuitiva para que o usuário tenha uma visão melhor dos seus hábitos diários.

## Funcionalidades

- **Painel inicial:** visão geral do consumo diário e acesso rápido às principais áreas.
- **Controle de alimentação:** registro e gerenciamento de refeições, com acompanhamento de calorias.
- **Metas diárias:** definição e acompanhamento de metas de consumo calórico.
- **Hidratação:** registro da quantidade de água consumida e configuração de uma meta diária.
- **Histórico de hidratação:** consulta dos registros de consumo de água.
- **Treinos:** lista de exercícios, acompanhamento da conclusão das atividades e histórico de treinos.
- **Estimativa de alimentos:** área dedicada à estimativa de calorias de alimentos a partir de uma foto.
- **Perfil do usuário:** edição de nome, nome de usuário, e-mail, altura e peso.
- **Preferências:** configurações de idioma, notificações e privacidade.
- **Exportação de dados:** possibilidade de baixar os dados armazenados em um arquivo JSON.
- **Acessibilidade:** opção para reduzir animações e movimentos da interface.

## Tecnologias utilizadas

- **HTML5** — estrutura das páginas.
- **CSS3** — estilização e organização visual da interface.
- **JavaScript** — interatividade, cálculos e gerenciamento das funcionalidades.
- **LocalStorage** — armazenamento dos dados e preferências diretamente no navegador.

## Estrutura do projeto

```text
Tec Food/
├── index.html
├── script.js
├── style.css
├── profile-page.css
├── profile-pages.js
├── profile-user-data.html
├── profile-language.html
├── profile-notifications.html
├── profile-privacy.html
└── imagens/
    ├── meal-photo.png
    ├── shortcut-diet.png
    ├── shortcut-food.png
    ├── shortcut-workout.png
    └── water-glass.png
```

## Como executar

O TecFood é um projeto front-end e não exige instalação de dependências ou configuração de banco de dados.

1. Baixe ou clone este repositório.
2. Extraia os arquivos, caso tenha baixado o projeto em ZIP.
3. Abra a pasta do projeto.
4. Execute o arquivo `index.html` em um navegador.

Para uma experiência de desenvolvimento mais prática, também é possível abrir a pasta no Visual Studio Code e utilizar a extensão **Live Server**.

## Armazenamento e privacidade

Os dados do projeto são armazenados localmente no navegador por meio do `LocalStorage`. Isso significa que as informações ficam associadas ao navegador e ao dispositivo utilizados.

Atualmente, o projeto não possui sistema de contas, autenticação ou servidor conectado. Os dados podem ser exportados pela área de privacidade em formato JSON.

## Observações

O TecFood é um projeto de desenvolvimento web com foco em alimentação saudável, organização pessoal e acompanhamento de hábitos. As informações e estimativas exibidas têm finalidade informativa e não substituem a orientação de nutricionistas ou outros profissionais de saúde.

## Autor

**Daniel Bertoldin Muniz**

---

Desenvolvido como projeto de desenvolvimento web.
