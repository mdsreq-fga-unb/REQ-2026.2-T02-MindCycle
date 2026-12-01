import { StyleSheet, Text, View } from 'react-native';
import type { DataLocal, RetrospectivaDTO, Sintoma } from '@mindcycle/shared';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Cartao } from '@/ui/cartao';
import { Aviso, Botao, Texto } from '@/ui/componentes';
import { cores, coresFase, espaco, papeis, tipos } from '@/ui/tema';

import { useRetrospectivas } from './consulta';
import { BarraDoMes } from './graficos';
import { diasPorSintoma, diferenca, intervalosDoMes, totalDoMes, type MesAno } from './historico';

const t = textos.comparacaoMensal;

/** A cor de cada mês, na ordem do calendário. Só ajuda: o nome vem escrito em toda barra. */
export const CORES_DOS_MESES = [cores.lilac, cores.rose, cores.coral, coresFase.ovulatoria] as const;

/** "Outubro", ou "Out 2025" quando os meses escolhidos são de anos diferentes. */
export function nomeDoMes(m: MesAno, anosDiferentes: boolean): string {
  const nome = t.nomeMes(m.mes);
  return anosDiferentes ? `${nome.slice(0, 3)} ${m.ano}` : nome;
}

interface Linha {
  nome: string;
  cor: string;
  valor: number | null;
}

/** Um cartão da comparação: uma barra por mês e, embaixo, a diferença entre os dois últimos. */
function Secao({
  titulo,
  dica,
  linhas,
  unidade,
  rodape,
}: {
  titulo: string;
  dica?: string;
  linhas: Linha[];
  unidade: (n: number) => string;
  rodape?: string;
}) {
  const maior = Math.max(1, ...linhas.map((l) => l.valor ?? 0));
  const [penultima, ultima] = linhas.slice(-2);
  const frase =
    penultima && ultima && penultima.valor !== null && ultima.valor !== null
      ? (() => {
          const { tipo, n } = diferenca(ultima.valor, penultima.valor);
          return t.frase(tipo, unidade(n), ultima.nome, penultima.nome);
        })()
      : undefined;
  return (
    <Cartao titulo={titulo}>
      {dica ? <Text style={tipos.legenda}>{dica}</Text> : null}
      <BarrasDosMeses linhas={linhas} maior={maior} unidade={unidade} />
      {rodape ? <Text style={tipos.legenda}>{rodape}</Text> : null}
      {frase ? <Text style={styles.frase}>{frase}</Text> : null}
    </Cartao>
  );
}

function BarrasDosMeses({
  linhas,
  maior,
  unidade,
}: {
  linhas: Linha[];
  maior: number;
  unidade: (n: number) => string;
}) {
  return (
    <View style={styles.barras}>
      {linhas.map((l) => (
        <BarraDoMes
          key={l.nome}
          nome={l.nome}
          cor={l.cor}
          valor={l.valor ?? 0}
          maior={maior}
          semRegistro={l.valor === null}
          rotuloLido={t.lido(l.nome, l.valor === null ? t.semRegistro : unidade(l.valor))}
        />
      ))}
    </View>
  );
}

function SecaoSintomas({ meses }: { meses: { nome: string; cor: string; retro: RetrospectivaDTO }[] }) {
  // Os três sintomas com mais dias somando todos os meses escolhidos.
  const total = new Map<Sintoma, number>();
  const porMes = meses.map(({ retro }) => new Map(diasPorSintoma(retro).map((s) => [s.sintoma, s.dias])));
  for (const contagem of porMes) {
    for (const [sintoma, dias] of contagem) {
      total.set(sintoma, (total.get(sintoma) ?? 0) + dias);
    }
  }
  const principais = [...total.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  return (
    <Cartao titulo={t.sintomas.titulo}>
      <Text style={tipos.legenda}>{t.sintomas.dica}</Text>
      {principais.length === 0 ? (
        <Texto suave>{t.sintomas.nenhum}</Texto>
      ) : (
        principais.map(([sintoma], i) => {
          const linhas = meses.map(({ nome, cor, retro }, j) => ({
            nome,
            cor,
            valor: retro.checkins ? (porMes[j]!.get(sintoma) ?? 0) : null,
          }));
          return (
            <View key={sintoma} style={styles.sintoma}>
              {i > 0 ? <View style={styles.divisor} /> : null}
              <Text style={tipos.rotulo}>{textos.checkin.sintomas.nomes[sintoma]}</Text>
              <BarrasDosMeses
                linhas={linhas}
                maior={Math.max(1, ...linhas.map((l) => l.valor ?? 0))}
                unidade={t.sintomas.unidade}
              />
            </View>
          );
        })
      )}
    </Cartao>
  );
}

/**
 * HU31: de dois a quatro meses, na ordem do calendário, cada um com o mesmo
 * conteúdo da retrospectiva (HU23). Mês sem registro numa seção aparece como tal,
 * sem completar nada (CA2).
 */
export function ComparacaoMensal({ meses, inicios }: { meses: MesAno[]; inicios: DataLocal[] }) {
  const consultas = useRetrospectivas(meses);
  const erro = consultas.find((c) => c.isError);

  if (consultas.some((c) => c.isPending)) {
    return <Texto suave>{t.carregando}</Texto>;
  }
  if (erro) {
    return (
      <View style={{ gap: espaco.sm }}>
        <Aviso>{mensagemDeErro(erro.error)}</Aviso>
        <Botao
          titulo={textos.conexao.tentarDeNovo}
          variante="link"
          onPress={() => consultas.forEach((c) => void c.refetch())}
        />
      </View>
    );
  }

  const anosDiferentes = new Set(meses.map((m) => m.ano)).size > 1;
  const dados = meses.map((m, i) => ({
    mes: m,
    nome: nomeDoMes(m, anosDiferentes),
    cor: CORES_DOS_MESES[i % CORES_DOS_MESES.length]!,
    retro: consultas[i]!.data!,
  }));
  const linhas = (valor: (d: (typeof dados)[number]) => number | null): Linha[] =>
    dados.map((d) => ({ nome: d.nome, cor: d.cor, valor: valor(d) }));
  const iniciosDosMeses = dados.flatMap((d) => intervalosDoMes(inicios, d.mes).map((i) => i.inicio));

  return (
    <View style={styles.conteudo}>
      <Secao
        titulo={t.registros.titulo}
        linhas={linhas((d) => totalDoMes(d.retro, 'registros'))}
        unidade={t.registros.unidade}
      />
      <Secao
        titulo={t.ciclo.titulo}
        dica={t.ciclo.dica}
        linhas={linhas((d) => intervalosDoMes(inicios, d.mes).at(-1)?.dias ?? null)}
        unidade={t.ciclo.unidade}
        rodape={
          iniciosDosMeses.length > 0
            ? t.ciclo.inicios(iniciosDosMeses.map((data) => data.split('-').reverse().slice(0, 2).join('/')).join(', '))
            : undefined
        }
      />
      <Secao
        titulo={t.tarefas.titulo}
        linhas={linhas((d) => totalDoMes(d.retro, 'tarefas'))}
        unidade={t.tarefas.unidade}
      />
      <SecaoSintomas meses={dados} />
      <Secao
        titulo={t.acolhimento.titulo}
        linhas={linhas((d) => totalDoMes(d.retro, 'acolhimento'))}
        unidade={t.acolhimento.unidade}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  conteudo: { gap: espaco.md },
  barras: { gap: espaco.sm },
  frase: {
    ...tipos.legenda,
    color: papeis.acentoTexto,
    backgroundColor: papeis.superficieSuave,
    borderRadius: 10,
    paddingHorizontal: espaco.sm + 2,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  sintoma: { gap: espaco.sm },
  divisor: { height: 1, backgroundColor: cores.blush, marginBottom: espaco.xs },
});
