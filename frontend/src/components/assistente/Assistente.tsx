"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ASSISTENTE, linkWhatsapp, type ConfigAssistente } from "@/lib/assistente/config";
import type { Mensagem } from "@/lib/assistente/conversa";
import { TextoFormatado } from "./TextoFormatado";

/**
 * Assistente virtual: botão flutuante no canto inferior direito, balão de convite e painel de chat.
 * Textos, nome e WhatsApp vêm de `config` (src/lib/assistente/config.ts), para reaproveitar em outro site.
 *
 * Acessibilidade: o botão tem aria-label e aria-expanded; o painel é um diálogo não modal que fecha
 * com Esc e devolve o foco ao botão; as mensagens novas são anunciadas (role="log", aria-live).
 * No celular, o botão fica à direita, na mesma linha da barra de acessibilidade (que fica à esquerda).
 */
export function Assistente({ config = ASSISTENTE }: { config?: ConfigAssistente }) {
  const caminho = usePathname() ?? "";
  const [aberto, setAberto] = useState(false);
  // o balão aparece toda vez que a pessoa entra no site; fechar vale só para esta visita
  // (o componente fica no layout, então trocar de página sem recarregar não traz o balão de volta)
  const [balao, setBalao] = useState(true);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [rascunho, setRascunho] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const botaoRef = useRef<HTMLButtonElement>(null);
  const campoRef = useRef<HTMLTextAreaElement>(null);
  const fimRef = useRef<HTMLDivElement>(null);
  const idPainel = useId();
  const idTitulo = useId();
  const idCampo = useId();
  const { textos } = config;
  const whatsapp = linkWhatsapp(config);

  // ao abrir, o foco vai para o campo; Esc fecha de qualquer lugar da página e devolve o foco ao botão
  useEffect(() => {
    if (!aberto) return;
    campoRef.current?.focus();
    const aoTeclar = (evento: globalThis.KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      setAberto(false);
      botaoRef.current?.focus();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  useEffect(() => {
    fimRef.current?.scrollIntoView?.({ block: "end" });
  }, [mensagens, carregando, erro]);

  if (config.esconderEm.some((prefixo) => caminho === prefixo || caminho.startsWith(`${prefixo}/`))) return null;

  function abrir() {
    setBalao(false);
    setAberto(true);
  }

  function fechar() {
    setAberto(false);
    botaoRef.current?.focus();
  }

  async function enviar(texto: string) {
    const limpo = texto.trim().slice(0, config.limites.caracteres);
    if (!limpo || carregando) return;
    const conversa: Mensagem[] = [...mensagens, { papel: "usuario", texto: limpo }];
    setMensagens(conversa);
    setRascunho("");
    setErro(null);
    setCarregando(true);
    try {
      const resposta = await fetch(config.rotaApi, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // só papel e texto vão para o servidor (o "encaminhar" é só da tela)
        body: JSON.stringify({ mensagens: conversa.slice(-config.limites.mensagens).map(({ papel, texto }) => ({ papel, texto })) }),
      });
      if (resposta.status === 429) throw new Error(textos.limite);
      const corpo = (await resposta.json().catch(() => null)) as { resposta?: string; encaminhar?: boolean } | null;
      if (!resposta.ok || !corpo?.resposta) throw new Error(textos.erro);
      setMensagens((atual) => [...atual, { papel: "assistente", texto: corpo.resposta!, encaminhar: corpo.encaminhar === true }]);
    } catch (e) {
      setErro(e instanceof Error && e.message === textos.limite ? textos.limite : textos.erro);
    } finally {
      setCarregando(false);
      campoRef.current?.focus();
    }
  }

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    void enviar(rascunho);
  }

  function aoDigitar(evento: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter envia; Shift+Enter quebra a linha (e o Enter de quem está compondo um acento não envia)
    if (evento.key === "Enter" && !evento.shiftKey && !evento.nativeEvent.isComposing) {
      evento.preventDefault();
      void enviar(rascunho);
    }
  }

  return (
    <>
      {balao && !aberto ? (
        <div className="fixed right-3 bottom-20 z-40 flex max-w-[17rem] animate-surgir items-center gap-3 rounded-2xl border-2 border-roxo bg-nevoa py-2 pr-2 pl-2 text-sm font-semibold text-roxo shadow-[3px_3px_0_0_var(--color-roxo)] md:right-6 md:bottom-24">
          {/* o rosto da Lucy é decorativo: o texto do balão já diz quem ela é */}
          <Image
            src={config.avatar}
            alt=""
            width={48}
            height={48}
            className="size-12 shrink-0 rounded-full border-2 border-roxo bg-violeta"
          />
          <button type="button" onClick={abrir} className="py-1 text-left hover:underline">
            {textos.balao}
          </button>
          <button
            type="button"
            onClick={() => setBalao(false)}
            aria-label={textos.fecharBalao}
            className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-rosa-100"
          >
            <IconeFechar />
          </button>
        </div>
      ) : null}

      <button
        ref={botaoRef}
        type="button"
        onClick={() => (aberto ? fechar() : abrir())}
        aria-label={aberto ? textos.fechar : textos.abrir}
        aria-expanded={aberto}
        aria-controls={aberto ? idPainel : undefined}
        className="fixed right-3 bottom-3 z-40 grid size-14 place-items-center overflow-hidden rounded-full border-2 border-roxo bg-violeta text-nevoa shadow-[4px_4px_0_0_var(--color-roxo)] transition-[transform,box-shadow] duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--color-roxo)] active:translate-x-1 active:translate-y-1 active:shadow-none md:right-6 md:bottom-6"
      >
        {/* fechado: o rosto da assistente; aberto: o X */}
        {aberto ? <IconeFechar tamanho={26} /> : <Image src={config.avatar} alt="" width={56} height={56} className="size-full" priority />}
      </button>

      {aberto ? (
        <section
          id={idPainel}
          role="dialog"
          aria-modal="false"
          aria-labelledby={idTitulo}
          className="fixed inset-x-3 top-20 bottom-20 z-50 flex flex-col overflow-hidden rounded-[1.25rem] border-2 border-roxo bg-nevoa text-roxo shadow-[5px_5px_0_0_var(--color-roxo)] md:inset-x-auto md:top-auto md:right-6 md:bottom-24 md:h-[min(36rem,calc(100dvh-8rem))] md:w-96"
        >
          <header className="flex items-center gap-3 border-b-2 border-roxo px-4 py-3">
            <Image src={config.avatar} alt="" width={48} height={48} className="size-12 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <h2 id={idTitulo} className="font-display text-lg leading-tight font-semibold">
                {config.nome}
              </h2>
              <p className="text-xs text-roxo-soft">{config.descricao}</p>
            </div>
            <button type="button" onClick={fechar} aria-label={textos.fechar} className="grid size-10 place-items-center rounded-full hover:bg-rosa-100">
              <IconeFechar />
            </button>
          </header>

          <div role="log" aria-live="polite" aria-relevant="additions" aria-label={`conversa com a ${config.nome}`} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            <Balao papel="assistente" texto={textos.boasVindas} />
            {mensagens.length === 0 ? (
              <div>
                <p className="mb-2 text-xs font-semibold text-roxo-soft">{textos.sugestoesTitulo}</p>
                <ul className="flex flex-col items-start gap-2">
                  {config.sugestoes.slice(0, 3).map((sugestao) => (
                    <li key={sugestao}>
                      <button
                        type="button"
                        onClick={() => void enviar(sugestao)}
                        className="rounded-full border-2 border-roxo bg-white px-3 py-1.5 text-left text-sm text-roxo shadow-[2px_2px_0_0_var(--color-roxo)] hover:bg-rosa-100"
                      >
                        {sugestao}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {mensagens.map((m, i) => (
              <Balao key={i} {...m} whatsapp={m.encaminhar ? { href: whatsapp, rotulo: textos.falarComPessoa } : undefined} />
            ))}
            {carregando ? (
              <p className="text-sm text-roxo-soft italic" role="status">
                {config.nome} está {textos.digitando}
              </p>
            ) : null}
            {erro ? (
              <p role="alert" className="rounded-2xl border-2 border-magenta bg-nevoa px-3 py-2 text-sm text-magenta">
                {erro}{" "}
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                  WhatsApp {config.whatsapp.exibicao}
                  <span className="sr-only"> (abre em outra aba)</span>
                </a>
              </p>
            ) : null}
            <div ref={fimRef} />
          </div>

          <form onSubmit={aoEnviar} className="border-t-2 border-roxo px-4 pt-2 pb-3">
            <label htmlFor={idCampo} className="mb-1 block text-sm font-semibold">
              {textos.rotuloCampo}
            </label>
            <div className="flex items-end gap-2">
              <textarea
                ref={campoRef}
                id={idCampo}
                value={rascunho}
                onChange={(e) => setRascunho(e.target.value)}
                onKeyDown={aoDigitar}
                placeholder={textos.placeholder}
                maxLength={config.limites.caracteres}
                rows={2}
                className="max-h-32 min-h-12 flex-1 resize-none rounded-xl border-2 border-roxo bg-white px-3 py-2 text-sm text-roxo placeholder:text-roxo-soft"
              />
              <button
                type="submit"
                disabled={carregando || !rascunho.trim()}
                className="h-12 shrink-0 rounded-full border-2 border-roxo bg-violeta px-4 text-sm font-semibold text-nevoa shadow-[3px_3px_0_0_var(--color-roxo)] transition-[transform,box-shadow] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
              >
                {textos.enviar}
              </button>
            </div>
          </form>
        </section>
      ) : null}
    </>
  );
}

function Balao({ papel, texto, whatsapp }: Mensagem & { whatsapp?: { href: string; rotulo: string } }) {
  const daPessoa = papel === "usuario";
  return (
    <div className={`max-w-[85%] ${daPessoa ? "ml-auto" : ""}`}>
      <div
        className={`rounded-2xl border-2 border-roxo px-3 py-2 text-sm leading-relaxed break-words ${
          daPessoa ? "rounded-br-sm bg-violeta text-nevoa" : "rounded-bl-sm bg-white text-roxo"
        }`}
      >
        <span className="sr-only">{daPessoa ? "você: " : "assistente: "}</span>
        {/* o texto da pessoa é sempre texto puro; só a resposta da assistente ganha negrito e links */}
        {daPessoa ? <span className="whitespace-pre-wrap">{texto}</span> : <TextoFormatado texto={texto} />}
      </div>
      {/* só quando a assistente não sabe responder ou o caso precisa da equipe */}
      {whatsapp ? (
        <a
          href={whatsapp.href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-2 rounded-full border-2 border-roxo bg-rosa px-3 py-1.5 text-sm font-semibold text-roxo shadow-[2px_2px_0_0_var(--color-roxo)] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
        >
          <IconeWhatsapp />
          {whatsapp.rotulo}
          <span className="sr-only"> (abre em outra aba)</span>
        </a>
      ) : null}
    </div>
  );
}

function IconeWhatsapp() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" />
      <path d="M9 9.5c.3 2 2.4 4.3 4.6 4.9l1.2-1.1 1.8.9c-.2 1-1 1.7-2 1.7-3.4-.3-6.8-3.6-7-7 0-1 .7-1.8 1.7-2l.9 1.8z" />
    </svg>
  );
}

function IconeFechar({ tamanho = 20 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
