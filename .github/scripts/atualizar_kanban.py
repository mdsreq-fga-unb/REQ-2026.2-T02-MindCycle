"""Tira um retrato do quadro kanban (GitHub Project) para o site.

O quadro é privado, então o site não consegue lê-lo direto: este script lê
o quadro com o gh CLI e grava assets/js/kanban.js, que a página Entregas e
cronograma desenha. Rode na raiz do repositório, com o gh autenticado com o
escopo "project" (gh auth refresh -s project):

    python3 .github/scripts/atualizar_kanban.py

O arquivo gerado nunca é editado à mão: para mudar o quadro, mude o Project
no GitHub e rode o script de novo.
"""
import json
import os
import subprocess
import sys
from datetime import datetime, timezone, timedelta

DONO = 'mdsreq-fga-unb'
PROJETO = '120'
SAIDA = 'assets/js/kanban.js'


def uma_linha(texto):
    return ' '.join((texto or '').split())


def falhar(motivo):
    # Mostra o motivo (token sem permissão, Project inexistente...). No
    # GitHub Actions, o aviso aparece no resumo da execução.
    print('Falhou: %s' % motivo, file=sys.stderr)
    if os.environ.get('GITHUB_ACTIONS') == 'true':
        print('::warning title=Quadro kanban não atualizado::%s' % motivo)
    sys.exit(1)


# A leitura é feita direto na API GraphQL. Até 16/11/2026 o script usava
# "gh project view/item-list", mas no runner do GitHub Actions esses comandos
# passaram a falhar com "unknown owner type" com o mesmo token que lê o
# Project pela API sem problema; a publicação seguia com o retrato antigo.
CONSULTA = '''
query($dono: String!, $numero: Int!, $depois: String) {
  organization(login: $dono) {
    projectV2(number: $numero) {
      title
      url
      field(name: "Status") { ... on ProjectV2SingleSelectField { options { name } } }
      items(first: 100, after: $depois) {
        pageInfo { hasNextPage endCursor }
        nodes {
          status: fieldValueByName(name: "Status") { ... on ProjectV2ItemFieldSingleSelectValue { name } }
          content {
            __typename
            ... on Issue { number title url assignees(first: 20) { nodes { login } } milestone { title dueOn } }
            ... on PullRequest { number title url assignees(first: 20) { nodes { login } } milestone { title dueOn } }
            ... on DraftIssue { title assignees(first: 20) { nodes { login } } }
          }
        }
      }
    }
  }
}
'''


def pagina(depois=None):
    args = ['gh', 'api', 'graphql', '-f', 'query=' + CONSULTA, '-f', 'dono=' + DONO, '-F', 'numero=' + PROJETO]
    if depois:
        args += ['-f', 'depois=' + depois]
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode != 0:
        falhar('gh api graphql (Project %s de %s): %s' % (PROJETO, DONO, uma_linha(r.stderr or r.stdout) or 'sem mensagem'))
    projeto = ((json.loads(r.stdout).get('data') or {}).get('organization') or {}).get('projectV2')
    if not projeto:
        falhar('o Project %s de %s não foi encontrado ou o token não tem acesso a ele' % (PROJETO, DONO))
    return projeto


projeto = pagina()
itens = list(projeto['items']['nodes'])
while projeto['items']['pageInfo']['hasNextPage']:
    projeto_seguinte = pagina(projeto['items']['pageInfo']['endCursor'])
    itens += projeto_seguinte['items']['nodes']
    projeto['items'] = projeto_seguinte['items']

colunas = [{'nome': o['name'], 'itens': []} for o in projeto['field']['options']]
por_nome = {c['nome']: c for c in colunas}
sem_status = {'nome': 'Sem status', 'itens': []}

for i in itens:
    c = i.get('content') or {}
    marco = c.get('milestone') or None
    item = {
        'numero': c.get('number'),
        'titulo': c.get('title') or '',
        'url': c.get('url') or '',
        'tipo': c.get('__typename') or 'DraftIssue',
        'responsaveis': [a['login'] for a in (c.get('assignees') or {}).get('nodes') or []],
        'marco': {'titulo': marco['title'], 'data': (marco.get('dueOn') or '')[:10]} if marco else None,
    }
    por_nome.get((i.get('status') or {}).get('name'), sem_status)['itens'].append(item)

if sem_status['itens']:
    colunas.append(sem_status)

brasilia = timezone(timedelta(hours=-3))
dados = {
    'atualizadoEm': datetime.now(brasilia).strftime('%Y-%m-%dT%H:%M'),
    'quadro': {'titulo': projeto['title'], 'url': projeto['url']},
    'colunas': colunas,
}

with open(SAIDA, 'w', encoding='utf-8') as f:
    f.write('// ===== Retrato do quadro kanban =====\n')
    f.write('//\n')
    f.write('// GERADO por .github/scripts/atualizar_kanban.py a partir do GitHub Project.\n')
    f.write('// Não edite à mão: mude o quadro no GitHub e rode o script de novo.\n\n')
    f.write('const KANBAN = ')
    json.dump(dados, f, ensure_ascii=False, indent=2)
    f.write(';\n')

total = sum(len(c['itens']) for c in colunas)
print('%s: %d itens em %d colunas (%s)' % (SAIDA, total, len(colunas),
      ', '.join('%s %d' % (c['nome'], len(c['itens'])) for c in colunas)))
