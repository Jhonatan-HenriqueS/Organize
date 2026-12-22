# Organize

Organize é um aplicativo de gestão pessoal que reúne tarefas, rotinas e finanças em um painel responsivo. Cadastre atividades com descrição, categoria, horário e duração estimada. Filtre tarefas e rotinas, consulte a agenda do dia e acompanhe o progresso semanal em gráficos. Defina, atualize e programe a renovação do saldo. Feito com Next.js, React e TypeScript.

## Estado do projeto

O Organize utiliza PostgreSQL gerenciado pelo Neon para guardar atividades, categorias de tarefas, conclusões, saldo, gastos, categorias financeiras, registros de renovação e sessões. O painel começa vazio e o saldo inicial é zero. O mesmo banco atende todos os dispositivos autenticados. A preferência de tema claro ou escuro é salva no armazenamento local do navegador e restaurada ao reabrir o aplicativo. Cada navegador mantém sua própria preferência.

## Como executar

1. Instale o Git e o Node.js 24.15 ou mais recente da série 24, com npm. Essa versão também atende ao comando interativo de configuração do login.
2. Clone o repositório e instale as dependências a partir do arquivo de lock.

   ```bash
   git clone https://github.com/Jhonatan-HenriqueS/Organize.git
   cd Organize
   npm ci
   ```

3. Para personalizar a saudação e o card de perfil, crie um arquivo `.env.local` na raiz do repositório. Esse passo é opcional. Sem o arquivo, o aplicativo usa um perfil padrão. O nome e o e-mail configurados aparecem na interface.

   ```dotenv
   ORGANIZE_PROFILE_NAME="Seu nome"
   ORGANIZE_PROFILE_EMAIL="voce@example.com"
   ```

4. Configure o acesso em [Login e Google Authenticator](#login-e-google-authenticator). Inicie o servidor de desenvolvimento e abra [localhost:3000](http://localhost:3000).

   ```bash
   npm run dev
   ```

## Como usar

### Dashboard

- **Saldo disponível.** Abra **Atualizar saldo** para definir um valor, acrescentar dinheiro ou abrir um novo ciclo. O saldo disponível é o saldo-base menos os gastos ativos. O ícone da carteira permite renovar com confirmação ou programar o dia do mês. Cada fechamento mantém o saldo-base e salva as despesas do ciclo no histórico. Os gastos fixos mantêm sua programação.
- **Desempenho semanal.** Use o botão **Filtrar** para escolher período, tipo de atividade ou escala em menus separados. Compare a semana atual com a anterior. Cada atividade vale uma unidade. O percentual de cada dia divide as concluídas pelas previstas. Assim, concluir 5 de 5 ou 7 de 7 equivale a 100%. O progresso semanal soma as conclusões e as previsões da semana.
- **Atividades por categoria.** O gráfico de rosca mostra como as atividades previstas estão distribuídas entre as categorias, conforme os filtros selecionados. A legenda exibe a contagem e o percentual.
- **Próximas atividades.** Consulte as pendências de hoje a partir da hora atual, em ordem de horário, no fuso de Porto Velho. A primeira da lista recebe destaque. Você pode concluir uma atividade ou cadastrar outra pelo painel.

### Tarefas e rotinas

1. Abra **Tarefas** no menu lateral e escolha **Rotina**, **Ocasional** ou **Categorias**.
2. Nas duas telas de atividades, com a mesma estrutura de painel e botões de Finanças, clique em **Nova atividade** e informe título, data, horário e categoria. Descrição e duração estimada são opcionais.
3. Se necessário, crie uma categoria pelo seletor de categorias do próprio cadastro. O formulário da atividade permanece aberto.
4. Filtre a lista pela categoria desejada ou consulte todas. O filtro também permite criar uma categoria quando necessário.
5. Marque a atividade como concluída pelo botão no card. Use a ação de reabertura se precisar corrigir a marcação.

As categorias de tarefas são independentes das categorias financeiras. Cada categoria tem nome e cor HEX, escolhida no seletor visual, e vale tanto para rotinas quanto para ocasionais. Cadastre ou edite pelo submenu **Categorias** de Tarefas.

Rotinas recorrentes permitem escolher dias da semana pelas iniciais (ALL seleciona todos os dias) e são geradas até o final da semana atual. Ocorrências anteriores são preservadas. Edições da rotina afetam as futuras ocorrências sem tempo registrado. No card de duração estimada, inicie, pause, retome ou finalize o cronômetro, ou informe o tempo manualmente. A duração definida no cadastro aparece antes de iniciar a contagem. A tela **Produtividade** compara tempo estimado, realizado e conclusões por semana e categoria.

### Finanças e configurações

- Abra **Finanças** no menu para expandir **Gastos comuns**, **Gastos fixos**, **Categorias** e **Relatórios**.
- Em **Gastos comuns** ou **Gastos fixos**, o botão **Criar gasto** abre diretamente o formulário correspondente. Informe nome, valor, data e categoria, além da renovação para os fixos. Se precisar, cadastre uma categoria diretamente durante o preenchimento. Edite nome, valor e categoria ou exclua gastos nos cards. Nos gastos fixos, a edição também permite alterar a renovação.
- Cada página lista apenas seu tipo de gasto e oferece o filtro por categoria. O resumo mantém o total combinado e o limite da categoria selecionada ou o saldo-base geral, com o subtotal específico da página.
- Em **Categorias**, cadastre nome, limite em reais e escolha a cor através do seletor visual. Cadastro, edição e exclusão são armazenados no PostgreSQL.
- Em **Relatórios**, clique em **Exportar relatório das finanças** para baixar o PDF dos gastos ativos do ciclo atual. O documento separa as categorias e ordena economia, limite atingido e excesso, com resumo consolidado e lista de categorias acima do limite. Categorias sem limite definido aparecem ao final. O limite total corresponde ao saldo-base geral, como no filtro Todas em Gastos, e o total gasto inclui todas as despesas ativas.
- O saldo do Dashboard é recalculado após cada mudança de gasto. As despesas realizadas em ciclos encerrados ficam arquivadas, e o submenu Histórico permite exportar o PDF de cada ciclo. As cobranças fixas são registradas na data programada.
- **Configurações** exibe o perfil e permite trocar o tema. O mesmo controle de tema está disponível no cabeçalho fixo. Na **Zona de perigo**, digite `confirmar` e escolha **Apagar definitivamente** para excluir os registros de atividades e finanças, incluindo históricos e agendamentos, e zerar o saldo. As tabelas e os controles de autenticação permanecem disponíveis.
- No celular, o menu lateral abre sobre a tela. No desktop, ele fica à esquerda do conteúdo.

## Tecnologias e estrutura

| Parte | Implementação |
| --- | --- |
| Aplicação | Next.js com App Router, React e TypeScript |
| Interface | Tailwind CSS, Lucide e componentes responsivos |
| Gráficos | Recharts |
| Exportação PDF | jsPDF e jsPDF-AutoTable (MIT, geração no navegador) |
| Cabeçalho | Simple Liquid Glass para desfoque e refração do conteúdo ao rolar |
| Dados | PostgreSQL no Neon, conexão TLS e pool de conexões |
| Autenticação | Argon2id, TOTP e sessões persistentes |

| Diretório ou arquivo | Responsabilidade |
| --- | --- |
| `app/page.tsx` | Entrada do aplicativo e perfil padrão |
| `app/dashboard.tsx` | Telas, navegação, formulários e estado da interface |
| `app/activities.ts` | Tipos de atividade, categorias, fuso, ordenação da agenda e agregação semanal |
| `app/tasks/` | Telas, cadastro e filtro de tarefas e categorias |
| `app/reference/` | Componentes adaptados do Finanças, do CRM HING e do Lumen Tasks |
| `app/database.ts` e `app/data-actions.ts` | Conexão restrita e operações autenticadas de leitura e escrita |
| `db/` | Esquemas de autenticação e dados de gestão pessoal |
| `app/globals.css` | Temas, estilos compartilhados e ajustes responsivos |
| `design-system/organize/MASTER.md` | Referências de design |

## Verificação e build

```bash
npm run lint
npm run build
npm run typecheck
npm run start
```

O build gera os tipos de rotas do Next.js e a versão de produção. Execute `npm run start` após o build para rodar essa versão localmente.

## Próximas etapas

- Implementar lembretes com 15 minutos de antecedência, calendário pessoal e metas.
- As automações de rotina, cobranças e renovação são processadas quando o aplicativo autenticado é aberto ou atualizado.

## Login e Google Authenticator

O Organize tem uma conta de proprietário, sem formulário público de cadastro. Em cada login sem sessão válida, informe o usuário com a capitalização exata, a senha e o código atual do Google Authenticator.

1. Abra um terminal local privado, na raiz do repositório, e rode `npm run auth:setup`. Digite a senha escolhida nos campos ocultos. No Google Authenticator, adicione uma chave **baseada em tempo**, conforme os dados mostrados no terminal, e confirme com um código válido. O script grava o hash e a chave do autenticador em `.env.local`, preservando as demais variáveis do arquivo.
2. Aplique [`db/auth.sql`](db/auth.sql), [`db/data.sql`](db/data.sql), [`db/finance.sql`](db/finance.sql), [`db/tasks.sql`](db/tasks.sql), [`db/automation.sql`](db/automation.sql) e [`db/reset.sql`](db/reset.sql) no PostgreSQL com a credencial de migração. Configure `DATABASE_URL` para uma role de execução com acesso restrito às tabelas da aplicação. No Neon, use a conexão pooled com TLS (`sslmode=verify-full`) e mantenha a credencial exclusivamente no servidor.
3. Reinicie o servidor local. Na Vercel, configure os valores como variáveis protegidas do ambiente escolhido. Cole o hash Argon2id com os caracteres `$` literais. As barras invertidas no arquivo local servem apenas para impedir a expansão do Next.js.
4. Entre e abra **Configurações** para sair deste navegador ou encerrar todas as sessões. A aplicação mantém sessões individuais no PostgreSQL e renova o cookie em uso, sujeito aos limites do navegador.

Para trocar a senha e a chave do autenticador, use `npm run auth:setup -- --replace`. Ao carregar as novas credenciais, as sessões anteriores deixam de ser aceitas. Guarde a chave do autenticador em um local privado para recuperação.

## Hospedagem e banco de dados

O aplicativo usa a Vercel para executar o Next.js e o Neon para armazenar os registros no PostgreSQL. O projeto pode operar nos planos gratuitos, dentro das respectivas cotas.

- Aplique os esquemas SQL com uma credencial administrativa, em uma conexão direta do Neon.
- A credencial de execução deve ter acesso às tabelas necessárias, sem privilégios administrativos ou permissão para criar tabelas. Configure `.env.local` seguindo `.env.example` e mantenha o arquivo com permissões privadas.
- Configure as mesmas variáveis, como segredos do ambiente de produção, em **Environment Variables** no projeto da Vercel. A publicação a partir da branch `main` utiliza esses valores.
- A conexão, senha de banco, hash de senha e chave TOTP ficam no servidor. Os dados são carregados após validar a sessão, e todas as operações de alteração validam a autenticação novamente.

A renovação automática aplica o dia programado ou o último dia do mês, conforme necessário. Os ciclos encerrados a partir da atualização têm dados consolidados e exportação própria.
