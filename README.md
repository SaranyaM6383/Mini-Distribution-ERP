# Mini Distribution ERP

Mini Distribution ERP is a React/TypeScript frontend and ASP.NET Core API backed by PostgreSQL. It tracks products, stock, purchases, sales, customers, suppliers, collections, and reports.

## Local setup

Requirements: .NET 11 SDK, Node.js, npm, and access to a PostgreSQL database with the application schema.

1. Configure the database connection locally (never put credentials in `appsettings.json`):

   ```powershell
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<PostgreSQL connection string>" --project backend
   ```

2. Generate a local JWT signing key and keep it in User Secrets:

   ```powershell
   $bytes = New-Object byte[] 64
   $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
   try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
   dotnet user-secrets set "Jwt:SigningKey" ([Convert]::ToBase64String($bytes)) --project backend
   ```

3. Start the API:

   ```powershell
   Set-Location backend
   dotnet run
   ```

   The local API uses port `5036`. Development CORS permits the Vite origins `http://localhost:5173` and `http://127.0.0.1:5173`.

4. Start the frontend in another terminal:

   ```powershell
   Set-Location frontend
   npm install
   npm run dev
   ```

   `VITE_API_BASE_URL` can override the default `http://localhost:5036/api`.

## Authentication and configuration

- API endpoints require the existing administrator account, except the CSRF-token and login endpoints.
- The JWT is held in an HttpOnly cookie; state-changing requests also require an antiforgery token.
- The application does not reset or replace an existing administrator account. In Development only, a new admin can be seeded by setting both `Admin:Email` and `Admin:Password` in User Secrets, and only when `AdminUsers` is empty. Do not configure these seed values against a database with existing users.
- Non-development deployments must set `Cors:AllowedOrigins` to exact frontend origins and supply the connection string and signing key through a secret manager or environment variables.

## Database safety

The application does not apply migrations automatically. The configured database already contains the multi-item transaction and administrator migration IDs. `AddCollectionDetails` is still pending: it adds collection payment mode, notes, and idempotency columns, and its current non-null payment-mode default would populate an empty placeholder for existing collection rows. This work leaves that migration unapplied and keeps collection reads/writes compatible with the live four-column schema. Payment mode, notes, and collection idempotency are therefore unavailable until the migration is explicitly approved and the runtime model is updated. Do not run `dotnet ef database update` against the configured database without that approval. No migration or transaction-data update was applied as part of this work.

The tracked Git history previously contained a database connection credential. Removing it from the current settings file does not remove it from history; rotate that credential before deploying or sharing the repository.

## Validation

Run the backend build from `backend`:

```powershell
dotnet build -p:UseAppHost=false
```

Run the frontend checks from `frontend`:

```powershell
npm run build
npm run lint
```
