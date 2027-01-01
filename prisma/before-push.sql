-- Runs before `prisma db push`, each time the server starts (scripts/start.sh).
--
-- Sizes are unique per color since products can have colors. `prisma db push` takes any
-- new unique index for a possible loss of data and stops, and the shop would not start.
-- Here the index is made first, exactly as prisma/schema.prisma describes it, so that
-- nothing is left to refuse. No row can break it: until now a size was there only once
-- per product. In a new database, or when it is there already, nothing happens.
DO $$
BEGIN
  IF to_regclass('"ProductSize"') IS NOT NULL THEN
    ALTER TABLE "ProductSize" ADD COLUMN IF NOT EXISTS "colorId" TEXT;
    CREATE UNIQUE INDEX IF NOT EXISTS "ProductSize_productId_colorId_size_key"
      ON "ProductSize" ("productId", "colorId", "size");
  END IF;
END
$$;
