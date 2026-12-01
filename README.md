# Studio Beleza & Estética | Sistema de Gestão e Agendamento

Aplicação web **Full-Stack** containerizada com **Docker** para agendamento, acompanhamento clínico, auditoria e gestão integrada de salões de beleza, clínicas de estética e barbearias, com controle de acesso baseado em perfis (RBAC), isolamento de privacidade e painel gerencial com gráficos dinâmicos.

---

## 📋 Funcionalidades Principais

- **Autenticação, Cadastro e Recuperação de Senha:** Tela inicial dedicada para login, criação de conta com armazenamento seguro de senhas (_hash_ criptográfico), redefinição de senha validada pela unidade cadastrada e limpeza automática de formulários e alertas após 2 segundos.
- **Controle de Acesso por Perfil (RBAC) e Privacidade:**
  - **Gerente de Salão:** Gestão de **Unidades / Filiais**, catálogo de **Procedimentos, Preços Oficiais (R\$) e Duração (min)**, upload de fotos para o **Banner Rotativo**, administração de usuários, disparo de promoções segmentadas, **Logs de Auditoria (60 dias + limpeza manual + PDF)** e **Painel Gerencial (Gráficos & Faturamento Anual)**.
  - **Profissional / Esteticista:** Cadastro e atualização de procedimentos, preços e duração no catálogo, edição/conclusão de atendimentos e preenchimento de ficha técnica.
  - **Cliente:** Realização de agendamentos com preço oficial somente leitura, visualização do total acumulado em **"Meus Agendamentos Ativos"** e **privacidade garantida** (acesso a valores, cancelamento e **Ficha / Detalhes** apenas nos seus próprios agendamentos, exibindo `"Privado"` nos demais).
- **Banner Rotativo de Destaques (Carrossel):** Exibição automática (alternância a cada 4 segundos) de até 5 fotos promocionais no topo da aplicação, com upload, compressão automática e gerenciamento exclusivo pelo _Gerente de Salão_.
- **Agendamento Inteligente sem Conflito de Horário:**
  - Seleção guiada em cascata: **1. Unidade / Filial** → **2. Categoria** (_Cabelo, Unhas, Estética Facial, Estética Corporal, Maquiagem, Barbearia_) → **3. Procedimento / Serviço**.
  - Validação de sobreposição de agenda considerando a duração estimada de cada serviço, sugerindo automaticamente o **primeiro horário disponível** no dia em caso de conflito.
- **Painel de Ficha de Atendimento e Anamnese:** Registro colaborativo de produtos aplicados, etapas realizadas, alergias e preferências do cliente.
- **Central de Promoções, Bônus e Confirmações:** Notificações automáticas de confirmação/cancelamento e campanhas promocionais para **todos os clientes** ou **clientes fidedignos selecionados**, com retenção automática de **60 dias** e limpeza manual pelo gerente.
- **Painel Gerencial (Gráficos Dinâmicos & Faturamento Anual):**
  - Gráfico dinâmico por categoria (**Recebido/Concluído** vs. **Previsto/Ativo**) sincronizado com seletor de calendário (**Dia**, **Mês** ou **Ano**).
  - Tabela consolidada de faturamento mensal (Janeiro a Dezembro) do ano selecionado.

---

## 🏗️ Arquitetura e Tecnologias

O sistema é dividido em 3 serviços orquestrados via **Docker Compose** (`salao-app`):

| Serviço            | Tecnologias                           | Porta   | Descrição                                                                                             |
| :----------------- | :------------------------------------ | :------ | :---------------------------------------------------------------------------------------------------- |
| **Frontend**       | React, JavaScript (ES6+), Axios, CSS3 | `3000`  | Single Page Application (SPA) responsiva com carrossel, gráficos dinâmicos, PDF e controle de sessão. |
| **Backend**        | Python 3, Flask, Flask-CORS, Werkzeug | `5000`  | API RESTful com validações de horário, retenção de 60 dias, segurança e controle de permissões.       |
| **Banco de Dados** | MongoDB                               | `27017` | Banco NoSQL documental (`salao_db`) com persistência em volume Docker.                                |

---

## 🚀 Como Executar o Projeto Localmente

### Pré-requisitos

- [Docker](https://docker.com) e [Docker Compose](https://docker.com) instalados na máquina.

### Passo a passo

1. Acesse a pasta do projeto:

   ```bash
   cd salao-estetica
   ```

2. Suba os contêineres da aplicação:

   ```bash
   docker-compose -p salao-app up -d --build
   ```

3. Acesse o sistema no navegador:
   - **Frontend (Aplicação Web):** [http://localhost:3000](http://localhost:3000)
   - **Backend (API REST):** [http://localhost:5000](http://localhost:5000)

---

## 🔌 Endpoints da API REST

### Usuários e Autenticação

- `POST /auth/login` — Autentica usuário e retorna perfil e unidade.
- `POST /auth/register` — Cadastra novo usuário (`201 Created`, `409 Conflict` para e-mail duplicado).
- `POST /auth/recover` — Redefine senha mediante confirmação de e-mail e unidade cadastrada.
- `GET /users` — Lista usuários cadastrados com suporte a filtros.
- `PUT /users/<user_id>` e `DELETE /users/<user_id>` — Atualiza ou remove usuário (exclusivo para _Gerente de Salão_).

### Unidades, Catálogo, Banner e Agendamentos

- `GET /units`, `POST /units`, `DELETE /units/<unit_id>` — Consulta e gerenciamento de Unidades / Filiais (_Gerente de Salão_).
- `GET /catalog`, `POST /catalog`, `DELETE /catalog/<item_id>` — Consulta e gestão de procedimentos, preços oficiais e duração (_Gerente_ e _Profissional_).
- `GET /banners`, `POST /banners`, `DELETE /banners/<banner_id>` — Consulta e gerenciamento das fotos (máx. 5) do banner rotativo (_Gerente de Salão_).
- `GET /projects` — Lista agendamentos ativos e encerrados.
- `POST /projects` — Cria novo agendamento validando conflitos de duração e sugerindo o 1º horário livre (`201 Created`, `409 Conflict`).
- `PUT /projects/<project_id>` — Atualiza agendamento, ficha técnica/anamnese ou conclui atendimento (`200 OK`).
- `DELETE /projects/<project_id>` — Cancela agendamento (gestores da unidade ou cliente dono do agendamento).

### Notificações e Logs de Auditoria

- `GET /notifications` e `DELETE /notifications` — Lista avisos/promoções (retenção de 60 dias) e permite limpeza manual (_Gerente de Salão_).
- `POST /notifications/promo` — Dispara promoções ou bônus para todos os clientes ou clientes selecionados.
- `GET /logs` e `DELETE /logs` — Consulta e limpeza manual dos logs de auditoria com retenção de 60 dias (_Gerente de Salão_).

---

## 📁 Estrutura de Pastas

```text
salao-estetica/
├── backend/
│   ├── app.py              # API RESTful Flask, validações de agenda, logs e regras de negócio
│   ├── Dockerfile          # Imagem Docker do servidor Python
│   └── requirements.txt    # Dependências (Flask, PyMongo, Flask-CORS, Werkzeug)
├── frontend/
│   ├── public/             # Arquivos estáticos
│   ├── src/
│   │   └── App.js          # Interface React, carrossel, gráficos dinâmicos, PDF e controle de sessão
│   ├── Dockerfile          # Imagem Docker do servidor React
│   └── package.json        # Dependências do frontend
├── docker-compose.yml      # Orquestração dos serviços (frontend, backend, mongo)
└── README.md               # Documentação do projeto
```
