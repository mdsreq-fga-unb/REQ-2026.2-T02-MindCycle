-- CreateTable
CREATE TABLE "atividades_favoritas" (
    "usuaria_id" UUID NOT NULL,
    "pratica" TEXT NOT NULL,
    "marcada_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "atividades_favoritas_pkey" PRIMARY KEY ("usuaria_id","pratica")
);

-- AddForeignKey
ALTER TABLE "atividades_favoritas" ADD CONSTRAINT "atividades_favoritas_usuaria_id_fkey" FOREIGN KEY ("usuaria_id") REFERENCES "usuarias"("id") ON DELETE CASCADE ON UPDATE CASCADE;
