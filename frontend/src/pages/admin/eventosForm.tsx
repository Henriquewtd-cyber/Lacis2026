import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../../components/navbar";
import { getToken, tokenValido } from "../../auth";

const API_URL = import.meta.env.VITE_API_URL ?? "";

const ENDPOINT = `${API_URL}/api/admin/eventos`;
const ENDPOINT_ESCRITA = `${API_URL}/api/eventos`;

// Sem Content-Type de propósito: com FormData o navegador define o multipart sozinho.
// O Accept faz o Laravel responder JSON (em vez de redirecionar para HTML).
const cabecalhos = () => ({
    Accept: "application/json",
    Authorization: `Bearer ${getToken()}`,
});

const MSG_SESSAO = "Sessão expirada ou sem permissão. Saia e entre novamente.";
const TAMANHO_MAX_IMAGEM = 5 * 1024 * 1024; // 5 MB, igual à validação do backend

// Formato devolvido por GET /api/admin/eventos/{id} (paraAdmin)
type Evento = {
    id: number;
    titulo: string;
    resumo: string | null;
    data: string; // "2026-11-25"
    horario: string | null; // "5h às 17h"
    local: string | null;
    imagemUrl: string | null;
    videoUrl: string | null;
    link: string | null;
    publicado: boolean;
};

type FormState = {
    titulo: string;
    resumo: string;
    data: string; // "25/11/2026" (como o usuário vê)
    inicio: string; // "09:00"
    fim: string; // "17:00"
    local: string;
    videoUrl: string;
    link: string;
};

const vazio: FormState = {
    titulo: "",
    resumo: "",
    data: "",
    inicio: "",
    fim: "",
    local: "",
    videoUrl: "",
    link: "",
};

// ---------- data (dd/mm/aaaa) ----------

const soDigitos = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);

function mascaraData(v: string) {
    const d = soDigitos(v, 8);
    if (d.length <= 2) return d;
    if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
    return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

// "25/11/2026" -> "2026-11-25" (null se a data não existir, como 31/02/2026)
function dataParaIso(br: string): string | null {
    const m = br.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!m) return null;
    const [, dia, mes, ano] = m;
    const d = new Date(Number(ano), Number(mes) - 1, Number(dia));
    const existe =
        d.getFullYear() === Number(ano) &&
        d.getMonth() === Number(mes) - 1 &&
        d.getDate() === Number(dia);
    return existe ? `${ano}-${mes}-${dia}` : null;
}

// "2026-11-25" -> "25/11/2026"
const isoParaData = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

// ---------- horário (HH:MM, 24h) ----------

function mascaraHora(v: string) {
    const d = soDigitos(v, 4);
    return d.length <= 2 ? d : `${d.slice(0, 2)}:${d.slice(2)}`;
}

function horaValida(h: string) {
    const m = h.match(/^(\d{2}):(\d{2})$/);
    return !!m && Number(m[1]) <= 23 && Number(m[2]) <= 59;
}

// "05:00" -> "5h" | "17:30" -> "17h30"
function formatarHora(h: string) {
    const [hh, mm] = h.split(":");
    return `${Number(hh)}h${mm === "00" ? "" : mm}`;
}

// Lê horários já cadastrados: "5h às 17h", "19h30 às 21h", "19:30"...
function lerHorario(texto: string) {
    const achados = [...texto.matchAll(/(\d{1,2})(?:h(\d{2})?|:(\d{2}))/gi)];
    const paraHora = (m: RegExpMatchArray) => `${m[1].padStart(2, "0")}:${m[2] ?? m[3] ?? "00"}`;
    return {
        inicio: achados[0] ? paraHora(achados[0]) : "",
        fim: achados[1] ? paraHora(achados[1]) : "",
    };
}

// ---------- visual ----------

const input =
    "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 " +
    "placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-300";

function Campo({ id, rotulo, children }: { id: string; rotulo: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className="text-sm font-medium text-slate-700">
                {rotulo}
            </label>
            {children}
        </div>
    );
}

// O Laravel devolve erros de validação (422) como { message, errors: { campo: ["..."] } }
async function lerErro(res: Response): Promise<string> {
    try {
        const corpo = await res.json();
        if (corpo?.errors) {
            return (Object.values(corpo.errors) as string[][]).flat().join(" ");
        }
        if (corpo?.message) return corpo.message;
    } catch {
        // corpo não é JSON
    }
    return `Não foi possível salvar o evento (erro ${res.status}).`;
}

// Serve para criar (/admin/eventos/novo) e editar (/admin/eventos/:id/editar)
export default function EventosForm() {
    const navigate = useNavigate();
    const { id } = useParams();
    const editando = Boolean(id);

    const [form, setForm] = useState<FormState>(vazio);
    const [publicado, setPublicado] = useState(true); // evento novo já nasce publicado
    const [imagemNova, setImagemNova] = useState<File | null>(null);
    const [imagemAtual, setImagemAtual] = useState<string | null>(null);
    const [removerImagem, setRemoverImagem] = useState(false);
    const [carregando, setCarregando] = useState(editando);
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const [falhouCarregar, setFalhouCarregar] = useState(false);
    const [horarioAntigo, setHorarioAntigo] = useState<string | null>(null);

    useEffect(() => {
        if (!tokenValido()) {
            navigate("/login");
            return;
        }
        if (!id) return;

        let ativo = true;

        fetch(`${ENDPOINT}/${id}`, { headers: cabecalhos() })
            .then((res) => {
                if (res.status === 401 || res.status === 403) throw new Error(MSG_SESSAO);
                if (!res.ok) throw new Error(`Não foi possível carregar o evento (erro ${res.status}).`);
                return res.json();
            })
            .then((e: Evento) => {
                if (!ativo) return;
                const { inicio, fim } = lerHorario(e.horario ?? "");
                // horário em texto livre que não deu para interpretar: avisa em vez de apagar em silêncio
                if (e.horario && !inicio) setHorarioAntigo(e.horario);
                setForm({
                    titulo: e.titulo,
                    resumo: e.resumo ?? "",
                    data: isoParaData(e.data),
                    inicio,
                    fim,
                    local: e.local ?? "",
                    videoUrl: e.videoUrl ?? "",
                    link: e.link ?? "",
                });
                setPublicado(e.publicado);
                setImagemAtual(e.imagemUrl);
            })
            .catch((e) => {
                if (!ativo) return;
                setFalhouCarregar(true);
                setErro(
                    e instanceof SyntaxError
                        ? "O servidor não respondeu JSON. Confira a URL da API."
                        : e instanceof Error
                          ? e.message
                          : "Não foi possível carregar o evento."
                );
            })
            .finally(() => {
                if (ativo) setCarregando(false);
            });

        return () => {
            ativo = false;
        };
    }, [id, navigate]);

    function atualizar(nome: keyof FormState, valor: string) {
        setForm((atual) => ({ ...atual, [nome]: valor }));
    }

    function escolherImagem(e: ChangeEvent<HTMLInputElement>) {
        const arquivo = e.target.files?.[0] ?? null;
        if (arquivo && arquivo.size > TAMANHO_MAX_IMAGEM) {
            setErro("A imagem deve ter no máximo 5 MB.");
            e.target.value = "";
            setImagemNova(null);
            return;
        }
        setErro(null);
        setImagemNova(arquivo);
    }

    async function enviar(e: FormEvent) {
        e.preventDefault();
        setErro(null);

        const dataIso = dataParaIso(form.data);
        if (!dataIso) {
            setErro("Data inválida. Use o formato dd/mm/aaaa, por exemplo 25/11/2026.");
            return;
        }
        if (!horaValida(form.inicio) || !horaValida(form.fim)) {
            setErro("Horário inválido. Use o formato 24h, por exemplo 09:00 e 17:00.");
            return;
        }
        if (form.fim <= form.inicio) {
            setErro("O horário de término deve ser depois do início.");
            return;
        }

        setEnviando(true);

        // O backend recebe multipart (por causa da imagem) e usa nomes em snake_case
        const dados = new FormData();
        dados.append("titulo", form.titulo.trim());
        dados.append("resumo", form.resumo.trim());
        dados.append("data", dataIso);
        // aparece no site como, por exemplo, "5h às 17h"
        dados.append("horario", `${formatarHora(form.inicio)} às ${formatarHora(form.fim)}`);
        dados.append("local", form.local.trim());
        // vazio vira null no Laravel (limpa o campo ao editar)
        dados.append("video_url", form.videoUrl.trim());
        dados.append("link", form.link.trim());
        dados.append("publicado", publicado ? "1" : "0");
        if (imagemNova) {
            dados.append("imagem", imagemNova);
        } else if (removerImagem) {
            dados.append("imagem_remover", "1");
        }
        // Com arquivo, o PHP só lê multipart em POST: o Laravel trata como PUT por causa do _method
        if (editando) dados.append("_method", "PUT");

        try {
            const res = await fetch(editando ? `${ENDPOINT_ESCRITA}/${id}` : ENDPOINT_ESCRITA, {
                method: "POST",
                headers: cabecalhos(),
                body: dados,
            });

            if (res.status === 401 || res.status === 403) throw new Error(MSG_SESSAO);
            if (!res.ok) throw new Error(await lerErro(res));

            navigate("/admin/eventos");
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível salvar o evento.");
            setEnviando(false);
        }
    }

    return (
        <div className="min-h-screen bg-slate-50">
            <Navbar />
            <main className="max-w-5xl mx-auto px-4 py-10">
                <h1 className="text-xl font-semibold text-slate-900">
                    {editando ? "Editar evento" : "Novo evento"}
                </h1>

                {carregando ? (
                    <p className="mt-6 text-sm text-slate-600">Carregando evento...</p>
                ) : falhouCarregar ? (
                    <div className="mt-6">
                        <p role="alert" className="text-sm text-red-600">
                            {erro}
                        </p>
                        <Link to="/admin/eventos" className="mt-3 inline-block text-sm text-slate-700 underline">
                            Voltar para a lista de eventos
                        </Link>
                    </div>
                ) : (
                    <form
                        onSubmit={enviar}
                        className="mt-6 flex max-w-2xl flex-col gap-5 rounded-lg border border-slate-200 bg-white p-6"
                    >
                        <Campo id="titulo" rotulo="Título">
                            <input
                                id="titulo"
                                required
                                className={input}
                                value={form.titulo}
                                onChange={(e) => atualizar("titulo", e.target.value)}
                            />
                        </Campo>

                        <Campo id="resumo" rotulo="Resumo">
                            <textarea
                                id="resumo"
                                required
                                rows={4}
                                className={input}
                                value={form.resumo}
                                onChange={(e) => atualizar("resumo", e.target.value)}
                            />
                        </Campo>

                        <div className="grid gap-5 sm:grid-cols-3">
                            <Campo id="data" rotulo="Data">
                                <input
                                    id="data"
                                    required
                                    inputMode="numeric"
                                    autoComplete="off"
                                    maxLength={10}
                                    placeholder="dd/mm/aaaa"
                                    className={input}
                                    value={form.data}
                                    onChange={(e) => atualizar("data", mascaraData(e.target.value))}
                                />
                            </Campo>
                            <Campo id="inicio" rotulo="Início">
                                <input
                                    id="inicio"
                                    required
                                    inputMode="numeric"
                                    autoComplete="off"
                                    maxLength={5}
                                    placeholder="09:00"
                                    className={input}
                                    value={form.inicio}
                                    onChange={(e) => atualizar("inicio", mascaraHora(e.target.value))}
                                />
                            </Campo>
                            <Campo id="fim" rotulo="Término">
                                <input
                                    id="fim"
                                    required
                                    inputMode="numeric"
                                    autoComplete="off"
                                    maxLength={5}
                                    placeholder="17:00"
                                    className={input}
                                    value={form.fim}
                                    onChange={(e) => atualizar("fim", mascaraHora(e.target.value))}
                                />
                            </Campo>
                        </div>
                        <p className="-mt-3 text-xs text-slate-500">
                            Horário no formato 24h. No site aparece como, por exemplo, 5h às 17h.
                        </p>
                        {horarioAntigo && (
                            <p className="-mt-3 text-sm text-slate-600">
                                Horário cadastrado: {horarioAntigo}. Preencha início e término para substituí-lo.
                            </p>
                        )}

                        <Campo id="local" rotulo="Local">
                            <input
                                id="local"
                                required
                                className={input}
                                value={form.local}
                                onChange={(e) => atualizar("local", e.target.value)}
                            />
                        </Campo>

                        <Campo id="imagem" rotulo="Imagem (opcional)">
                            {imagemAtual && !imagemNova && !removerImagem && (
                                <img
                                    src={imagemAtual}
                                    alt="Imagem atual do evento"
                                    className="mb-1 h-32 w-auto max-w-full rounded-md border border-slate-200 object-cover"
                                />
                            )}
                            <input
                                id="imagem"
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif,image/bmp"
                                onChange={escolherImagem}
                                className="text-sm text-slate-700 file:mr-3 file:rounded-md file:border file:border-slate-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:text-slate-700 hover:file:bg-slate-100"
                            />
                            <p className="text-xs text-slate-500">JPEG, PNG, WebP, GIF ou BMP, até 5 MB.</p>
                            {imagemAtual && !imagemNova && (
                                <label className="mt-1 flex items-center gap-2 text-sm text-slate-700">
                                    <input
                                        type="checkbox"
                                        checked={removerImagem}
                                        onChange={(e) => setRemoverImagem(e.target.checked)}
                                    />
                                    Remover imagem atual
                                </label>
                            )}
                        </Campo>

                        <Campo id="videoUrl" rotulo="Link do vídeo (opcional)">
                            <input
                                id="videoUrl"
                                type="url"
                                placeholder="https://"
                                className={input}
                                value={form.videoUrl}
                                onChange={(e) => atualizar("videoUrl", e.target.value)}
                            />
                        </Campo>

                        <Campo id="link" rotulo="Link do evento (opcional)">
                            <input
                                id="link"
                                type="url"
                                placeholder="https://"
                                className={input}
                                value={form.link}
                                onChange={(e) => atualizar("link", e.target.value)}
                            />
                        </Campo>

                        <label className="flex items-start gap-3 rounded-md border border-slate-200 bg-slate-50 p-3">
                            <input
                                type="checkbox"
                                className="mt-0.5"
                                checked={publicado}
                                onChange={(e) => setPublicado(e.target.checked)}
                            />
                            <span className="text-sm text-slate-700">
                                <span className="block font-medium text-slate-900">Publicar na programação</span>
                                Desmarque para salvar como rascunho: o evento fica só no admin e não aparece no site.
                            </span>
                        </label>

                        {erro && (
                            <p role="alert" className="text-sm text-red-600">
                                {erro}
                            </p>
                        )}

                        <div className="flex items-center gap-3">
                            <button
                                type="submit"
                                disabled={enviando}
                                className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
                            >
                                {enviando ? "Salvando..." : "Salvar evento"}
                            </button>
                            <Link
                                to="/admin/eventos"
                                className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                            >
                                Cancelar
                            </Link>
                        </div>
                    </form>
                )}
            </main>
        </div>
    );
}