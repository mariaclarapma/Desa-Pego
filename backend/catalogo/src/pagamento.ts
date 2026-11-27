import { pixSimulado } from "./regras.js";

/** O que o checkout pede ao provedor de pagamento (issue #011). */
export interface NovaCobranca {
  totalCentavos: number;
  /** Id do pedido do catálogo; no Pix simulado vira o final do código copia-e-cola. */
  pedidoId: string;
}

/** O que o provedor devolve: o código Pix copia-e-cola da cobrança. */
export interface Cobranca {
  pixCopiaECola: string;
}

/**
 * Provedor de pagamento Pix (padrão Strategy): a CompraFacade só conhece esta interface, então trocar o
 * Pix de demonstração por um provedor real (ex.: Mercado Pago, ADR-005) é trocar o objeto que ela recebe.
 */
export interface PagamentoProvider {
  criarCobranca(dados: NovaCobranca): Promise<Cobranca>;
}

/** Pix de demonstração, para desenvolvimento e testes: nenhum pagamento real é feito. */
export class PixSimuladoProvider implements PagamentoProvider {
  async criarCobranca({ totalCentavos, pedidoId }: NovaCobranca): Promise<Cobranca> {
    return { pixCopiaECola: pixSimulado(totalCentavos, pedidoId) };
  }
}
