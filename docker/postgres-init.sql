-- Yerel PostgreSQL ilk açılışta çalıştırır (docker-compose.yml → /docker-entrypoint-initdb.d).
-- Ana veritabanı (niyazimisri) POSTGRES_DB ile zaten oluşur; bütünleşik testler ayrı veritabanını kullanır.
CREATE DATABASE niyazimisri_test OWNER niyazimisri;
