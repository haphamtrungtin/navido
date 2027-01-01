import inventory from '../../../../docs/asset-inventory.json';
import printImages from '../../menu/data/print-images.json';
export const menuImageAssets = inventory.assets
  .filter((a) => a.group === 'menu')
  .map((a) => a.proposedPublicPath)
  .concat(printImages);
export function isMenuImageAsset(path: string) {
  return menuImageAssets.includes(path);
}
