-- AlterTable
ALTER TABLE "usuarias" ADD COLUMN     "proposta_vista_em" TIMESTAMPTZ;

-- HU27: a apresentação é do primeiro uso. As contas que já existiam passaram
-- por ele antes desta versão, então não voltam a vê-la.
UPDATE "usuarias" SET "proposta_vista_em" = NOW();
