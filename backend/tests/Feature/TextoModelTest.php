<?php

namespace Tests\Feature;

use App\Models\Texto;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TextoModelTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    private function criarTexto(array $dados = []): Texto
    {
        return Texto::create($dados + [
            'tipo'            => 'artigo',
            'titulo'          => 'Politicas culturais nos municipios',
            'resumo'          => 'Panorama geral.',
            'conteudo'        => "Primeiro paragrafo.\n\nSegundo paragrafo.",
            'autor'           => 'Equipe LACIS',
            'data_publicacao' => '2026-11-06',
            'publicado'       => true,
        ]);
    }

    public function test_tipo_e_categoria_livre_em_texto(): void
    {
        $texto = $this->criarTexto(['tipo' => 'Relatório de pesquisa'])->fresh();

        $this->assertSame('Relatório de pesquisa', $texto->tipo);
        $this->assertSame('Relatório de pesquisa', $texto->paraPublico()['tipo']);
    }

    public function test_conteudo_e_guardado_como_texto_simples_sem_alteracao(): void
    {
        $conteudo = "Linha 1\nLinha 2 com # e ** que nao sao formatacao.";

        $texto = $this->criarTexto(['conteudo' => $conteudo])->fresh();

        $this->assertSame($conteudo, $texto->conteudo);
        $this->assertSame($conteudo, $texto->paraPublico()['conteudo']);
    }

    public function test_casts_de_data_e_publicado(): void
    {
        $texto = $this->criarTexto(['publicado' => 1])->fresh();

        $this->assertSame('2026-11-06', $texto->data_publicacao->format('Y-m-d'));
        $this->assertTrue($texto->publicado);
    }

    public function test_para_publico_usa_camel_case_e_urls_nulas_sem_arquivo(): void
    {
        $dados = $this->criarTexto()->paraPublico();

        $this->assertSame(
            ['id', 'tipo', 'titulo', 'resumo', 'conteudo', 'autor', 'dataPublicacao', 'numeroEdicao', 'imagemUrl', 'pdfUrl'],
            array_keys($dados)
        );
        $this->assertSame('2026-11-06', $dados['dataPublicacao']);
        $this->assertNull($dados['numeroEdicao']);
        $this->assertNull($dados['imagemUrl']);
        $this->assertNull($dados['pdfUrl']);
    }

    public function test_para_publico_monta_urls_dos_arquivos(): void
    {
        $dados = $this->criarTexto([
            'tipo'          => 'boletim',
            'numero_edicao' => '12/2026',
            'imagem'        => 'textos/capa.webp',
            'arquivo_pdf'   => 'textos/boletim-12.pdf',
        ])->paraPublico();

        $this->assertSame('boletim', $dados['tipo']);
        $this->assertSame('12/2026', $dados['numeroEdicao']);
        $this->assertSame(Storage::disk('public')->url('textos/capa.webp'), $dados['imagemUrl']);
        $this->assertSame(Storage::disk('public')->url('textos/boletim-12.pdf'), $dados['pdfUrl']);
    }

    public function test_para_admin_inclui_publicado_e_datas(): void
    {
        $dados = $this->criarTexto(['publicado' => false])->paraAdmin();

        $this->assertFalse($dados['publicado']);
        $this->assertNotNull($dados['created_at']);
        $this->assertNotNull($dados['updated_at']);
        $this->assertArrayHasKey('pdfUrl', $dados);
    }

    public function test_para_publico_nao_expoe_publicado_nem_datas_de_registro(): void
    {
        $dados = $this->criarTexto()->paraPublico();

        $this->assertArrayNotHasKey('publicado', $dados);
        $this->assertArrayNotHasKey('created_at', $dados);
        $this->assertArrayNotHasKey('updated_at', $dados);
    }
}
