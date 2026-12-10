import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../../components/navbar";
import { getToken, tokenValido } from "../../auth";

const API_URL = import.meta.env.VITE_API_URL ?? "";

const ENDPOINT = `${API_URL}/api/admin/eventos`;
const ENDPOINT_ESCRITA = `${API_URL}/api/eventos`;


const cabecalhos = () => ({
    Accept: "application/json",
    Authorization: `Bearer ${getToken()}`,
});

const MSG_SESSAO = "Sessão expirada ou sem permissão. Saia e entre novamente.";

type Evento = {
    id: number;
    titulo: string;
    data: string; // "2026-11-25"
    horario: string | null;
    local: string | null;
    publicado: boolean;
};


function formatarData(iso: string) {
    return iso.slice(0, 10).split("-").reverse().join("/");
}

export default function AdminEventos() {
    const navigate = useNavigate();
    const [eventos, setEventos] = useState<Evento[] | null>(null);
    const [erro, setErro] = useState<string | null>(null);
    const [excluindoId, setExcluindoId] = useState<number | null>(null);

    useEffect(() => {
        if (!tokenValido()) {
            navigate("/login");
            return;
        }

        let ativo = true;

        fetch(ENDPOINT, { headers: cabecalhos() })
            .then((res) => {
                if (res.status === 401 || res.status === 403) throw new Error(MSG_SESSAO);
                if (!res.ok) {
                    throw new Error(`Não foi possível carregar os eventos (erro ${res.status}).`);
                }
                return res.json();
            })
            .then((dados) => {
                if (!ativo) return;
                const lista: Evento[] = Array.isArray(dados) ? dados : (dados.data ?? []);
                // mais recentes primeiro
                setEventos([...lista].sort((a, b) => b.data.localeCompare(a.data)));
            })
            .catch((e) => {
                if (!ativo) return;
                setErro(
                    e instanceof SyntaxError
                        ? "O servidor não respondeu JSON. Confira a URL da API."
                        : e instanceof Error
                          ? e.message
                          : "Não foi possível carregar os eventos."
                );
            });

        return () => {
            ativo = false;
        };
    }, [navigate]);

    async function excluir(evento: Evento) {
        const confirmou = window.confirm(
            `Excluir o evento "${evento.titulo}"? Essa ação não pode ser desfeita.`
        );
        if (!confirmou) return;

        setExcluindoId(evento.id);
        setErro(null);

        try {
            const res = await fetch(`${ENDPOINT_ESCRITA}/${evento.id}`, {
                method: "DELETE",
                headers: cabecalhos(),
            });

            if (res.status === 401 || res.status === 403) throw new Error(MSG_SESSAO);
            if (!res.ok) throw new Error(`Não foi possível excluir o evento (erro ${res.status}).`);

            setEventos((atual) => atual?.filter((e) => e.id !== evento.id) ?? null);
        } catch (e) {
            setErro(e instanceof Error ? e.message : "Não foi possível excluir o evento.");
        } finally {
            setExcluindoId(null);
        }
    }

    return (
        <div className="min-h-screen bg-slate-50">
            <Navbar />
            <main className="max-w-5xl mx-auto px-4 py-10">
                <div className="flex items-center justify-between gap-4">
                    <h1 className="text-xl font-semibold text-slate-900">Eventos</h1>
                    <Link
                        to="/admin/eventos/novo"
                        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                    >
                        Novo evento
                    </Link>
                </div>

                {erro && (
                    <p role="alert" className="mt-4 text-sm text-red-600">
                        {erro}
                    </p>
                )}

                {eventos === null && !erro && (
                    <p className="mt-6 text-sm text-slate-600">Carregando eventos...</p>
                )}

                {eventos !== null && eventos.length === 0 && (
                    <p className="mt-6 text-sm text-slate-600">
                        Nenhum evento cadastrado. Use "Novo evento" para criar o primeiro.
                    </p>
                )}

                {eventos !== null && eventos.length > 0 && (
                    <ul className="mt-6 flex flex-col gap-3">
                        {eventos.map((evento) => (
                            <li
                                key={evento.id}
                                className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="font-medium text-slate-900">{evento.titulo}</p>
                                        <span
                                            className={
                                                evento.publicado
                                                    ? "rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"
                                                    : "rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
                                            }
                                        >
                                            {evento.publicado ? "Publicado" : "Rascunho"}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-sm text-slate-600">
                                        {formatarData(evento.data)}
                                        {evento.horario ? `, ${evento.horario}` : ""}
                                    </p>
                                    {evento.local && <p className="text-sm text-slate-600">{evento.local}</p>}
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                    <Link
                                        to={`/admin/eventos/${evento.id}/editar`}
                                        className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
                                    >
                                        Editar
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => excluir(evento)}
                                        disabled={excluindoId === evento.id}
                                        className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-60"
                                    >
                                        {excluindoId === evento.id ? "Excluindo..." : "Excluir"}
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </main>
        </div>
    );
}