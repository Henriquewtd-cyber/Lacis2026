<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('textos', function (Blueprint $table) {
            $table->id();
            $table->string('tipo', 20);                       // 'boletim' ou 'artigo' (validado na API)
            $table->string('titulo');
            $table->text('resumo')->nullable();
            $table->longText('conteudo')->nullable();         // Markdown ou texto puro
            $table->string('arquivo_pdf')->nullable();        // caminho no disco 'public'
            $table->string('autor')->nullable();
            $table->date('data_publicacao');
            $table->string('numero_edicao', 50)->nullable();  // so para boletim

            $table->string('imagem')->nullable();             // caminho no disco 'public'

            $table->boolean('publicado')->default(false);

            $table->timestamps();

            $table->index(['publicado', 'data_publicacao']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('textos');
    }
};
