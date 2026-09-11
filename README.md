# VYQOR
## Intelligence Behind Every Decision
**AI Decision Intelligence Platform**

A complete, production-grade web-based **AI Decision Intelligence Platform** named **VYQOR**. The system allows authenticated operators to upload structured business datasets (CSV), parse and validate metadata, compute comprehensive descriptive statistics and correlation matrices, detect anomalies and risk indicators, generate AI-driven decision recommendations via a deterministic local engine, and forecast future trend metrics.

---

## Primary Brand Identity

- **Product Name**: VYQOR
- **Tagline**: Intelligence Behind Every Decision
- **Product Category**: AI Decision Intelligence Platform

---

## Technical Stack & Architecture

- **Backend**: Spring Boot 4.1.0 (Java 17) with Spring Data JPA, Spring Security (Stateless JWT), and Apache Commons CSV.
- **Frontend**: Modern React 18 SPA (Vite) with Spatial Intelligence UI, Lucide icons, and Chart.js visualization.
- **Database**: PostgreSQL with **Flyway** (`V1__init_schema.sql`) schema migrations and Hibernate `ddl-auto=validate`.
- **Security**: JJWT 0.12.6, BCrypt Password Hashing, Refresh Token Rotation, and Role-Based Access Control (`USER` / `ADMIN`).
- **AI Engine**: Deterministic Local Rule Engine (`LocalAiInsightProvider`) calculating metric distributions, correlation coefficients, anomalies, and trend projections. Supports external AI API keys via environment variables.
- **API Documentation**: OpenAPI / Swagger UI (springdoc 2.8.5) configured with Bearer JWT Security.
- **Containerization**: Docker Compose (`docker-compose.yml`) orchestrating PostgreSQL, Spring Boot backend, and Nginx frontend.

---

## Application Structure

```
ai-decision-intelligence-platform/
├── backend/
│   └── auth-service/
│       └── auth-service/           # Spring Boot 4.1 Backend Project
│           ├── src/main/java/      # Auth, User, Dataset, Analysis, AI Insights, Predictions
│           ├── src/main/resources/
│           │   ├── db/migration/   # Flyway V1__init_schema.sql DDL
│           │   └── application.properties
│           ├── src/test/           # Unit & Integration Tests (H2 in-memory mode)
│           ├── Dockerfile          # Multi-stage Maven JRE container
│           └── pom.xml             # Dependencies (Spring Boot 4.1.0, Java 17, JJWT 0.12.6)
├── frontend/                       # VYQOR React 18 + Vite SPA Workspace
│   ├── src/                        # Dashboard, Dataset Studio, Analysis, Insights, Predictions
│   ├── nginx.conf                  # Nginx Reverse Proxy for production static serving
│   ├── Dockerfile                  # Multi-stage Node Nginx container
│   └── package.json
├── docker-compose.yml              # Complete Multi-Container Stack (Postgres, Backend, Frontend)
├── api-tests.http                  # IntelliJ / VS Code REST Client Test Collection
└── README.md                       # Comprehensive Project Documentation
```

---

## Environment Variables

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://localhost:5432/auth_service_db` | PostgreSQL JDBC connection URL |
| `SPRING_DATASOURCE_USERNAME` | `postgres` | Database username |
| `SPRING_DATASOURCE_PASSWORD` | `your_secure_db_password` | Database password |
| `JWT_SECRET` | `VGhpc0lzTXlTdXBlclNlY3JldEtleUZvckpXVFRva2VuR2VuZXJhdGlvbjIwMjYxMjM0NTY3ODkw` | Base64-encoded JWT signing key |
| `JWT_EXPIRATION` | `3600000` (1 hour) | Access token expiration in milliseconds |
| `JWT_REFRESH_EXPIRATION` | `604800000` (7 days) | Refresh token expiration in milliseconds |
| `APP_AI_PROVIDER` | `local` | AI engine (`local` or `external`) |
| `APP_AI_API_KEY` | `mock-key` | Optional external AI API Key |

---

## How to Run Locally

### Prerequisites
- JDK 17
- Node.js 18+ & npm
- PostgreSQL running locally on port 5432 with database `auth_service_db`

### 1. Run Backend Service
```bash
cd backend/auth-service/auth-service
./mvnw clean spring-boot:run
```
Backend will start at `http://localhost:8080`.
Swagger API Docs available at `http://localhost:8080/swagger-ui.html`.

### 2. Run Frontend Dashboard
```bash
cd frontend
npm install
npm run dev
```
Frontend SPA will open at `http://localhost:3000`.

---

## How to Run via Docker Compose

Run the entire platform (PostgreSQL, Backend Spring Boot, and Nginx Frontend) with a single command:

```bash
docker compose up --build
```
- **Web Dashboard**: `http://localhost:3000`
- **Backend API & Swagger**: `http://localhost:8080/swagger-ui.html`
- **PostgreSQL Database**: `localhost:5432`

---

## Verification & Testing

### Automated Backend Tests
Run unit and integration test suites:
```bash
cd backend/auth-service/auth-service
./mvnw clean test
```

### Automated Backend Build
Build backend executable JAR:
```bash
cd backend/auth-service/auth-service
./mvnw clean package -DskipTests
```

### Automated Frontend Build
Build frontend static assets:
```bash
cd frontend
npm install
npm run build
```

### REST API Collection
Execute pre-configured API tests using the [`api-tests.http`](file:///j:/Projects/ai-decision-intelligence-platform/api-tests.http) collection in IntelliJ IDEA or VS Code REST Client extension.
