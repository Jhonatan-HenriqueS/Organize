# Organize

Organize é um aplicativo de gestão pessoal que reúne tarefas, rotinas e finanças em um painel responsivo. Cadastre atividades com descrição, categoria, horário e duração estimada. Filtre tarefas e rotinas, consulte a agenda do dia e acompanhe o progresso semanal em gráficos. Defina, atualize e renove o saldo. Feito com Next.js, React e TypeScript.

## Estado do projeto

A versão atual é um protótipo funcional com dados de exemplo. Atividades, saldo e preferências ficam na memória da sessão e voltam ao estado inicial ao recarregar a página. A aplicação abre diretamente no painel de demonstração. A autenticação e o armazenamento permanente fazem parte da próxima etapa.

## Como executar

1. Instale o Git e o Node.js 20.9 ou superior, com npm. O desenvolvimento foi feito com Node.js 24.
2. Clone o repositório e instale as dependências a partir do arquivo de lock.

   ```bash
   git clone https://github.com/Jhonatan-HenriqueS/Organize.git
   cd Organize
   npm ci
   ```

3. Para personalizar a saudação e o card de perfil, crie um arquivo `.env.local` na raiz do repositório. Esse passo é opcional. Sem o arquivo, o aplicativo usa um perfil de demonstração. O nome e o e-mail configurados aparecem na interface.

   ```dotenv
   ORGANIZE_PROFILE_NAME="Seu nome"
   ORGANIZE_PROFILE_EMAIL="voce@example.com"
   ```

4. Inicie o servidor de desenvolvimento e abra [localhost:3000](http://localhost:3000).

   ```bash
   npm run dev
   ```

## Como usar

### Dashboard

- **Saldo disponível.** Abra **Atualizar saldo** para definir um valor, acrescentar dinheiro ou simular a abertura de um novo ciclo. A renovação manual mantém o saldo-base.
- **Desempenho semanal.** Compare a semana atual com a anterior e filtre por tipo de atividade. Cada atividade vale uma unidade. O percentual de cada dia divide as concluídas pelas previstas. Assim, concluir 5 de 5 ou 7 de 7 equivale a 100%. O progresso semanal soma as conclusões e as previsões da semana.
- **Atividades por categoria.** O gráfico de rosca mostra como as atividades previstas estão distribuídas entre as categorias, conforme os filtros selecionados. A legenda exibe a contagem e o percentual.
- **Próximas atividades.** Consulte as pendências de hoje a partir da hora atual, em ordem de horário, no fuso de Porto Velho. A primeira da lista recebe destaque. Você pode concluir uma atividade ou cadastrar outra pelo painel.

### Tarefas e rotinas

1. Abra **Tarefas** pelo menu lateral.
2. Clique em **Nova atividade** e informe título, data, horário, tipo e categoria. Descrição e duração estimada são opcionais.
3. Use **Todas**, **Tarefas** ou **Rotinas** para filtrar a lista. Os cards exibem a categoria, o prazo ou dia da rotina, a situação e a duração estimada.
4. Marque a atividade como concluída pelo botão no card. Use a ação de reabertura se precisar corrigir a marcação.

Cada cadastro representa uma ocorrência. O tipo **Rotina** classifica a atividade e permite filtrá-la. A geração automática de novas ocorrências é uma etapa futura.

### Finanças e configurações

- **Finanças** reúne o card de saldo e a data da última renovação manual, quando registrada na sessão atual.
- **Configurações** exibe o perfil e permite trocar o tema. O mesmo controle de tema está disponível no cabeçalho fixo.
- No celular, o menu lateral abre sobre a tela. No desktop, ele fica à esquerda do conteúdo.

## Tecnologias e estrutura

| Parte | Implementação |
| --- | --- |
| Aplicação | Next.js com App Router, React e TypeScript |
| Interface | Tailwind CSS, Lucide e componentes responsivos |
| Gráficos | Recharts |
| Cabeçalho | Simple Liquid Glass para desfoque e refração do conteúdo ao rolar |

| Diretório ou arquivo | Responsabilidade |
| --- | --- |
| `app/page.tsx` | Entrada do aplicativo e perfil de demonstração |
| `app/dashboard.tsx` | Telas, navegação, formulários e estado da sessão |
| `app/activities.ts` | Dados de exemplo, fuso, ordenação da agenda e agregação semanal |
| `app/reference/` | Componentes adaptados do Finanças, do CRM HING e do Lumen Tasks |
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

- Persistir atividades, conclusões e dados financeiros no PostgreSQL e adicionar login para uso entre dispositivos. Supabase é a opção inicial em avaliação.
- Implementar recorrência de rotinas e lembretes com 15 minutos de antecedência.
- Completar o módulo financeiro com gastos, categorias, limites e histórico de ciclos.
