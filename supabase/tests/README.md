# Database checks

Runs the migrations on a plain local PostgreSQL with a tiny stand-in for Supabase's
`auth`/`storage` schemas, then exercises sign-up, roles, row level security and ordering.

```bash
createdb nahro_test
psql -d nahro_test -f supabase/tests/supabase-shim.sql \
  -f supabase/migrations/20261222000001_schema.sql \
  -f supabase/migrations/20261222000002_seed.sql \
  -f supabase/tests/database-checks.sql
```

Lines marked "(expect error)" must print an error; everything else must succeed.
