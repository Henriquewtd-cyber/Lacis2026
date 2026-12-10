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
            $table->string('tipo', 50);                       // categoria em texto livre (ex.: boletim, artigo); lista ainda a definir
            $table->string('titulo');
            $table->text('resumo')->nullable();
            $table->longText('conteudo')->nullable();         // texto simples
            $table->string('arquivo_pdf')->nullable();        // caminho no disco 'public'
            $table->string('autor')->nullable();
            $table->date('data_publicacao');
            $table->string('numero_edicao', 50)->nullable();  // opcional, texto livre (ex.: '12' ou '12/2026')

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
