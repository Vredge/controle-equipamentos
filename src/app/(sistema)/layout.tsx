import Link from "next/link";
import {exigirUsuario} from "@/lib/sessao";
import {sair} from "../login/actions";
import React from "react";

export default async function LayoutSistema({children}: {children:React.ReactNode }) {
    const usuario = await exigirUsuario();

    const links = [
        {href: "/", texto: "Painel"},
        {href: "/atendimentos/novo", texto: "Registrar entrada"},
        {href: "/equipamentos", texto: "Equipamentos"},
    ];
    if (usuario.role === "ADMIN") {
        links.push(
            {href: "/admin/usuarios", texto: "Usuários"},
            {href: "/admin/secretarias", texto: "Secretarias"},
            {href: "/admin/auditoria", texto: "Auditoria"},
        );
    }
    return (
        <>
        <header className="nao-imprimir bg-primaria-escura text-white">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
                <Link href="/" className="leading-tight">
                <span className="block text-[11px] uppercase tracking-wider text-blue-200">
                    Prefeitura Municipal de Bom Jardim - CTIC
                </span>
                <span className="text-lg font-bold">
                    Controle de Equipamentos
                </span>
                </Link>
                <div className="flex items-center gap-3 text-sm">
                    <Link href="/conta" className="hover:underline">
                    {usuario.nome} <span className="text-blue-200">
                        ({usuario.role === "ADMIN"?"Admin":"Técnico"})
                        </span>
                    </Link>
                    <form action={sair}>
                        <button className="rounded border border-blue-300 px-3 py-1 hover:bg-white">Sair</button>
                    </form>
                </div>
            </div>
            <nav className="bg-primaria">
                <ul className="mx-auto flex max-w-6xl flex-wrap gap-1 px-4">
                    {links.map((link) => (
                        <li key={link.href}>
                            <Link href={link.href} className="block px-3 py-2 text-sm font-semibold hover:bg-white/15">
                            {link.texto}
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        </>
    );
}
