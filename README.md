# Kudima - Plataforma de Crowdfunding

Kudima é uma plataforma de crowdfunding completa que permite aos usuários criar campanhas, fazer doações, gerenciar organizações, interagir via chat, receber notificações e muito mais.

## Funcionalidades

- **Autenticação**: Registro, login e gerenciamento de usuários
- **Organizações**: Criação e gerenciamento de organizações
- **Campanhas**: Criação e gerenciamento de campanhas de arrecadação
- **Doações**: Processamento de doações para campanhas
- **Pagamentos**: Integração com métodos de pagamento (incluindo carteiras digitais)
- **Carteiras**: Sistema de carteiras digitais para usuários
- **Chat**: Comunicação em tempo real entre usuários
- **Notificações**: Sistema de notificações em tempo real
- **Upload de Arquivos**: Sistema para upload e gerenciamento de arquivos
- **Comentários e Atualizações**: Interação social nas campanhas
- **Categorias**: Organização de campanhas por categorias
- **Pesquisa**: Busca avançada de campanhas e organizações
- **Voluntariado**: Gestão de oportunidades de voluntariado
- **Eventos**: Criação e gerenciamento de eventos
- **Blog/Artigos**: Sistema de publicação de conteúdo
- **Administração**: Painel administrativo para gestão da plataforma
- **Webhooks**: Integração com serviços externos

## Tecnologias

- **Backend**: NestJS, TypeScript, Prisma ORM
- **Banco de Dados**: PostgreSQL
- **Autenticação**: JWT
- **Documentação**: Swagger/OpenAPI
- **WebSockets**: Socket.io para chat e notificações em tempo real
- **Upload de Arquivos**: Multer
- **Containerização**: Docker e Docker Compose

## Requisitos

- Node.js 18+
- PostgreSQL 14+
- Docker e Docker Compose (opcional)

## Instalação

### Usando Docker

```bash
# Clonar o repositório
git clone https://github.com/seu-usuario/kudima-project.git
cd kudima-project

# Configurar variáveis de ambiente
cp .env.example .env
# Edite o arquivo .env com suas configurações

# Iniciar com Docker Compose
docker-compose up -d
```

### Instalação Manual

```bash
# Clonar o repositório
git clone https://github.com/seu-usuario/kudima-project.git
cd kudima-project

# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Edite o arquivo .env com suas configurações

# Executar migrações do Prisma
npx prisma migrate dev

# Iniciar o servidor de desenvolvimento
npm run start:dev
```

## Documentação da API

A documentação da API está disponível em `/docs` quando o servidor estiver em execução.

## Estrutura do Projeto

```
src/
├── admin/           # Módulo de administração
├── articles/        # Módulo de artigos/blog
├── auth/            # Autenticação e autorização
├── campaigns/       # Gerenciamento de campanhas
├── categories/      # Categorias para campanhas
├── chat/            # Sistema de chat em tempo real
├── comments/        # Sistema de comentários
├── donations/       # Processamento de doações
├── events/          # Gerenciamento de eventos
├── files/           # Upload e gerenciamento de arquivos
├── notifications/   # Sistema de notificações
├── organizations/   # Gerenciamento de organizações
├── payments/        # Processamento de pagamentos
├── prisma/          # Cliente Prisma e migrações
├── search/          # Sistema de busca
├── updates/         # Atualizações de campanhas
├── users/           # Gerenciamento de usuários
├── volunteering/    # Sistema de voluntariado
├── wallets/         # Sistema de carteiras digitais
├── webhooks/        # Integração com serviços externos
└── app.module.ts    # Módulo principal da aplicação
```

## Licença

Este projeto está licenciado sob a licença MIT - veja o arquivo LICENSE para detalhes.