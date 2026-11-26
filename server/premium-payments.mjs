// Production integration boundary. No credentials or unverifiable client callbacks.
// Adapters must authenticate the raw webhook before returning verified:true and
// provide immutable provider event IDs, exact currency/amount and external receipt.
export function definePaymentProvider(adapter){
 if(!adapter||typeof adapter.id!=='string'||typeof adapter.verifyWebhook!=='function')throw new TypeError('A provider ID and server-verifying webhook adapter are required.');
 return Object.freeze({id:adapter.id,verifyWebhook:adapter.verifyWebhook.bind(adapter)});
}
export const PAYMENT_STATUSES=Object.freeze(['pending','verified','failed','refunded','chargeback']);
