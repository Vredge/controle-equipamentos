import { ca } from "zod/locales";

export type Cadastro = {
    Tipo:                   string;
    Marca:                  string;
    Modelo:                 string | null;
    "Nº de série":          string | null;
    Secretaria:             string;
    Unidade:                string | null;
    Setor:                  string | null;
    Processador:            string | null;
    Memória:                string | null;
    Armazenamento:          string | null;
    "Sistema operacional":  string | null;
};

export type Alteracao = {
    campo :         string;
    valorAnterior:  string | null;
    valorNovo:      string | null;
};

export function compararCadastro(
    antes: Cadastro,
    depois: { [K in keyof Cadastro]?: Cadastro[K] | undefined },
): Alteracao[] {
    const alteracoes: Alteracao[] = [];
    for (const campo of Object.keys(antes) as (keyof Cadastro)[]) {
        const novo = depois[campo];
        if (novo === undefined) continue;
        if (novo !== antes[campo]) {
            alteracoes.push({ campo, valorAnterior: antes[campo], valorNovo: novo});
        }
    }
    return alteracoes;
}