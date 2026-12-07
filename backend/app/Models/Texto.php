<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Texto extends Model
{
    public const TIPO_BOLETIM = 'boletim';
    public const TIPO_ARTIGO = 'artigo';
    public const TIPOS = [self::TIPO_BOLETIM, self::TIPO_ARTIGO];

    protected $table = 'textos';

    protected $fillable = [
        'tipo',
        'titulo',
        'resumo',
        'conteudo',
        'arquivo_pdf',
        'autor',
        'data_publicacao',
        'numero_edicao',
        'imagem',
        'publicado',
    ];

    protected $casts = [
        'data_publicacao' => 'date:Y-m-d',
        'publicado' => 'boolean',
    ];

    /**
     * Formato que as paginas publicas de textos do frontend consomem.
     * Os campos compostos saem em camelCase, como em Evento::paraPublico().
     */
    public function paraPublico(): array
    {
        return [
            'id'             => $this->id,
            'tipo'           => $this->tipo,
            'titulo'         => $this->titulo,
            'resumo'         => $this->resumo,
            'conteudo'       => $this->conteudo,
            'autor'          => $this->autor,
            'dataPublicacao' => $this->data_publicacao?->format('Y-m-d'),
            'numeroEdicao'   => $this->numero_edicao,
            'imagemUrl'      => $this->imagem ? Storage::disk('public')->url($this->imagem) : null,
            'pdfUrl'         => $this->arquivo_pdf ? Storage::disk('public')->url($this->arquivo_pdf) : null,
        ];
    }

    /**
     * Formato do painel admin: o mesmo do publico mais o status e as datas de registro.
     */
    public function paraAdmin(): array
    {
        return $this->paraPublico() + [
            'publicado'  => $this->publicado,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
