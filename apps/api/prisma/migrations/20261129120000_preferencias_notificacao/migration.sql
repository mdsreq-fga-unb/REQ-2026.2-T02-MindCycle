-- CreateTable
CREATE TABLE "preferencias_notificacao" (
    "usuaria_id" UUID NOT NULL,
    "ativas" BOOLEAN NOT NULL DEFAULT false,
    "detalhes_do_ciclo" BOOLEAN NOT NULL DEFAULT false,
    "atualizado_em" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "preferencias_notificacao_pkey" PRIMARY KEY ("usuaria_id")
);

-- AddForeignKey
ALTER TABLE "preferencias_notificacao" ADD CONSTRAINT "preferencias_notificacao_usuaria_id_fkey" FOREIGN KEY ("usuaria_id") REFERENCES "usuarias"("id") ON DELETE CASCADE ON UPDATE CASCADE;
