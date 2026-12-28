import { headers } from "next/headers";
import { prisma } from "./prisma";
import type { UsuarioLogado } from "@/lib/sessao";

export async function registrarAuditoria(
    usuario: UsuarioLogado,
    acao: string,
    detalhe?: string,
) {
    try {
        const h = await headers();
        const ip = h.get("x-real-ip") ?? h.get("x-fowarded-for")?.split(",")[0]?? null;

        await prisma.logAuditoria.create({
            data: {
                userId: usuario.id,
                userNome: usuario.nome,
                userRole: usuario.role,
                acao,
                detalhe,
                ip,
            },
        });
    } catch (erro) {
        console.error("Falha ao gravar auditoria", erro)
    }
}