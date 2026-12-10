# Banco de dados de textos

Documento da tarefa 8 (banco de dados de textos). Serve de contrato para as tarefas 5 (frontend de textos), 6 (frontend de administração) e 7 (backend de textos).

A tabela espelha a de eventos (`eventos`), com os campos do painel TEXTOS do DER (`docs/der-conteudo.png`).

## Esquema da tabela `textos`

| Coluna | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `id` | bigint, PK | sim | Identificador. |
| `tipo` | string(50) | sim | Categoria do texto, em texto livre (por exemplo `boletim` ou `artigo`). A lista de categorias ainda será definida. Sem valor padrão no banco. |
| `titulo` | string(255) | sim | Título do texto. |
| `resumo` | text | não | Resumo exibido nas listagens. |
| `conteudo` | longText | não | Corpo do texto, em texto simples. |
| `arquivo_pdf` | string(255) | não | Caminho do PDF no disco `public`. |
| `autor` | string(255) | não | Nome do autor, em texto livre. |
| `data_publicacao` | date | sim | Data de publicação (`AAAA-MM-DD`). |
| `numero_edicao` | string(50) | não | Número da edição, em texto livre (ex.: `12` ou `12/2026`). |
| `imagem` | string(255) | não | Caminho da imagem de capa no disco `public`. |
| `publicado` | boolean | sim, padrão `false` | O texto começa como rascunho e só aparece no site depois de publicado. |
| `created_at`, `updated_at` | timestamp | não | Preenchidos pelo Laravel. |

Índice: `(publicado, data_publicacao)`, o mesmo formato de `(publicado, data)` em eventos.

```mermaid
erDiagram
    TEXTOS {
        bigint id PK
        string tipo "50, categoria em texto livre"
        string titulo "255"
        text resumo "nullable"
        longtext conteudo "nullable, texto simples"
        string arquivo_pdf "nullable, disco public"
        string autor "255, nullable"
        date data_publicacao
        string numero_edicao "50, nullable"
        string imagem "nullable, disco public"
        boolean publicado "default false"
        timestamp created_at
        timestamp updated_at
    }
```

A tabela é independente, sem chaves estrangeiras, como as demais. `autor` é texto livre porque o projeto não tem tabela de usuários: existe um único administrador, definido no `.env`.

## Regras que ficam na validação do backend (tarefa 7)

O banco não aplica estas regras. A validação das requisições (como em `EventosController::regras()`) precisa aplicá-las:

- `tipo` é obrigatório, em texto de até 50 caracteres. Não há lista fixa de valores. Quando as categorias forem definidas, a lista pode entrar na validação sem alterar o banco.
- É preciso informar `conteudo`, `arquivo_pdf` ou os dois.
- `numero_edicao` é opcional, com até 50 caracteres.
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
  "conteudo": "Nesta edição:\n\nApresentação do laboratório. …",
  "autor": "Equipe LACIS",
  "dataPublicacao": "2026-09-15",
  "numeroEdicao": "1",
  "imagemUrl": null,
  "pdfUrl": null
}
```

`imagemUrl` e `pdfUrl` são `null` quando não há arquivo. `paraAdmin()` devolve o mesmo conteúdo mais `publicado`, `created_at` e `updated_at` (ISO 8601).

`paraPublico()` inclui `conteudo`. Se a listagem pública ficar pesada, a tarefa 7 pode criar uma variante sem `conteudo`.

O `conteudo` é texto simples. O frontend deve exibi-lo preservando as quebras de linha (por exemplo com `white-space: pre-line`) e sem interpretar HTML, ou seja, sem `dangerouslySetInnerHTML`.

## Como criar a tabela e popular com exemplos

Dentro de `backend/`:

```
php artisan migrate
php artisan db:seed --class=TextosSeeder
```

O seeder cria 2 boletins e 3 artigos, que são só exemplos de `tipo`. Um dos artigos é rascunho (`publicado = false`). Como o `EventosSeeder`, ele não é chamado pelo `DatabaseSeeder` e precisa ser rodado com `--class`, porque cria registros novos a cada execução.

Para rodar os testes, use PHP 8.4 (veja as observações abaixo):

```
vendor/bin/phpunit
```

Arquivos desta tarefa:

- `backend/database/migrations/2026_11_06_000000_create_textos_table.php`
- `backend/app/Models/Texto.php`
- `backend/database/seeders/TextosSeeder.php`
- `backend/database/seeders/DatabaseSeeder.php` (remoção da referência ao `User`)
- `backend/tests/Feature/TextosMigrationTest.php`, `TextoModelTest.php` e `TextosSeederTest.php`
- `docs/der-conteudo.ps1` e `docs/der-conteudo.png` (painéis TEXTOS e EVENTOS)

## Decisões e pontos em aberto

Decisões confirmadas com o Henrique:

- Os campos do DER foram mantidos, com as convenções da tabela real de eventos (`imagem` em vez de `imagem_capa`).
- A mesma tabela guarda os textos de todas as categorias, diferenciados por `tipo`.
- `tipo` é uma string livre. As categorias serão definidas depois, com o professor.
- `numero_edicao` é uma string de até 50 caracteres.
- `conteudo` é texto simples, não Markdown e sem HTML.
- O model `Texto` foi criado nesta tarefa. A tarefa 7 cria Repository, Controller e rotas.

Em aberto:

- Lista de categorias de `tipo`. Enquanto ela não existir, o sistema não sabe quais textos são boletins, e `numero_edicao` é opcional para todos.

Observações sobre o projeto:

- O painel EVENTOS do DER foi atualizado para as colunas da migration: `resumo`, `data`, `horario`, `local`, `imagem`, `video_url` e `link`.
- O `DatabaseSeeder` não referencia mais `App\Models\User`, que não existe, e não carrega dados de exemplo. `config/auth.php` e `database/factories/UserFactory.php` ainda citam esse model. Não foram alterados, porque são o padrão do Laravel e nada os usa.
- O `composer.lock` fixa pacotes Symfony 8.1, que exigem PHP 8.4.1 ou superior, enquanto o `composer.json` pede `^8.3`. Na prática, o backend só instala com PHP 8.4. O arquivo não foi alterado, e a origem dos pacotes será verificada depois.
- `backend/.env.example` usa `DB_CONNECTION=sqlite`, enquanto o README do projeto cita MySQL. A migration usa só tipos comuns aos dois bancos.
