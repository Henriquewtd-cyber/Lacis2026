<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Texto;

class TextosSeeder extends Seeder
{
    public function run(): void
    {
        // 'tipo' e texto livre; boletim e artigo sao apenas exemplos.
        $textos = [
            [
                'tipo'            => 'boletim',
                'titulo'          => 'Boletim LACIS nº 1',
                'resumo'          => 'Primeira edição do boletim, com as atividades do laboratório.',
                'conteudo'        => "Nesta edição:\n\nApresentação do laboratório.\nAgenda de atividades.\nDirigentes de cultura.",
                'autor'           => 'Equipe LACIS',
                'data_publicacao' => '2026-09-15',
                'numero_edicao'   => '1',
                'publicado'       => true,
            ],
            [
                'tipo'            => 'boletim',
                'titulo'          => 'Boletim LACIS nº 2',
                'resumo'          => 'Segunda edição, com a cobertura do encontro de dirigentes.',
                'conteudo'        => "Nesta edição:\n\nCobertura do Encontro de Dirigentes na ECA-USP.",
                'autor'           => 'Equipe LACIS',
                'data_publicacao' => '2026-11-10',
                'numero_edicao'   => '2',
                'publicado'       => true,
            ],
            [
                'tipo'            => 'artigo',
                'titulo'          => 'Gestão cultural nos municípios brasileiros',
                'resumo'          => 'Panorama da organização da cultura nas prefeituras.',
                'conteudo'        => "Gestão cultural\n\nTexto de exemplo, em parágrafos simples.\n\nSegundo parágrafo do texto de exemplo.",
                'autor'           => 'Maria Souza',
                'data_publicacao' => '2026-10-02',
                'publicado'       => true,
            ],
            [
                'tipo'            => 'artigo',
                'titulo'          => 'Políticas públicas de cultura: uma revisão',
                'resumo'          => 'Revisão da literatura sobre políticas culturais.',
                'conteudo'        => "Políticas públicas\n\nTexto de exemplo.",
                'autor'           => 'João Pereira',
                'data_publicacao' => '2026-11-20',
                'publicado'       => true,
            ],
            [
                'tipo'            => 'artigo',
                'titulo'          => 'Rascunho: dados dos dirigentes de cultura',
                'resumo'          => 'Texto ainda em elaboração.',
                'conteudo'        => 'Rascunho.',
                'autor'           => 'Equipe LACIS',
                'data_publicacao' => '2026-12-15',
                'publicado'       => false,
            ],
        ];

        foreach ($textos as $dados) {
            Texto::create($dados);
        }
    }
}
