<?php

namespace Tests\Feature;

use App\Models\Texto;
use Database\Seeders\TextosSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TextosSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_cria_boletins_artigos_e_um_rascunho(): void
    {
        $this->seed(TextosSeeder::class);

        $this->assertSame(5, Texto::count());
        $this->assertSame(2, Texto::where('tipo', Texto::TIPO_BOLETIM)->count());
        $this->assertSame(3, Texto::where('tipo', Texto::TIPO_ARTIGO)->count());
        $this->assertSame(4, Texto::where('publicado', true)->count());
        $this->assertSame(1, Texto::where('publicado', false)->count());
    }

    public function test_boletins_do_seeder_tem_numero_de_edicao(): void
    {
        $this->seed(TextosSeeder::class);

        $this->assertSame(
            0,
            Texto::where('tipo', Texto::TIPO_BOLETIM)->whereNull('numero_edicao')->count()
        );
    }
}
