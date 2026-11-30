-- CreateEnum
CREATE TYPE "uso_medicacao" AS ENUM ('diario', 'esporadico');

-- CreateTable
CREATE TABLE "medicacoes" (
    "id" UUID NOT NULL,
    "usuaria_id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "uso" "uso_medicacao" NOT NULL,
    "criada_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizada_em" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "medicacoes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "medicacoes_usuaria_id_idx" ON "medicacoes"("usuaria_id");

-- AddForeignKey
ALTER TABLE "medicacoes" ADD CONSTRAINT "medicacoes_usuaria_id_fkey" FOREIGN KEY ("usuaria_id") REFERENCES "usuarias"("id") ON DELETE CASCADE ON UPDATE CASCADE;
