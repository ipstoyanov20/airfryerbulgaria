import 'server-only';

/**
 * "Достави с Еконт" (delivery.econt.com) shop config.
 * Orders are sent to the shop panel, where the waybill is created by hand.
 * ECONT_DELIVER_KEY is the shop's "Код за свързване" (`<shopId>@<secret>`), sent as-is in Authorization.
 */
export const econtConfig = {
  serviceUrl: (process.env.ECONT_DELIVER_URL || 'https://delivery.econt.com').replace(/\/$/, ''),
  privateKey: process.env.ECONT_DELIVER_KEY || '',
  currency: process.env.ECONT_CURRENCY || 'EUR',
};

export const isEcontConfigured = Boolean(econtConfig.privateKey);
