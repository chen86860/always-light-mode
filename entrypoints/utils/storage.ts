export const lightModeEnabledStorage = storage.defineItem<boolean>('sync:isLightModeEnabled', {
  fallback: true,
});

/** Hostnames where the user turned light mode off via the context menu */
export const disabledSitesStorage = storage.defineItem<string[]>('sync:disabledSites', {
  fallback: [],
});

/** 生效范围：all = 所有站点（排除 disabledSites），chosen = 只对 enabledSites 生效 */
export type SiteMode = 'all' | 'chosen';

export const siteModeStorage = storage.defineItem<SiteMode>('sync:siteMode', {
  fallback: 'all',
});

/** 「仅选定站点」模式下用户开启的 hostname 列表 */
export const enabledSitesStorage = storage.defineItem<string[]>('sync:enabledSites', {
  fallback: [],
});

/** 不考虑内置黑名单时，某个站点按当前设置是否应生效 */
export const isSiteOn = async (host: string) => {
  if (!(await lightModeEnabledStorage.getValue())) return false;
  if ((await siteModeStorage.getValue()) === 'chosen') {
    return (await enabledSitesStorage.getValue()).includes(host);
  }
  return !(await disabledSitesStorage.getValue()).includes(host);
};
