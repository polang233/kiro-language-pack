import { start } from './service.mjs';

export async function KiroLocalization(context, options = {}) {
  await start(options);
  return {};
}
