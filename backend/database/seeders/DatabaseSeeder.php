<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     *
     * Nao carrega dados de exemplo de proposito: os seeders de exemplo criam
     * registros novos a cada execucao e nao devem rodar por engano em producao.
     * Rode-os pelo nome:
     *   php artisan db:seed --class=EventosSeeder
     *   php artisan db:seed --class=TextosSeeder
     */
    public function run(): void
    {
        //
    }
}
