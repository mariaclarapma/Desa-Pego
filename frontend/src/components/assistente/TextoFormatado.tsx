import Link from "next/link";
import { formatarResposta } from "@/lib/assistente/formatar";

/**
 * Resposta do modelo como texto do React: só texto, **negrito** e links seguros (formatarResposta).
 * Nunca usa dangerouslySetInnerHTML: um <script> na resposta aparece como texto.
 */
export function TextoFormatado({ texto }: { texto: string }) {
  const linhas = formatarResposta(texto);
  return (
    <>
      {linhas.map((partes, i) => (
        <span key={i} className="block min-h-[0.75em]">
          {partes.map((parte, j) => {
            if (parte.tipo === "negrito") return <strong key={j}>{parte.texto}</strong>;
            if (parte.tipo === "texto") return <span key={j}>{parte.texto}</span>;
            const classe = "font-semibold text-roxo underline underline-offset-2 hover:text-violeta";
            return parte.externo ? (
              <a key={j} href={parte.href} target="_blank" rel="noopener noreferrer" className={classe}>
                {parte.texto}
                <span className="sr-only"> (abre em outra aba)</span>
              </a>
            ) : (
              <Link key={j} href={parte.href} className={classe}>
                {parte.texto}
              </Link>
            );
          })}
        </span>
      ))}
    </>
  );
}
