<?php

namespace Tests\Feature;

use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class TextosMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_tabela_textos_tem_as_colunas_esperadas(): void
    {
        $this->assertTrue(Schema::hasTable('textos'));
        $this->assertTrue(Schema::hasColumns('textos', [
            'id', 'tipo', 'titulo', 'resumo', 'conteudo', 'arquivo_pdf', 'autor',
            'data_publicacao', 'numero_edicao', 'imagem', 'publicado',
            'created_at', 'updated_at',
        ]));
    }

    public function test_campos_opcionais_aceitam_null_e_publicado_comeca_como_rascunho(): void
    {
        DB::table('textos')->insert([
            'tipo'            => 'artigo',
            'titulo'          => 'Texto minimo',
            'data_publicacao' => '2026-11-06',
        ]);

        $linha = DB::table('textos')->first();

        $this->assertNull($linha->resumo);
        $this->assertNull($linha->conteudo);
        $this->assertNull($linha->arquivo_pdf);
        $this->assertNull($linha->autor);
        $this->assertNull($linha->numero_edicao);
        $this->assertNull($linha->imagem);
        $this->assertEquals(0, $linha->publicado);
    }

    public function test_campos_obrigatorios_nao_aceitam_null(): void
    {
        foreach (['tipo', 'titulo', 'data_publicacao'] as $campo) {
            $dados = [
                'tipo'            => 'artigo',
                'titulo'          => 'Texto',
                'data_publicacao' => '2026-11-06',
            ];
            unset($dados[$campo]);

            try {
                DB::table('textos')->insert($dados);
                $this->fail("O campo '$campo' deveria ser obrigatorio.");
            } catch (QueryException $e) {
                $this->assertStringContainsString($campo, $e->getMessage());
            }
        }
    }

    public function test_tabelas_existentes_continuam_presentes(): void
    {
        $this->assertTrue(Schema::hasTable('cidades'));
        $this->assertTrue(Schema::hasTable('eventos'));
    }
}
