# Banco de dados de textos

Documento da tarefa 8 (banco de dados de textos). Serve de contrato para as tarefas 5 (frontend de textos), 6 (frontend de administração) e 7 (backend de textos).

A tabela espelha a de eventos (`eventos`), com os campos do painel TEXTOS do DER (`docs/der-conteudo.png`).

## Esquema da tabela `textos`

| Coluna | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `id` | bigint, PK | sim | Identificador. |
| `tipo` | string(20) | sim | `boletim` ou `artigo`. Sem valor padrão no banco. |
| `titulo` | string(255) | sim | Título do texto. |
| `resumo` | text | não | Resumo exibido nas listagens. |
| `conteudo` | longText | não | Corpo do texto em Markdown (ou texto puro). |
| `arquivo_pdf` | string(255) | não | Caminho do PDF no disco `public`. |
| `autor` | string(255) | não | Nome do autor, em texto livre. |
| `data_publicacao` | date | sim | Data de publicação (`AAAA-MM-DD`). |
| `numero_edicao` | string(50) | não | Número da edição, só para boletim (ex.: `12` ou `12/2026`). |
| `imagem` | string(255) | não | Caminho da imagem de capa no disco `public`. |
| `publicado` | boolean | sim, padrão `false` | O texto começa como rascunho e só aparece no site depois de publicado. |
| `created_at`, `updated_at` | timestamp | não | Preenchidos pelo Laravel. |

Índice: `(publicado, data_publicacao)`, o mesmo formato de `(publicado, data)` em eventos.

```mermaid
erDiagram
    TEXTOS {
        bigint id PK
        string tipo "20, boletim ou artigo"
        string titulo "255"
        text resumo "nullable"
        longtext conteudo "nullable, Markdown"
        string arquivo_pdf "nullable, disco public"
        string autor "255, nullable"
        date data_publicacao
        string numero_edicao "50, nullable, só boletim"
        string imagem "nullable, disco public"
        boolean publicado "default false"
        timestamp created_at
        timestamp updated_at
    }
```

A tabela é independente, sem chaves estrangeiras, como as demais. `autor` é texto livre porque o projeto não tem tabela de usuários: existe um único administrador, definido no `.env`.

## Regras que ficam na validação do backend (tarefa 7)

O banco não aplica estas regras. A validação das requisições (como em `EventosController::regras()`) precisa aplicá-las:

- `tipo` deve estar em `Texto::TIPOS` (`boletim`, `artigo`).
- É preciso informar `conteudo`, `arquivo_pdf` ou os dois.
- `numero_edicao` só se aplica a boletim.
- Tamanho máximo do PDF: 10 MB (padrão proposto, a confirmar).
- O `ImagemService` atual só trata imagens. O upload do PDF precisa de tratamento próprio, com a mesma limpeza de arquivo órfão feita para imagens de eventos.

## Contrato de dados do model `Texto`

`App\Models\Texto` espelha `Evento`. Os campos compostos saem em camelCase, como em eventos (`imagemUrl`, `videoUrl`).

`paraPublico()` retorna:

```json
{
  "id": 1,
  "tipo": "boletim",
  "titulo": "Boletim LACIS nº 1",
  "resumo": "…",
  "conteudo": "## Nesta edição …",
  "autor": "Equipe LACIS",
  "dataPublicacao": "2026-09-15",
  "numeroEdicao": "1",
  "imagemUrl": null,
  "pdfUrl": null
}
```

`imagemUrl` e `pdfUrl` são `null` quando não há arquivo. `paraAdmin()` devolve o mesmo conteúdo mais `publicado`, `created_at` e `updated_at` (ISO 8601).

`paraPublico()` inclui `conteudo`. Se a listagem pública ficar pesada, a tarefa 7 pode criar uma variante sem `conteudo`.

O frontend deve renderizar o `conteudo` como Markdown sem aceitar HTML cru.

## Como criar a tabela e popular com exemplos

Dentro de `backend/`:

```
php artisan migrate
php artisan db:seed --class=TextosSeeder
```

O seeder cria 2 boletins e 3 artigos. Um dos artigos é rascunho (`publicado = false`). Como o `EventosSeeder`, ele não é chamado pelo `DatabaseSeeder` e precisa ser rodado com `--class`.

Arquivos desta tarefa:

- `backend/database/migrations/2026_11_06_000000_create_textos_table.php`
- `backend/app/Models/Texto.php`
- `backend/database/seeders/TextosSeeder.php`
- `backend/tests/Feature/TextosMigrationTest.php`, `TextoModelTest.php` e `TextosSeederTest.php`
- `docs/der-conteudo.ps1` e `docs/der-conteudo.png` (painel TEXTOS)

## Decisões e pontos em aberto

Decisões tomadas com o responsável pela tarefa:

- Os campos do DER foram mantidos, com as convenções da tabela real de eventos (`imagem` em vez de `imagem_capa`).
- A mesma tabela guarda boletins e artigos, diferenciados por `tipo`.
- `conteudo` é texto puro ou Markdown, sem HTML de editor rico.

A confirmar com o Henrique (foi assumido o padrão indicado):

1. `numero_edicao` como `string(50)`. A alternativa é um inteiro.
2. `tipo` com os valores `boletim` e `artigo`, sem valor padrão no banco.
3. `conteudo` em Markdown.
4. O model `Texto` foi criado nesta tarefa. A tarefa 7 cria Repository, Controller e rotas.

Observações sobre o projeto:

- O painel EVENTOS do DER (`docs/der-conteudo.png`) está desatualizado em relação à tabela real. O DER tem `descricao`, `inicio`, `termino`, `modalidade`, `cidade`, `uf` e `imagem_capa`. A migration tem `resumo`, `data`, `horario`, `local`, `imagem`, `video_url` e `link`. Esse painel não foi alterado.
- `DatabaseSeeder` referencia `App\Models\User`, que não existe, então `php artisan db:seed` sem `--class` falha.
- `backend/.env.example` usa `DB_CONNECTION=sqlite`, enquanto o README do projeto cita MySQL. A migration usa só tipos comuns aos dois bancos.
