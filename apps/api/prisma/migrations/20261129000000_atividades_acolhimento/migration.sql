-- HU24. Registrar atividade de acolhimento.
-- A mesma prática pode ser registrada várias vezes no mesmo dia (CA2).
-- A cascata garante que a exclusão da conta apaga os registros (HU36).

-- CreateTable
CREATE TABLE "atividades_acolhimento" (
    "id" UUID NOT NULL,
    "usuaria_id" UUID NOT NULL,
    "pratica" TEXT NOT NULL,
    "data_local" DATE NOT NULL,
    "registrado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "atividades_acolhimento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "atividades_acolhimento_usuaria_id_data_local_idx" ON "atividades_acolhimento"("usuaria_id", "data_local");

-- AddForeignKey
ALTER TABLE "atividades_acolhimento" ADD CONSTRAINT "atividades_acolhimento_usuaria_id_fkey" FOREIGN KEY ("usuaria_id") REFERENCES "usuarias"("id") ON DELETE CASCADE ON UPDATE CASCADE;
