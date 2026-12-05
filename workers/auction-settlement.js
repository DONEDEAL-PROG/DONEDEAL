import { settleAuctions } from '../functions/api/_auctions.js';

export default {
  async scheduled(controller, env) {
    if (env.AUCTIONS_ENABLED === 'true') await settleAuctions(env.DB);
  }
};
